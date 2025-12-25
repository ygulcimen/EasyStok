using StokSync.Core.DTOs;
using StokSync.Core.Entities;

namespace StokSync.Core.Interfaces;

public interface IWhatsAppService
{
    /// <summary>
    /// Parse incoming WhatsApp message into a command
    /// </summary>
    WhatsAppCommand ParseCommand(string message);

    /// <summary>
    /// Process a stock query command (e.g., "stok NIKE-001")
    /// </summary>
    Task<StockQueryResult> QueryStockAsync(int userId, string productCode);

    /// <summary>
    /// Process a stock update command (e.g., "stok NIKE-001 +10" or "stok NIKE-001 -5")
    /// </summary>
    Task<StockQueryResult> UpdateStockAsync(int userId, string productCode, int change);

    /// <summary>
    /// Get low stock products for a user
    /// </summary>
    Task<List<LowStockProduct>> GetLowStockProductsAsync(int userId, int limit = 10);

    /// <summary>
    /// Send a WhatsApp message
    /// </summary>
    Task<bool> SendMessageAsync(string phoneNumber, string message);

    /// <summary>
    /// Get user ID by phone number (for WhatsApp authentication)
    /// </summary>
    Task<int?> GetUserIdByPhoneAsync(string phoneNumber);

    /// <summary>
    /// Send stock alert notification via WhatsApp
    /// </summary>
    Task<bool> SendAlertNotificationAsync(User user, StockAlert alert);

    /// <summary>
    /// Send multiple stock alerts as a summary via WhatsApp
    /// </summary>
    Task<bool> SendAlertSummaryAsync(User user, List<StockAlert> alerts);

    /// <summary>
    /// Format stock query response for WhatsApp
    /// </summary>
    string FormatStockResponse(StockQueryResult result);

    /// <summary>
    /// Format stock update response for WhatsApp
    /// </summary>
    string FormatStockUpdateResponse(StockQueryResult result);

    /// <summary>
    /// Format low stock list response for WhatsApp
    /// </summary>
    string FormatLowStockResponse(List<LowStockProduct> products);

    /// <summary>
    /// Format help message for WhatsApp
    /// </summary>
    string GetHelpMessage();
}
