using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.AspNetCore.DataProtection;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.Core.Interfaces;
using StokSync.Core.DTOs;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

public class OrderProcessingService : IOrderProcessingService
{
    private readonly ApplicationDbContext _context;
    private readonly ITrendyolService _trendyolService;
    private readonly IHepsiburadaService _hepsiburadaService;
    private readonly IDataProtector _dataProtector;
    private readonly ILogger<OrderProcessingService> _logger;

    public OrderProcessingService(
        ApplicationDbContext context,
        ITrendyolService trendyolService,
        IHepsiburadaService hepsiburadaService,
        IDataProtectionProvider dataProtectionProvider,
        ILogger<OrderProcessingService> logger)
    {
        _context = context;
        _trendyolService = trendyolService;
        _hepsiburadaService = hepsiburadaService;
        _dataProtector = dataProtectionProvider.CreateProtector("PlatformCredentials");
        _logger = logger;
    }

    public async Task<OrderProcessingResult> ProcessOrderAsync(
        int userId,
        int productId,
        int sourcePlatformConnectionId,
        string platformOrderId,
        string? platformOrderLineId,
        int quantity,
        string orderStatus,
        DateTime? orderDate = null)
    {
        var result = new OrderProcessingResult();

        try
        {
            // Check if already processed
            var existingOrder = await GetProcessedOrderAsync(sourcePlatformConnectionId, platformOrderId, productId);
            if (existingOrder != null)
            {
                // Check for status change (e.g., shipped -> cancelled)
                if (orderStatus == "Cancelled" && existingOrder.StockAction == "Deducted")
                {
                    return await ProcessCancellationAsync(userId, sourcePlatformConnectionId, platformOrderId, productId);
                }

                result.Success = true;
                result.ErrorMessage = "Order already processed";
                return result;
            }

            // Skip if order is already cancelled (never had stock)
            if (orderStatus == "Cancelled")
            {
                result.Success = true;
                result.ErrorMessage = "Order was cancelled before processing";
                return result;
            }

            // Get product with all platform mappings
            var product = await _context.Products
                .Include(p => p.ProductMappings)
                    .ThenInclude(pm => pm.PlatformConnection)
                .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

            if (product == null)
            {
                result.ErrorMessage = "Product not found";
                return result;
            }

            var sourcePlatformMapping = product.ProductMappings
                .FirstOrDefault(pm => pm.PlatformConnectionId == sourcePlatformConnectionId);

            if (sourcePlatformMapping == null)
            {
                result.ErrorMessage = "Platform mapping not found";
                return result;
            }

            // Step 1: Reduce MasterStock
            var previousMasterStock = product.MasterStock;
            product.MasterStock = Math.Max(0, product.MasterStock - quantity);
            result.NewMasterStock = product.MasterStock;

            // Step 2: Reduce source platform stock
            var previousSourceStock = sourcePlatformMapping.AllocatedStock;
            sourcePlatformMapping.AllocatedStock = Math.Max(0, sourcePlatformMapping.AllocatedStock - quantity);

            result.AffectedPlatforms.Add(new PlatformStockChange
            {
                PlatformConnectionId = sourcePlatformConnectionId,
                PlatformName = sourcePlatformMapping.PlatformConnection.PlatformType.ToString(),
                PreviousStock = previousSourceStock,
                NewStock = sourcePlatformMapping.AllocatedStock
            });

            var affectedPlatformIds = new List<int> { sourcePlatformConnectionId };

            // Step 3: Check other platforms - cap at new MasterStock if exceeds
            foreach (var mapping in product.ProductMappings)
            {
                if (mapping.PlatformConnectionId == sourcePlatformConnectionId)
                    continue;

                if (mapping.AllocatedStock > product.MasterStock)
                {
                    var previousStock = mapping.AllocatedStock;
                    mapping.AllocatedStock = product.MasterStock;
                    affectedPlatformIds.Add(mapping.PlatformConnectionId);

                    result.AffectedPlatforms.Add(new PlatformStockChange
                    {
                        PlatformConnectionId = mapping.PlatformConnectionId,
                        PlatformName = mapping.PlatformConnection.PlatformType.ToString(),
                        PreviousStock = previousStock,
                        NewStock = mapping.AllocatedStock
                    });
                }
            }

            // Step 4: Record the processed order
            var processedOrder = new ProcessedOrder
            {
                UserId = userId,
                ProductId = productId,
                PlatformConnectionId = sourcePlatformConnectionId,
                PlatformOrderId = platformOrderId,
                PlatformOrderLineId = platformOrderLineId,
                Quantity = quantity,
                OrderStatus = orderStatus,
                StockAction = "Deducted",
                AffectedPlatformIds = JsonSerializer.Serialize(affectedPlatformIds),
                OrderDate = orderDate,
                ProcessedAt = DateTime.UtcNow
            };

            _context.ProcessedOrders.Add(processedOrder);

            // Record stock movement
            var movement = new StockMovement
            {
                ProductId = productId,
                UserId = userId,
                PreviousStock = previousMasterStock,
                NewStock = product.MasterStock,
                Change = -quantity,
                Source = sourcePlatformMapping.PlatformConnection.PlatformType.ToString().ToLower(),
                Note = $"Sipariş: {platformOrderId}",
                CreatedAt = DateTime.UtcNow
            };
            _context.StockMovements.Add(movement);

            product.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            // Step 5: Sync affected platforms to their APIs
            foreach (var affectedPlatform in result.AffectedPlatforms)
            {
                var synced = await SyncPlatformStockToApiAsync(affectedPlatform.PlatformConnectionId, productId);
                affectedPlatform.SyncedToApi = synced;
            }

            result.Success = true;
            _logger.LogInformation(
                "Processed order {OrderId} for product {ProductId}: MasterStock {OldStock}->{NewStock}, {AffectedCount} platforms affected",
                platformOrderId, productId, previousMasterStock, product.MasterStock, result.AffectedPlatforms.Count);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing order {OrderId} for product {ProductId}", platformOrderId, productId);
            result.ErrorMessage = ex.Message;
        }

        return result;
    }

