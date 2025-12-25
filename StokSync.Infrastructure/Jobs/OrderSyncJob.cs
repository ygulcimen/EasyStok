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
    private readonly ILogger<OrderSyncJob> _logger;

    public OrderSyncJob(
        ApplicationDbContext context,
        IOrderService orderService,
        ILogger<OrderSyncJob> logger)
    {
        _context = context;
        _orderService = orderService;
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
            int totalFailed = 0;

            foreach (var userId in activeUserIds)
            {
                try
                {
                    // Sync orders from last 7 days
                    var startDate = DateTime.UtcNow.AddDays(-7);
                    var endDate = DateTime.UtcNow;

                    var syncedCount = await _orderService.SyncOrdersFromAllPlatformsAsync(userId, startDate, endDate);
                    totalSynced += syncedCount;

                    _logger.LogInformation($"Synced {syncedCount} orders for user {userId}");

                    // Add small delay to avoid rate limiting
                    await Task.Delay(500);
                }
                catch (Exception ex)
                {
                    totalFailed++;
                    _logger.LogError(ex, $"Failed to sync orders for user {userId}");
                }
            }

            _logger.LogInformation($"Order sync job completed. Synced: {totalSynced}, Failed: {totalFailed}");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Order sync job failed");
        }
    }
}
