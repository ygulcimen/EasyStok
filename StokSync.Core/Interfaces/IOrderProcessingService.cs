using StokSync.Core.Entities;

namespace StokSync.Core.Interfaces;

public interface IOrderProcessingService
{
    /// <summary>
    /// Process an incoming order from a platform.
    /// Deducts stock from MasterStock and source platform,
    /// and caps other platforms if they exceed new MasterStock.
    /// </summary>
    Task<OrderProcessingResult> ProcessOrderAsync(
        int userId,
        int productId,
        int sourcePlatformConnectionId,
        string platformOrderId,
        string? platformOrderLineId,
        int quantity,
        string orderStatus,
        DateTime? orderDate = null);

    /// <summary>
    /// Handle order cancellation - refund stock to affected platforms
    /// </summary>
    Task<OrderProcessingResult> ProcessCancellationAsync(
        int userId,
        int platformConnectionId,
        string platformOrderId,
        int productId);

    /// <summary>
    /// Check if an order has already been processed
    /// </summary>
    Task<ProcessedOrder?> GetProcessedOrderAsync(
        int platformConnectionId,
        string platformOrderId,
        int productId);

    /// <summary>
    /// Update platform stock and sync to platform API
    /// </summary>
    Task<bool> UpdatePlatformStockAsync(
        int userId,
        int productId,
        int platformConnectionId,
        int newStock);

    /// <summary>
    /// Update master stock and optionally cap platform stocks
    /// </summary>
    Task<bool> UpdateMasterStockAsync(
        int userId,
        int productId,
        int newMasterStock,
        bool capPlatformStocks = true);
}

public class OrderProcessingResult
{
    public bool Success { get; set; }
    public string? ErrorMessage { get; set; }
    public int? NewMasterStock { get; set; }
    public List<PlatformStockChange> AffectedPlatforms { get; set; } = new();
}

public class PlatformStockChange
{
    public int PlatformConnectionId { get; set; }
    public string PlatformName { get; set; } = string.Empty;
    public int PreviousStock { get; set; }
    public int NewStock { get; set; }
    public bool SyncedToApi { get; set; }
}