    public async Task<OrderProcessingResult> ProcessCancellationAsync(
        int userId,
        int platformConnectionId,
        string platformOrderId,
        int productId)
    {
        var result = new OrderProcessingResult();

        try
        {
            var processedOrder = await GetProcessedOrderAsync(platformConnectionId, platformOrderId, productId);

            if (processedOrder == null)
            {
                result.ErrorMessage = "Original order not found";
                return result;
            }

            if (processedOrder.StockAction != "Deducted")
            {
                result.Success = true;
                result.ErrorMessage = "Order was not deducted, nothing to refund";
                return result;
            }

            var product = await _context.Products
                .Include(p => p.ProductMappings)
                    .ThenInclude(pm => pm.PlatformConnection)
                .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

            if (product == null)
            {
                result.ErrorMessage = "Product not found";
                return result;
            }

            var quantity = processedOrder.Quantity;

            // Step 1: Refund MasterStock
            var previousMasterStock = product.MasterStock;
            product.MasterStock += quantity;
            result.NewMasterStock = product.MasterStock;

            // Step 2: Get affected platform IDs from original order
            var affectedPlatformIds = new List<int>();
            if (!string.IsNullOrEmpty(processedOrder.AffectedPlatformIds))
            {
                affectedPlatformIds = JsonSerializer.Deserialize<List<int>>(processedOrder.AffectedPlatformIds) ?? new List<int>();
            }

            // Step 3: Refund stock to affected platforms (but don't exceed MasterStock)
            foreach (var affectedPlatformId in affectedPlatformIds)
            {
                var mapping = product.ProductMappings
                    .FirstOrDefault(pm => pm.PlatformConnectionId == affectedPlatformId);

                if (mapping == null) continue;

                var previousStock = mapping.AllocatedStock;
                var newStock = Math.Min(mapping.AllocatedStock + quantity, product.MasterStock);
                mapping.AllocatedStock = newStock;

                result.AffectedPlatforms.Add(new PlatformStockChange
                {
                    PlatformConnectionId = affectedPlatformId,
                    PlatformName = mapping.PlatformConnection.PlatformType.ToString(),
                    PreviousStock = previousStock,
                    NewStock = newStock
                });
            }

            // Step 4: Update processed order
            processedOrder.OrderStatus = "Cancelled";
            processedOrder.StockAction = "Refunded";
            processedOrder.UpdatedAt = DateTime.UtcNow;

            // Record stock movement
            var movement = new StockMovement
            {
                ProductId = productId,
                UserId = userId,
                PreviousStock = previousMasterStock,
                NewStock = product.MasterStock,
                Change = quantity,
                Source = "cancellation",
                Note = $"İptal: {platformOrderId}",
                CreatedAt = DateTime.UtcNow
            };
            _context.StockMovements.Add(movement);

            product.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            // Step 5: Sync affected platforms to their APIs
            foreach (var affectedPlatform in result.AffectedPlatforms)
            {
                var synced = await SyncPlatformStockToApiAsync(affectedPlatform.PlatformConnectionId, productId);
                affectedPlatform.SyncedToApi = synced;
            }

            result.Success = true;
            _logger.LogInformation(
                "Processed cancellation for order {OrderId}, product {ProductId}: MasterStock {OldStock}->{NewStock}",
                platformOrderId, productId, previousMasterStock, product.MasterStock);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing cancellation for order {OrderId}", platformOrderId);
            result.ErrorMessage = ex.Message;
        }

        return result;
    }

