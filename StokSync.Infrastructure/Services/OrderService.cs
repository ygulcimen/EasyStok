using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.Core.Interfaces;
using StokSync.Core.DTOs;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

public class OrderService : IOrderService
{
    private readonly ApplicationDbContext _context;
    private readonly IDataProtector _dataProtector;
    private readonly ITrendyolService _trendyolService;
    private readonly IHepsiburadaService _hepsiburadaService;

    public OrderService(
        ApplicationDbContext context,
        IDataProtectionProvider dataProtectionProvider,
        ITrendyolService trendyolService,
        IHepsiburadaService hepsiburadaService)
    {
        _context = context;
        _dataProtector = dataProtectionProvider.CreateProtector("PlatformCredentials");
        _trendyolService = trendyolService;
        _hepsiburadaService = hepsiburadaService;
    }

    public async Task<List<Order>> GetAllOrdersAsync(int userId)
    {
        return await _context.Orders
            .Where(o => o.UserId == userId)
            .Include(o => o.OrderItems)
            .Include(o => o.PlatformConnection)
            .OrderByDescending(o => o.OrderDate)
            .ToListAsync();
    }

    public async Task<(List<Order> orders, int totalCount)> GetOrdersAsync(int userId, int page, int pageSize, string? status = null, string? search = null)
    {
        var query = _context.Orders
            .Where(o => o.UserId == userId)
            .Include(o => o.OrderItems)
            .Include(o => o.PlatformConnection)
            .AsQueryable();

        // Filter by status if provided
        if (!string.IsNullOrEmpty(status) && Enum.TryParse<OrderStatus>(status, true, out var orderStatus))
        {
            query = query.Where(o => o.Status == orderStatus);
        }

        // Search by order number or customer name
        if (!string.IsNullOrEmpty(search))
        {
            query = query.Where(o =>
                o.OrderNumber.Contains(search) ||
                o.CustomerName.Contains(search) ||
                o.PlatformOrderId.Contains(search));
        }

        var totalCount = await query.CountAsync();

        var orders = await query
            .OrderByDescending(o => o.OrderDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return (orders, totalCount);
    }

    public async Task<(decimal totalRevenue, decimal monthlySales, int todayOrdersCount, int pendingOrdersCount)> GetOrderStatsAsync(int userId)
    {
        var allOrders = await _context.Orders
            .Where(o => o.UserId == userId)
            .ToListAsync();

        var totalRevenue = allOrders.Sum(o => o.TotalAmount);
        var pendingOrdersCount = allOrders.Count(o => o.Status == OrderStatus.Pending);

        // Calculate this month's sales
        var now = DateTime.UtcNow;
        var startOfMonth = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var monthlySales = allOrders
            .Where(o => o.OrderDate >= startOfMonth)
            .Sum(o => o.TotalAmount);

        // Calculate today's orders count
        var startOfToday = now.Date;
        var todayOrdersCount = allOrders.Count(o => o.OrderDate.Date == startOfToday);

        Console.WriteLine($"DEBUG STATS: UserId={userId}, TotalOrders={allOrders.Count}, TotalRevenue={totalRevenue}, MonthlySales={monthlySales}, TodayOrders={todayOrdersCount}, PendingOrders={pendingOrdersCount}");
        Console.WriteLine($"DEBUG STATS: Order statuses: {string.Join(", ", allOrders.GroupBy(o => o.Status).Select(g => $"{g.Key}={g.Count()}"))}");

        return (totalRevenue, monthlySales, todayOrdersCount, pendingOrdersCount);
    }

    public async Task<Order?> GetOrderByIdAsync(int orderId, int userId)
    {
        return await _context.Orders
            .Where(o => o.Id == orderId && o.UserId == userId)
            .Include(o => o.OrderItems)
            .Include(o => o.PlatformConnection)
            .FirstOrDefaultAsync();
    }

    public async Task<int> SyncOrdersFromAllPlatformsAsync(int userId, DateTime? startDate = null, DateTime? endDate = null, bool skipStockProcessing = false)
    {
        var platforms = await _context.PlatformConnections
            .Where(pc => pc.UserId == userId && pc.IsActive)
            .ToListAsync();

        int totalSynced = 0;

        foreach (var platform in platforms)
        {
            var synced = await SyncOrdersFromPlatformAsync(userId, platform.Id, startDate, endDate, skipStockProcessing);
            totalSynced += synced;
        }

        return totalSynced;
    }

    public async Task<int> SyncOrdersFromPlatformAsync(int userId, int platformConnectionId, DateTime? startDate = null, DateTime? endDate = null, bool skipStockProcessing = false)
    {
        var platform = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == platformConnectionId && pc.UserId == userId);

        if (platform == null || !platform.IsActive)
            return 0;

        int syncedCount = 0;

        try
        {
            if (platform.PlatformType == PlatformType.Trendyol)
            {
                syncedCount = await SyncTrendyolOrdersAsync(userId, platform, startDate, endDate, skipStockProcessing);
            }
            else if (platform.PlatformType == PlatformType.Hepsiburada)
            {
                syncedCount = await SyncHepsiburadaOrdersAsync(userId, platform, startDate, endDate, skipStockProcessing);
            }

            // Update last order fetch time
            platform.LastOrderFetchAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            // Log error but don't throw - we want to continue with other platforms
            Console.WriteLine($"ERROR syncing orders from {platform.PlatformType}: {ex.Message}");
            Console.WriteLine($"Stack trace: {ex.StackTrace}");
            if (ex.InnerException != null)
            {
                Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
            }
        }

        return syncedCount;
    }

