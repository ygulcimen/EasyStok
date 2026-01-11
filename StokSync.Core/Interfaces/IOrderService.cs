using StokSync.Core.Entities;

namespace StokSync.Core.Interfaces;

public interface IOrderService
{
    Task<List<Order>> GetAllOrdersAsync(int userId);
    Task<(List<Order> orders, int totalCount)> GetOrdersAsync(int userId, int page, int pageSize, string? status = null, string? search = null);
    Task<(decimal totalRevenue, decimal monthlySales, int todayOrdersCount, int pendingOrdersCount)> GetOrderStatsAsync(int userId);
    Task<Order?> GetOrderByIdAsync(int orderId, int userId);
    Task<int> SyncOrdersFromAllPlatformsAsync(int userId, DateTime? startDate = null, DateTime? endDate = null, bool skipStockProcessing = false);
    Task<int> SyncOrdersFromPlatformAsync(int userId, int platformConnectionId, DateTime? startDate = null, DateTime? endDate = null, bool skipStockProcessing = false);
    Task<List<Order>> GetAllOrdersDebugAsync(); // DEBUG - Remove after testing
}