    public async Task<ProcessedOrder?> GetProcessedOrderAsync(
        int platformConnectionId,
        string platformOrderId,
        int productId)
    {
        return await _context.ProcessedOrders
            .FirstOrDefaultAsync(po =>
                po.PlatformConnectionId == platformConnectionId &&
                po.PlatformOrderId == platformOrderId &&
                po.ProductId == productId);
    }

    public async Task<bool> UpdatePlatformStockAsync(
        int userId,
        int productId,
        int platformConnectionId,
        int newStock)
    {
        try
        {
            var product = await _context.Products
                .Include(p => p.ProductMappings)
                    .ThenInclude(pm => pm.PlatformConnection)
                .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

            if (product == null)
                return false;

            // Validate: platform stock cannot exceed master stock
            if (newStock > product.MasterStock)
            {
                _logger.LogWarning(
                    "Attempted to set platform stock {NewStock} > MasterStock {MasterStock} for product {ProductId}",
                    newStock, product.MasterStock, productId);
                newStock = product.MasterStock;
            }

            var mapping = product.ProductMappings
                .FirstOrDefault(pm => pm.PlatformConnectionId == platformConnectionId);

            if (mapping == null)
                return false;

            var previousStock = mapping.AllocatedStock;
            mapping.AllocatedStock = newStock;
            product.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            // Sync to platform API
            var synced = await SyncPlatformStockToApiAsync(platformConnectionId, productId);

            _logger.LogInformation(
                "Updated platform stock for product {ProductId} on platform {PlatformId}: {OldStock}->{NewStock}, synced: {Synced}",
                productId, platformConnectionId, previousStock, newStock, synced);

            return synced;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating platform stock for product {ProductId}", productId);
            return false;
        }
    }

