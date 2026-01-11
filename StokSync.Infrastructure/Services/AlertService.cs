using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using StokSync.Core.DTOs;
using StokSync.Core.Entities;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

public class AlertService : IAlertService
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<AlertService> _logger;
    private readonly ITelegramBotService _telegramBotService;

    // Alert thresholds
    private const int StockoutWarningDays = 7; // Warn when stock will run out in 7 days

    public AlertService(
        ApplicationDbContext context,
        ILogger<AlertService> logger,
        ITelegramBotService telegramBotService)
    {
        _context = context;
        _logger = logger;
        _telegramBotService = telegramBotService;
    }

    public async Task<AlertListResponseDto> GetAlertsAsync(
        int userId,
        int page = 1,
        int pageSize = 20,
        AlertSeverity? severity = null,
        bool includeRead = false,
        bool includeDismissed = false)
    {
        var query = _context.StockAlerts
            .Include(a => a.Product)
            .Where(a => a.UserId == userId);

        if (!includeDismissed)
            query = query.Where(a => !a.IsDismissed);

        if (!includeRead)
            query = query.Where(a => !a.IsRead);

        if (severity.HasValue)
            query = query.Where(a => a.Severity == severity.Value);

        var totalCount = await query.CountAsync();
        var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

        var alerts = await query
            .OrderByDescending(a => a.Severity)
            .ThenByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var summary = await GetAlertSummaryAsync(userId);

        return new AlertListResponseDto
        {
            Alerts = alerts.Select(MapToDto).ToList(),
            Summary = summary,
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount,
            TotalPages = totalPages
        };
    }

    public async Task<AlertSummaryDto> GetAlertSummaryAsync(int userId)
    {
        var alerts = await _context.StockAlerts
            .Where(a => a.UserId == userId && !a.IsDismissed)
            .ToListAsync();

        return new AlertSummaryDto
        {
            TotalAlerts = alerts.Count,
            UnreadAlerts = alerts.Count(a => !a.IsRead),
            CriticalCount = alerts.Count(a => a.Severity == AlertSeverity.Critical && !a.IsRead),
            WarningCount = alerts.Count(a => a.Severity == AlertSeverity.Warning && !a.IsRead),
            InfoCount = alerts.Count(a => a.Severity == AlertSeverity.Info && !a.IsRead)
        };
    }

    public async Task<AlertDto?> GetAlertByIdAsync(int userId, int alertId)
    {
        var alert = await _context.StockAlerts
            .Include(a => a.Product)
            .FirstOrDefaultAsync(a => a.Id == alertId && a.UserId == userId);

        return alert == null ? null : MapToDto(alert);
    }

    public async Task<bool> MarkAsReadAsync(int userId, List<int> alertIds)
    {
        var alerts = await _context.StockAlerts
            .Where(a => alertIds.Contains(a.Id) && a.UserId == userId && !a.IsRead)
            .ToListAsync();

        foreach (var alert in alerts)
        {
            alert.IsRead = true;
            alert.ReadAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> MarkAllAsReadAsync(int userId)
    {
        var alerts = await _context.StockAlerts
            .Where(a => a.UserId == userId && !a.IsRead)
            .ToListAsync();

        foreach (var alert in alerts)
        {
            alert.IsRead = true;
            alert.ReadAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DismissAlertsAsync(int userId, List<int> alertIds)
    {
        var alerts = await _context.StockAlerts
            .Where(a => alertIds.Contains(a.Id) && a.UserId == userId && !a.IsDismissed)
            .ToListAsync();

        foreach (var alert in alerts)
        {
            alert.IsDismissed = true;
            alert.DismissedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<int> GenerateAlertsForUserAsync(int userId)
    {
        var alertsGenerated = 0;
        var newAlerts = new List<StockAlert>();

        // Get user for notification preferences
        var user = await _context.Users.FindAsync(userId);
        if (user == null)
        {
            _logger.LogWarning("User {UserId} not found for alert generation", userId);
            return 0;
        }

        var products = await _context.Products
            .Where(p => p.UserId == userId)
            .ToListAsync();

        // Get sales data for last 30 days
        var thirtyDaysAgo = DateTime.UtcNow.AddDays(-30);
        var salesData = await _context.OrderItems
            .Include(oi => oi.Order)
            .Where(oi => oi.Order!.UserId == userId &&
                        oi.Order.OrderDate >= thirtyDaysAgo &&
                        oi.ProductId != null)
            .GroupBy(oi => oi.ProductId)
            .Select(g => new
            {
                ProductId = g.Key,
                TotalSold = g.Sum(x => x.Quantity)
            })
            .ToListAsync();

        foreach (var product in products)
        {
            var productSales = salesData.FirstOrDefault(s => s.ProductId == product.Id);
            var totalSold = productSales?.TotalSold ?? 0;
            var avgDailySales = totalSold / 30m;

            // Check for existing active alerts for this product
            var existingAlerts = await _context.StockAlerts
                .Where(a => a.UserId == userId &&
                           a.ProductId == product.Id &&
                           !a.IsDismissed)
                .ToListAsync();

            // OUT_OF_STOCK alert
            if (product.MasterStock <= 0)
            {
                var existingOutOfStock = existingAlerts.Any(a => a.AlertType == AlertType.OutOfStock);
                if (!existingOutOfStock)
                {
                    var alert = new StockAlert
                    {
                        UserId = userId,
                        ProductId = product.Id,
                        Product = product,
                        AlertType = AlertType.OutOfStock,
                        Severity = AlertSeverity.Critical,
                        Message = $"{product.Name} tukendi! Acil stok girisi gerekiyor.",
                        CurrentStock = product.MasterStock,
                        SafetyStock = product.SafetyStock,
                        AvgDailySales = avgDailySales
                    };
                    await CreateAlertAsync(alert);
                    newAlerts.Add(alert);
                    alertsGenerated++;
                }
            }
            // LOW_STOCK alert
            else if (product.MasterStock <= product.SafetyStock)
            {
                var existingLowStock = existingAlerts.Any(a => a.AlertType == AlertType.LowStock);
                if (!existingLowStock)
                {
                    var alert = new StockAlert
                    {
                        UserId = userId,
                        ProductId = product.Id,
                        Product = product,
                        AlertType = AlertType.LowStock,
                        Severity = AlertSeverity.Warning,
                        Message = $"{product.Name} guvenlik stogununun altinda. Mevcut: {product.MasterStock}, Guvenlik: {product.SafetyStock}",
                        CurrentStock = product.MasterStock,
                        SafetyStock = product.SafetyStock,
                        AvgDailySales = avgDailySales
                    };
                    await CreateAlertAsync(alert);
                    newAlerts.Add(alert);
                    alertsGenerated++;
                }
            }
            // STOCKOUT_WARNING alert (predicted to run out)
            else if (avgDailySales > 0)
            {
                var daysUntilStockout = (int)(product.MasterStock / avgDailySales);

                if (daysUntilStockout <= StockoutWarningDays)
                {
                    var existingWarning = existingAlerts.Any(a => a.AlertType == AlertType.StockoutWarning);
                    if (!existingWarning)
                    {
                        var alert = new StockAlert
                        {
                            UserId = userId,
                            ProductId = product.Id,
                            Product = product,
                            AlertType = AlertType.StockoutWarning,
                            Severity = AlertSeverity.Warning,
                            Message = $"{product.Name} tahmini {daysUntilStockout} gun icinde tukenebilir. Gunluk satis: {avgDailySales:F1}",
                            CurrentStock = product.MasterStock,
                            SafetyStock = product.SafetyStock,
                            DaysUntilStockout = daysUntilStockout,
                            AvgDailySales = avgDailySales
                        };
                        await CreateAlertAsync(alert);
                        newAlerts.Add(alert);
                        alertsGenerated++;
                    }
                }
            }

            // Remove outdated alerts if stock has been replenished
            if (product.MasterStock > 0)
            {
                var outOfStockAlerts = existingAlerts.Where(a => a.AlertType == AlertType.OutOfStock);
                foreach (var alert in outOfStockAlerts)
                {
                    alert.IsDismissed = true;
                    alert.DismissedAt = DateTime.UtcNow;
                }
            }

            if (product.MasterStock > product.SafetyStock)
            {
                var lowStockAlerts = existingAlerts.Where(a => a.AlertType == AlertType.LowStock);
                foreach (var alert in lowStockAlerts)
                {
                    alert.IsDismissed = true;
                    alert.DismissedAt = DateTime.UtcNow;
                }
            }
        }

        await _context.SaveChangesAsync();
        _logger.LogInformation("Generated {Count} alerts for user {UserId}", alertsGenerated, userId);

        // Send Telegram notifications for new alerts
        if (newAlerts.Any() && user.TelegramAlertNotifications && user.TelegramChatId.HasValue)
        {
            try
            {
                var criticalAlerts = newAlerts.Where(a => a.Severity == AlertSeverity.Critical).ToList();
                var warningAlerts = newAlerts.Where(a => a.Severity == AlertSeverity.Warning).ToList();

                if (criticalAlerts.Any() || warningAlerts.Any())
                {
                    var message = FormatAlertNotificationMessage(criticalAlerts, warningAlerts);
                    await _telegramBotService.SendMessageAsync(user.TelegramChatId.Value, message);
                }

                _logger.LogInformation("Telegram alert notification sent to user {UserId}", userId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send Telegram alert notification to user {UserId}", userId);
                // Don't fail alert generation if Telegram notification fails
            }
        }

        return alertsGenerated;
    }

    private string FormatAlertNotificationMessage(List<StockAlert> criticalAlerts, List<StockAlert> warningAlerts)
    {
        var sb = new System.Text.StringBuilder();
        sb.AppendLine("🔔 *Stok Uyarıları*\n");

        if (criticalAlerts.Any())
        {
            sb.AppendLine("🔴 *Kritik:*");
            foreach (var alert in criticalAlerts)
            {
                sb.AppendLine($"• {alert.Product?.Name ?? "Ürün"}: {alert.Message}");
            }
            sb.AppendLine();
        }

        if (warningAlerts.Any())
        {
            sb.AppendLine("🟡 *Uyarı:*");
            foreach (var alert in warningAlerts)
            {
                sb.AppendLine($"• {alert.Product?.Name ?? "Ürün"}: {alert.Message}");
            }
        }

        sb.AppendLine("\n_/dusukstok yazarak tüm düşük stokları görebilirsiniz._");
        return sb.ToString();
    }

    public async Task<int> GenerateAlertsForAllUsersAsync()
    {
        var userIds = await _context.Users.Select(u => u.Id).ToListAsync();
        var totalAlerts = 0;

        foreach (var userId in userIds)
        {
            try
            {
                var alerts = await GenerateAlertsForUserAsync(userId);
                totalAlerts += alerts;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating alerts for user {UserId}", userId);
            }
        }

        _logger.LogInformation("Generated {TotalAlerts} alerts for {UserCount} users",
            totalAlerts, userIds.Count);

        return totalAlerts;
    }

    public async Task<List<ProductAnalytics>> GetProductAnalyticsAsync(int userId)
    {
        var products = await _context.Products
            .Where(p => p.UserId == userId)
            .ToListAsync();

        var thirtyDaysAgo = DateTime.UtcNow.AddDays(-30);
        var salesData = await _context.OrderItems
            .Include(oi => oi.Order)
            .Where(oi => oi.Order!.UserId == userId &&
                        oi.Order.OrderDate >= thirtyDaysAgo &&
                        oi.ProductId != null)
            .GroupBy(oi => oi.ProductId)
            .Select(g => new
            {
                ProductId = g.Key,
                TotalSold = g.Sum(x => x.Quantity)
            })
            .ToListAsync();

        var analytics = new List<ProductAnalytics>();

        foreach (var product in products)
        {
            var productSales = salesData.FirstOrDefault(s => s.ProductId == product.Id);
            var totalSold = productSales?.TotalSold ?? 0;
            var avgDailySales = totalSold / 30m;
            int? daysUntilStockout = avgDailySales > 0
                ? (int)(product.MasterStock / avgDailySales)
                : null;

            analytics.Add(new ProductAnalytics
            {
                ProductId = product.Id,
                ProductCode = product.MasterSKU,
                ProductName = product.Name,
                CurrentStock = product.MasterStock,
                SafetyStock = product.SafetyStock,
                AvgDailySales = avgDailySales,
                DaysUntilStockout = daysUntilStockout,
                TotalSoldLast30Days = totalSold,
                NeedsAttention = product.MasterStock <= product.SafetyStock ||
                                (daysUntilStockout.HasValue && daysUntilStockout <= StockoutWarningDays)
            });
        }

        return analytics.OrderBy(a => a.DaysUntilStockout ?? int.MaxValue).ToList();
    }

    public async Task<int?> CalculateDaysUntilStockoutAsync(int productId)
    {
        var product = await _context.Products.FindAsync(productId);
        if (product == null) return null;

        var thirtyDaysAgo = DateTime.UtcNow.AddDays(-30);
        var totalSold = await _context.OrderItems
            .Include(oi => oi.Order)
            .Where(oi => oi.ProductId == productId &&
                        oi.Order!.OrderDate >= thirtyDaysAgo)
            .SumAsync(oi => oi.Quantity);

        if (totalSold == 0) return null;

        var avgDailySales = totalSold / 30m;
        return (int)(product.MasterStock / avgDailySales);
    }

    private async Task CreateAlertAsync(StockAlert alert)
    {
        _context.StockAlerts.Add(alert);
        await _context.SaveChangesAsync();
    }

    private static AlertDto MapToDto(StockAlert alert)
    {
        var timeAgo = GetTimeAgo(alert.CreatedAt);

        return new AlertDto
        {
            Id = alert.Id,
            ProductId = alert.ProductId,
            ProductName = alert.Product?.Name ?? "Unknown",
            ProductCode = alert.Product?.MasterSKU ?? "Unknown",
            AlertType = alert.AlertType,
            AlertTypeText = GetAlertTypeText(alert.AlertType),
            Severity = alert.Severity,
            SeverityText = GetSeverityText(alert.Severity),
            Message = alert.Message,
            CurrentStock = alert.CurrentStock,
            SafetyStock = alert.SafetyStock,
            DaysUntilStockout = alert.DaysUntilStockout,
            AvgDailySales = alert.AvgDailySales,
            IsRead = alert.IsRead,
            IsDismissed = alert.IsDismissed,
            CreatedAt = alert.CreatedAt,
            TimeAgo = timeAgo
        };
    }

    private static string GetAlertTypeText(AlertType type) => type switch
    {
        AlertType.OutOfStock => "TUKENDI",
        AlertType.LowStock => "DUSUK STOK",
        AlertType.StockoutWarning => "TUKENME UYARISI",
        AlertType.TrendAlert => "TREND UYARISI",
        _ => type.ToString()
    };

    private static string GetSeverityText(AlertSeverity severity) => severity switch
    {
        AlertSeverity.Critical => "Kritik",
        AlertSeverity.Warning => "Uyari",
        AlertSeverity.Info => "Bilgi",
        _ => severity.ToString()
    };

    private static string GetTimeAgo(DateTime dateTime)
    {
        var diff = DateTime.UtcNow - dateTime;

        if (diff.TotalMinutes < 1) return "az once";
        if (diff.TotalMinutes < 60) return $"{(int)diff.TotalMinutes} dk once";
        if (diff.TotalHours < 24) return $"{(int)diff.TotalHours} saat once";
        if (diff.TotalDays < 7) return $"{(int)diff.TotalDays} gun once";

        return dateTime.ToString("dd MMM yyyy");
    }
}