    private async Task<int> SyncTrendyolOrdersAsync(int userId, PlatformConnection platform, DateTime? startDate, DateTime? endDate, bool skipStockProcessing = false)
    {
        // Decrypt credentials
        var apiKey = _dataProtector.Unprotect(platform.AccessToken);
        var parts = platform.RefreshToken?.Split('|') ?? Array.Empty<string>();

        if (parts.Length != 2)
            return 0;

        var apiSecret = _dataProtector.Unprotect(parts[0]);
        var supplierId = _dataProtector.Unprotect(parts[1]);

        // Don't apply date filter if not provided - let Trendyol return all available orders
        var effectiveStartDate = startDate;
        var effectiveEndDate = endDate;

        if (effectiveStartDate.HasValue && effectiveEndDate.HasValue)
        {
            Console.WriteLine($"DEBUG: Syncing Trendyol orders from {effectiveStartDate:yyyy-MM-dd} to {effectiveEndDate:yyyy-MM-dd} (skipStockProcessing: {skipStockProcessing})");
        }
        else
        {
            Console.WriteLine($"DEBUG: Syncing ALL Trendyol orders (no date filter, skipStockProcessing: {skipStockProcessing})");
        }

        int syncedCount = 0;
        int currentPage = 0;
        bool hasMorePages = true;

        // Loop through all pages
        while (hasMorePages)
        {
            // Fetch shipment packages from Trendyol
            var filter = new TrendyolOrderFilterRequest
            {
                StartDate = effectiveStartDate,
                EndDate = effectiveEndDate,
                Page = currentPage,
                Size = 200
            };

            var response = await _trendyolService.GetShipmentPackagesAsync(
                apiKey,
                apiSecret,
                supplierId,
                filter
            );

            Console.WriteLine($"DEBUG: Page {currentPage}: Fetched {response.Content.Count} orders, Total: {response.TotalElements}");

            foreach (var trendyolPackage in response.Content)
            {
                // Check if order already exists
                var existingOrder = await _context.Orders
                    .FirstOrDefaultAsync(o => o.PlatformOrderId == trendyolPackage.OrderNumber
                        && o.PlatformConnectionId == platform.Id);

                if (existingOrder != null)
                {
                    // Update existing order status
                    existingOrder.Status = ParseOrderStatus(trendyolPackage.Status);
                    existingOrder.UpdatedAt = DateTime.UtcNow;
                }
                else
                {
                    // Create new order
                    var order = new Order
                    {
                        UserId = userId,
                        PlatformConnectionId = platform.Id,
                        PlatformOrderId = trendyolPackage.OrderNumber,
                        OrderNumber = trendyolPackage.OrderNumber,
                        OrderDate = DateTimeOffset.FromUnixTimeMilliseconds(trendyolPackage.OrderDate).UtcDateTime,
                        Status = ParseOrderStatus(trendyolPackage.Status),
                        // If skipStockProcessing is true, mark as Skipped so job won't process it
                        InternalStatus = skipStockProcessing ? InternalProcessingStatus.Skipped : InternalProcessingStatus.New,
                        TotalAmount = trendyolPackage.TotalPrice,
                        CustomerName = $"{trendyolPackage.CustomerFirstName} {trendyolPackage.CustomerLastName}",
                        CustomerEmail = trendyolPackage.CustomerEmail,
                        CustomerAddress = trendyolPackage.ShipmentAddress != null
                            ? $"{trendyolPackage.ShipmentAddress.FullName}, {trendyolPackage.ShipmentAddress.Address}, {trendyolPackage.ShipmentAddress.District}, {trendyolPackage.ShipmentAddress.City}"
                            : "",
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow,
                        OrderItems = trendyolPackage.Lines.Select(line => new OrderItem
                        {
                            ProductName = line.ProductName,
                            SKU = line.Barcode,
                            Quantity = line.Quantity,
                            UnitPrice = line.Price,
                            TotalPrice = line.Amount
                        }).ToList()
                    };

                    _context.Orders.Add(order);
                    syncedCount++;
                }
            }

            // Check if there are more pages
            hasMorePages = response.Content.Count >= filter.Size && (currentPage + 1) * filter.Size < response.TotalElements;
            currentPage++;

            // Save changes after each page to avoid large transactions
            await _context.SaveChangesAsync();
        }

        Console.WriteLine($"DEBUG: Total synced {syncedCount} new Trendyol orders");
        return syncedCount;
    }