    public async Task<bool> UpdateMasterStockAsync(
        int userId,
        int productId,
        int newMasterStock,
        bool capPlatformStocks = true)
    {
        try
        {
            var product = await _context.Products
                .Include(p => p.ProductMappings)
                    .ThenInclude(pm => pm.PlatformConnection)
                .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

            if (product == null)
                return false;

            var previousMasterStock = product.MasterStock;
            product.MasterStock = Math.Max(0, newMasterStock);
            product.UpdatedAt = DateTime.UtcNow;

            var platformsToSync = new List<int>();

            // Cap platform stocks if needed
            if (capPlatformStocks)
            {
                foreach (var mapping in product.ProductMappings)
                {
                    if (mapping.AllocatedStock > product.MasterStock)
                    {
                        mapping.AllocatedStock = product.MasterStock;
                        platformsToSync.Add(mapping.PlatformConnectionId);
                    }
                }
            }

            // Record stock movement
            if (previousMasterStock != product.MasterStock)
            {
                var movement = new StockMovement
                {
                    ProductId = productId,
                    UserId = userId,
                    PreviousStock = previousMasterStock,
                    NewStock = product.MasterStock,
                    Change = product.MasterStock - previousMasterStock,
                    Source = "web",
                    Note = "Manuel güncelleme",
                    CreatedAt = DateTime.UtcNow
                };
                _context.StockMovements.Add(movement);
            }

            await _context.SaveChangesAsync();

            // Sync capped platforms
            foreach (var platformId in platformsToSync)
            {
                await SyncPlatformStockToApiAsync(platformId, productId);
            }

            _logger.LogInformation(
                "Updated MasterStock for product {ProductId}: {OldStock}->{NewStock}, {CappedCount} platforms capped",
                productId, previousMasterStock, product.MasterStock, platformsToSync.Count);

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating master stock for product {ProductId}", productId);
            return false;
        }
    }

    private async Task<bool> SyncPlatformStockToApiAsync(int platformConnectionId, int productId)
    {
        try
        {
            var mapping = await _context.ProductMappings
                .Include(pm => pm.PlatformConnection)
                .Include(pm => pm.Product)
                .FirstOrDefaultAsync(pm =>
                    pm.PlatformConnectionId == platformConnectionId &&
                    pm.ProductId == productId);

            if (mapping == null || !mapping.PlatformConnection.IsActive)
                return false;

            var platform = mapping.PlatformConnection;
            var stockToSync = mapping.AllocatedStock;

            bool success = false;

            if (platform.PlatformType == PlatformType.Trendyol)
            {
                var apiKey = _dataProtector.Unprotect(platform.AccessToken);
                var parts = platform.RefreshToken?.Split('|') ?? Array.Empty<string>();
                if (parts.Length == 2)
                {
                    var apiSecret = _dataProtector.Unprotect(parts[0]);
                    var supplierId = _dataProtector.Unprotect(parts[1]);

                    var items = new List<TrendyolStockItem>
                    {
                        new TrendyolStockItem
                        {
                            Barcode = mapping.PlatformBarcode ?? mapping.PlatformProductId,
                            Quantity = stockToSync
                        }
                    };

                    success = await _trendyolService.UpdateStockAsync(apiKey, apiSecret, supplierId, items);
                }
            }
            else if (platform.PlatformType == PlatformType.Hepsiburada)
            {
                // Support both ::: (new) and | (old) delimiters
                string[] credParts;
                if (platform.AccessToken?.Contains(":::") == true)
                {
                    credParts = platform.AccessToken.Split(new[] { ":::" }, StringSplitOptions.None);
                }
                else
                {
                    credParts = platform.AccessToken?.Split('|') ?? Array.Empty<string>();
                }

                if (credParts.Length >= 2)
                {
                    var username = _dataProtector.Unprotect(credParts[0]);
                    var password = _dataProtector.Unprotect(credParts[1]);
                    var merchantId = _dataProtector.Unprotect(platform.RefreshToken ?? "");
                    var userAgent = credParts.Length >= 3 ? _dataProtector.Unprotect(credParts[2]) : "";

                    // PlatformProductId = HepsiburadaSku, PlatformBarcode = MerchantSku
                    var hepsiburadaSku = mapping.PlatformProductId;
                    var merchantSku = mapping.PlatformBarcode ?? mapping.PlatformProductId;
                    var price = mapping.Product?.SalePrice ?? 0;

                    success = await _hepsiburadaService.UpdateStockAsync(
                        username, password, merchantId, hepsiburadaSku, merchantSku, stockToSync, price, 3, userAgent);
                }
            }

            if (success)
            {
                mapping.CurrentStockOnPlatform = stockToSync;
                mapping.LastSyncedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }

            return success;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error syncing stock to platform {PlatformId} for product {ProductId}",
                platformConnectionId, productId);
            return false;
        }
    }
}
