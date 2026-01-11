using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using StokSync.Core.Enums;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Jobs;

public class OrderSyncJob
{
    private readonly ApplicationDbContext _context;
    private readonly IOrderService _orderService;
    private readonly IOrderProcessingService _orderProcessingService;
    private readonly ILogger<OrderSyncJob> _logger;

    public OrderSyncJob(
        ApplicationDbContext context,
        IOrderService orderService,
        IOrderProcessingService orderProcessingService,
        ILogger<OrderSyncJob> logger)
    {
        _context = context;
        _orderService = orderService;
        _orderProcessingService = orderProcessingService;
        _logger = logger;
    }

    public async Task ExecuteAsync()
    {
        _logger.LogInformation("Starting automatic order sync job...");

        try
        {
            // Get all users with active subscriptions
            var activeUserIds = await _context.Users
                .Where(u => u.Subscriptions.Any(s =>
                    s.Status == SubscriptionStatus.Active ||
                    s.Status == SubscriptionStatus.Trial))
                .Select(u => u.Id)
                .ToListAsync();

            _logger.LogInformation($"Found {activeUserIds.Count} active users to sync orders");

            int totalSynced = 0;
            int totalProcessed = 0;
            int totalFailed = 0;

            foreach (var userId in activeUserIds)
            {
                try
                {
                    // Get user's platform connections to determine smart start date
                    var platforms = await _context.PlatformConnections
                        .Where(pc => pc.UserId == userId && pc.IsActive)
                        .ToListAsync();

                    foreach (var platform in platforms)
                    {
                        var endDate = DateTime.UtcNow;
                        DateTime startDate;
                        bool isFirstFetch = !platform.LastOrderFetchAt.HasValue;

                        if (isFirstFetch)
                        {
                            // FIRST FETCH: Only fetch orders from NOW onwards
                            // We just set LastOrderFetchAt to now and skip actual fetching
                            // This ensures imported stock levels are not affected by old orders
                            platform.LastOrderFetchAt = endDate;
                            await _context.SaveChangesAsync();
                            _logger.LogInformation($"First sync for platform {platform.Id} ({platform.PlatformType}) - setting baseline to {endDate:yyyy-MM-dd HH:mm}. Future orders will be fetched from this point.");
                            continue;
                        }
                        else
                        {
                            // INCREMENTAL FETCH: Fetch from last fetch time
                            startDate = platform.LastOrderFetchAt!.Value;
                        }

                        // Skip if start date is very recent (within 1 minute) - nothing new to fetch
                        if ((endDate - startDate).TotalMinutes < 1)
                        {
                            _logger.LogDebug($"Skipping platform {platform.Id} - last fetch was too recent");
                            continue;
                        }

                        var syncedCount = await _orderService.SyncOrdersFromPlatformAsync(userId, platform.Id, startDate, endDate);
                        totalSynced += syncedCount;

                        _logger.LogInformation($"Synced {syncedCount} orders for user {userId} platform {platform.PlatformType} (from {startDate:yyyy-MM-dd HH:mm} to {endDate:yyyy-MM-dd HH:mm})");
                    }

                    // Process orders for stock deduction (only NEW orders will be processed)
                    var processedCount = await ProcessOrdersForStockAsync(userId);
                    totalProcessed += processedCount;

                    _logger.LogInformation($"Processed {processedCount} order items for stock deduction for user {userId}");

                    // Add small delay to avoid rate limiting
                    await Task.Delay(500);
                }
                catch (Exception ex)
                {
                    totalFailed++;
                    _logger.LogError(ex, $"Failed to sync/process orders for user {userId}");
                }
            }

            _logger.LogInformation($"Order sync job completed. Synced: {totalSynced}, Stock Processed: {totalProcessed}, Failed: {totalFailed}");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Order sync job failed");
        }
    }