    private async Task<int> SyncHepsiburadaOrdersAsync(int userId, PlatformConnection platform, DateTime? startDate, DateTime? endDate, bool skipStockProcessing = false)
    {
        // Decrypt credentials - support both ::: (new) and | (old) delimiters
        string[] credParts;
        if (platform.AccessToken?.Contains(":::") == true)
        {
            credParts = platform.AccessToken.Split(new[] { ":::" }, StringSplitOptions.None);
        }
        else
        {
            credParts = platform.AccessToken?.Split('|') ?? Array.Empty<string>();
        }

        if (credParts.Length < 2)
            return 0;

        var username = _dataProtector.Unprotect(credParts[0]);
        var password = _dataProtector.Unprotect(credParts[1]);
        var merchantId = _dataProtector.Unprotect(platform.RefreshToken ?? "");
        var userAgent = credParts.Length >= 3 ? _dataProtector.Unprotect(credParts[2]) : "";

        // Default to last 30 days for Hepsiburada (required parameter)
        var effectiveStartDate = startDate ?? DateTime.UtcNow.AddDays(-30);
        var effectiveEndDate = endDate ?? DateTime.UtcNow;

        Console.WriteLine($"DEBUG: Syncing Hepsiburada orders from {effectiveStartDate:yyyy-MM-dd} to {effectiveEndDate:yyyy-MM-dd} (skipStockProcessing: {skipStockProcessing})");

        // Fetch orders from Hepsiburada
        var hepsiburadaOrders = await _hepsiburadaService.GetOrdersAsync(
            username,
            password,
            merchantId,
            effectiveStartDate,
            effectiveEndDate,
            userAgent
        );

        Console.WriteLine($"DEBUG: Fetched {hepsiburadaOrders.Count} orders from Hepsiburada");

        int syncedCount = 0;

        foreach (var hbOrder in hepsiburadaOrders)
        {
            // Check if order already exists
            var existingOrder = await _context.Orders
                .FirstOrDefaultAsync(o => o.PlatformOrderId == hbOrder.OrderNumber
                    && o.PlatformConnectionId == platform.Id);

            if (existingOrder != null)
            {
                // Update existing order status
                existingOrder.Status = ParseOrderStatus(hbOrder.Status);
                existingOrder.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                // Create new order
                var order = new Order
                {
                    UserId = userId,
                    PlatformConnectionId = platform.Id,
                    PlatformOrderId = hbOrder.OrderNumber,
                    OrderNumber = hbOrder.OrderNumber,
                    OrderDate = hbOrder.OrderDate,
                    Status = ParseOrderStatus(hbOrder.Status),
                    // If skipStockProcessing is true, mark as Skipped so job won't process it
                    InternalStatus = skipStockProcessing ? InternalProcessingStatus.Skipped : InternalProcessingStatus.New,
                    TotalAmount = hbOrder.TotalAmount,
                    CustomerName = hbOrder.Customer.Name,
                    CustomerEmail = hbOrder.Customer.Email,
                    CustomerPhone = hbOrder.Customer.Phone,
                    CustomerAddress = $"{hbOrder.Customer.Name}, {hbOrder.Customer.Phone}",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow,
                    OrderItems = hbOrder.Items.Select(item => new OrderItem
                    {
                        ProductName = item.ProductName,
                        SKU = item.MerchantSku,
                        Quantity = item.Quantity,
                        UnitPrice = item.Price,
                        TotalPrice = item.Price * item.Quantity
                    }).ToList()
                };

                _context.Orders.Add(order);
                syncedCount++;
            }
        }

        await _context.SaveChangesAsync();
        Console.WriteLine($"DEBUG: Total synced {syncedCount} new Hepsiburada orders");
        return syncedCount;
    }

    private OrderStatus ParseOrderStatus(string status)
    {
        return status.ToLower() switch
        {
            // Trendyol statuses
            "pending" or "beklemede" => OrderStatus.Pending,
            "approved" or "onaylandı" or "onaylandi" => OrderStatus.Approved,
            "shipped" or "kargoya verildi" => OrderStatus.Shipped,
            "delivered" or "teslim edildi" => OrderStatus.Delivered,
            "cancelled" or "iptal edildi" or "canceled" => OrderStatus.Cancelled,
            // Hepsiburada statuses
            "open" => OrderStatus.Pending,
            "unpacked" => OrderStatus.Pending,
            "packaged" => OrderStatus.Approved,
            "intransit" => OrderStatus.Shipped,
            "cancelledbymerchant" or "cancelledbycustomer" => OrderStatus.Cancelled,
            _ => OrderStatus.Pending
        };
    }

    // DEBUG METHOD - Remove after testing
    public async Task<List<Order>> GetAllOrdersDebugAsync()
    {
        return await _context.Orders.ToListAsync();
    }
}
