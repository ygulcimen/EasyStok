namespace StokSync.Core.Enums;

/// <summary>
/// Internal status tracking how our system has processed the order.
/// This is separate from platform status (Pending, Shipped, etc.)
/// </summary>
public enum InternalProcessingStatus
{
    /// <summary>
    /// Order has been synced from platform but not yet processed for stock
    /// </summary>
    New = 0,

    /// <summary>
    /// Order is being processed (stock deduction in progress)
    /// </summary>
    Processing = 1,

    /// <summary>
    /// Stock has been successfully deducted for all items
    /// </summary>
    StockDeducted = 2,

    /// <summary>
    /// Stock was refunded due to cancellation
    /// </summary>
    StockRefunded = 3,

    /// <summary>
    /// Some items couldn't be matched to products (partial processing)
    /// </summary>
    PartiallyProcessed = 4,

    /// <summary>
    /// No stock action needed (e.g., cancelled before processing)
    /// </summary>
    Skipped = 5,

    /// <summary>
    /// Processing failed due to an error
    /// </summary>
    Failed = 6
}
