using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Jobs;

public class StockSyncJob
{
    private readonly ApplicationDbContext _context;
    private readonly IProductService _productService;
    private readonly ILogger<StockSyncJob> _logger;

    public StockSyncJob(
        ApplicationDbContext context,
        IProductService productService,
        ILogger<StockSyncJob> logger)
    {
        _context = context;
        _productService = productService;
        _logger = logger;
    }

    public async Task ExecuteAsync()
    {
        _logger.LogInformation("Starting automatic stock sync job...");

        try
        {
            // Get all users with active subscriptions
            var activeUsers = await _context.Users
                .Where(u => u.Subscriptions.Any(s => s.Status == Core.Enums.SubscriptionStatus.Active || s.Status == Core.Enums.SubscriptionStatus.Trial))
                .Select(u => u.Id)
                .ToListAsync();

            _logger.LogInformation($"Found {activeUsers.Count} active users to sync");

            int totalProductsSynced = 0;
            int totalFailures = 0;

            foreach (var userId in activeUsers)
            {
                try
                {
                    // Get all products for this user that have platform mappings
                    var products = await _context.Products
                        .Where(p => p.UserId == userId && p.ProductMappings.Any())
                        .Select(p => p.Id)
                        .ToListAsync();

                    _logger.LogInformation($"Syncing {products.Count} products for user {userId}");

                    foreach (var productId in products)
                    {
                        try
                        {
                            var success = await _productService.SyncProductStockAsync(productId, userId);

                            if (success)
                            {
                                totalProductsSynced++;
                            }
                            else
                            {
                                totalFailures++;
                                _logger.LogWarning($"Failed to sync product {productId} for user {userId}");
                            }

                            // Small delay to avoid rate limiting
                            await Task.Delay(100);
                        }
                        catch (Exception ex)
                        {
                            totalFailures++;
                            _logger.LogError(ex, $"Error syncing product {productId} for user {userId}");
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, $"Error syncing products for user {userId}");
                }
            }

            _logger.LogInformation($"Stock sync job completed. Synced: {totalProductsSynced}, Failed: {totalFailures}");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Critical error in stock sync job");
            throw;
        }
    }
}