    private async Task<int> ProcessOrdersForStockAsync(int userId)
    {
        int processedCount = 0;

        try
        {
            // Get user's platform connections
            var platformConnections = await _context.PlatformConnections
                .Where(pc => pc.UserId == userId && pc.IsActive)
                .ToListAsync();

            if (!platformConnections.Any())
                return 0;

            var platformConnectionIds = platformConnections.Select(pc => pc.Id).ToList();

            // Get orders that haven't been processed yet by our system
            // Only process orders with status that indicates stock should be deducted
            // AND where InternalStatus is New or Processing (not already completed)
            var ordersToProcess = await _context.Orders
                .Include(o => o.OrderItems)
                .Where(o => o.UserId == userId &&
                           platformConnectionIds.Contains(o.PlatformConnectionId) &&
                           (o.Status == OrderStatus.Pending ||
                            o.Status == OrderStatus.Approved ||
                            o.Status == OrderStatus.Shipped) &&
                           (o.InternalStatus == InternalProcessingStatus.New ||
                            o.InternalStatus == InternalProcessingStatus.Processing ||
                            o.InternalStatus == InternalProcessingStatus.Failed))
                .ToListAsync();

            // Get user's products with platform mappings
            var products = await _context.Products
                .Include(p => p.ProductMappings)
                .Where(p => p.UserId == userId)
                .ToListAsync();

            // Create lookup dictionaries for matching
            var barcodeToProduct = new Dictionary<string, (int ProductId, int PlatformConnectionId)>();
            foreach (var product in products)
            {
                foreach (var mapping in product.ProductMappings)
                {
                    if (!string.IsNullOrEmpty(mapping.PlatformBarcode))
                    {
                        var key = $"{mapping.PlatformConnectionId}:{mapping.PlatformBarcode}";
                        if (!barcodeToProduct.ContainsKey(key))
                        {
                            barcodeToProduct[key] = (product.Id, mapping.PlatformConnectionId);
                        }
                    }
                    if (!string.IsNullOrEmpty(mapping.PlatformProductId))
                    {
                        var key = $"{mapping.PlatformConnectionId}:{mapping.PlatformProductId}";
                        if (!barcodeToProduct.ContainsKey(key))
                        {
                            barcodeToProduct[key] = (product.Id, mapping.PlatformConnectionId);
                        }
                    }
                }
            }

            foreach (var order in ordersToProcess)
            {
                // Mark as processing
                order.InternalStatus = InternalProcessingStatus.Processing;
                await _context.SaveChangesAsync();

                int itemsProcessed = 0;
                int itemsTotal = order.OrderItems.Count;
                string? processingError = null;

                foreach (var item in order.OrderItems)
                {
                    // Try to match order item to product by SKU (barcode)
                    var lookupKey = $"{order.PlatformConnectionId}:{item.SKU}";
                    if (!barcodeToProduct.TryGetValue(lookupKey, out var productInfo))
                    {
                        // Try by product name match (fallback)
                        continue;
                    }

                    // Check if this order line was already processed (idempotency check)
                    var alreadyProcessed = await _orderProcessingService.GetProcessedOrderAsync(
                        order.PlatformConnectionId,
                        order.PlatformOrderId,
                        productInfo.ProductId);

                    if (alreadyProcessed != null)
                    {
                        itemsProcessed++;
                        continue;
                    }

                    // Process the order - deduct stock
                    var orderStatus = order.Status == OrderStatus.Cancelled ? "Cancelled" : "Active";
                    var result = await _orderProcessingService.ProcessOrderAsync(
                        userId,
                        productInfo.ProductId,
                        order.PlatformConnectionId,
                        order.PlatformOrderId,
                        item.Id.ToString(),
                        item.Quantity,
                        orderStatus,
                        order.OrderDate);

                    if (result.Success)
                    {
                        processedCount++;
                        itemsProcessed++;
                        _logger.LogInformation(
                            "Processed order {OrderId} item {ItemSKU}: MasterStock -> {NewStock}, {AffectedCount} platforms affected",
                            order.PlatformOrderId, item.SKU, result.NewMasterStock, result.AffectedPlatforms.Count);
                    }
                    else
                    {
                        processingError = result.ErrorMessage;
                        _logger.LogWarning(
                            "Failed to process order {OrderId} item {ItemSKU}: {Error}",
                            order.PlatformOrderId, item.SKU, result.ErrorMessage);
                    }
                }

                // Update order internal status based on processing results
                order.ProcessedAt = DateTime.UtcNow;
                order.ProcessedItemCount = itemsProcessed;
                order.ProcessingError = processingError;

                if (itemsProcessed == itemsTotal && itemsTotal > 0)
                {
                    order.InternalStatus = InternalProcessingStatus.StockDeducted;
                }
                else if (itemsProcessed > 0)
                {
                    order.InternalStatus = InternalProcessingStatus.PartiallyProcessed;
                }
                else if (itemsTotal == 0)
                {
                    order.InternalStatus = InternalProcessingStatus.Skipped;
                }
                else if (!string.IsNullOrEmpty(processingError))
                {
                    order.InternalStatus = InternalProcessingStatus.Failed;
                }
                else
                {
                    // No items matched to products - mark as partially processed
                    order.InternalStatus = InternalProcessingStatus.PartiallyProcessed;
                }

                order.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }

            // Also check for cancelled orders that need stock refund
            var cancelledOrders = await _context.Orders
                .Include(o => o.OrderItems)
                .Where(o => o.UserId == userId &&
                           platformConnectionIds.Contains(o.PlatformConnectionId) &&
                           o.Status == OrderStatus.Cancelled &&
                           o.InternalStatus == InternalProcessingStatus.StockDeducted) // Only refund if stock was deducted
                .ToListAsync();

            foreach (var order in cancelledOrders)
            {
                foreach (var item in order.OrderItems)
                {
                    var lookupKey = $"{order.PlatformConnectionId}:{item.SKU}";
                    if (!barcodeToProduct.TryGetValue(lookupKey, out var productInfo))
                        continue;

                    // Check if this order was processed and needs refund
                    var processedOrder = await _orderProcessingService.GetProcessedOrderAsync(
                        order.PlatformConnectionId,
                        order.PlatformOrderId,
                        productInfo.ProductId);

                    if (processedOrder != null && processedOrder.StockAction == "Deducted")
                    {
                        // Process cancellation - refund stock
                        var result = await _orderProcessingService.ProcessCancellationAsync(
                            userId,
                            order.PlatformConnectionId,
                            order.PlatformOrderId,
                            productInfo.ProductId);

                        if (result.Success)
                        {
                            processedCount++;
                            _logger.LogInformation(
                                "Processed cancellation for order {OrderId}: MasterStock -> {NewStock}",
                                order.PlatformOrderId, result.NewMasterStock);
                        }
                    }
                }

                // Update order internal status to refunded
                order.InternalStatus = InternalProcessingStatus.StockRefunded;
                order.ProcessedAt = DateTime.UtcNow;
                order.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing orders for stock for user {UserId}", userId);
        }

        return processedCount;
    }
}
