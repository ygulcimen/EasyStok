using StokSync.Core.DTOs;
using StokSync.Core.Entities;

namespace StokSync.Core.Interfaces;

public interface IAlertService
{
    /// <summary>
    /// Get all alerts for a user with pagination and filtering
    /// </summary>
    Task<AlertListResponseDto> GetAlertsAsync(
        int userId,
        int page = 1,
        int pageSize = 20,
        AlertSeverity? severity = null,
        bool includeRead = false,
        bool includeDismissed = false);

    /// <summary>
    /// Get alert summary (counts by type)
    /// </summary>
    Task<AlertSummaryDto> GetAlertSummaryAsync(int userId);

    /// <summary>
    /// Get a specific alert by ID
    /// </summary>
    Task<AlertDto?> GetAlertByIdAsync(int userId, int alertId);

    /// <summary>
    /// Mark alerts as read
    /// </summary>
    Task<bool> MarkAsReadAsync(int userId, List<int> alertIds);

    /// <summary>
    /// Mark all alerts as read
    /// </summary>
    Task<bool> MarkAllAsReadAsync(int userId);

    /// <summary>
    /// Dismiss alerts (won't show again)
    /// </summary>
    Task<bool> DismissAlertsAsync(int userId, List<int> alertIds);

    /// <summary>
    /// Generate alerts for all products of a user
    /// Called by background job
    /// </summary>
    Task<int> GenerateAlertsForUserAsync(int userId);

    /// <summary>
    /// Generate alerts for all users
    /// Called by background job
    /// </summary>
    Task<int> GenerateAlertsForAllUsersAsync();

    /// <summary>
    /// Get product analytics with sales predictions
    /// </summary>
    Task<List<ProductAnalytics>> GetProductAnalyticsAsync(int userId);

    /// <summary>
    /// Calculate days until stockout for a product
    /// </summary>
    Task<int?> CalculateDaysUntilStockoutAsync(int productId);
}
