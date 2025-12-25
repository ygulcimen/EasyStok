using System.Net.Http.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using StokSync.Core.DTOs;
using StokSync.Core.Entities;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

public class WhatsAppService : IWhatsAppService
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<WhatsAppService> _logger;

    private readonly string _whatsAppApiUrl;
    private readonly string _whatsAppToken;
    private readonly string _phoneNumberId;

    public WhatsAppService(
        ApplicationDbContext context,
        IConfiguration configuration,
        IHttpClientFactory httpClientFactory,
        ILogger<WhatsAppService> logger)
    {
        _context = context;
        _configuration = configuration;
        _httpClientFactory = httpClientFactory;
        _logger = logger;

        _whatsAppApiUrl = _configuration["WhatsApp:ApiUrl"] ?? "https://graph.facebook.com/v18.0";
        _whatsAppToken = _configuration["WhatsApp:AccessToken"] ?? "";
        _phoneNumberId = _configuration["WhatsApp:PhoneNumberId"] ?? "";
    }

    public WhatsAppCommand ParseCommand(string message)
    {
        var command = new WhatsAppCommand
        {
            RawMessage = message,
            IsValid = false
        };

        if (string.IsNullOrWhiteSpace(message))
        {
            command.ErrorMessage = "Boş mesaj";
            return command;
        }

        var trimmedMessage = message.Trim().ToLowerInvariant();

        // Help command: "yardim" or "yardım" or "help"
        if (trimmedMessage == "yardim" || trimmedMessage == "yardım" || trimmedMessage == "help")
        {
            command.CommandType = "yardim";
            command.IsValid = true;
            return command;
        }

        // Low stock list command: "stoklar" or "düşük stoklar"
        if (trimmedMessage == "stoklar" || trimmedMessage == "dusuk stoklar" || trimmedMessage == "düşük stoklar")
        {
            command.CommandType = "stoklar";
            command.IsValid = true;
            return command;
        }

        // Stock command: "stok <code>" or "stok <code> +/-<amount>"
        var stockPattern = @"^stok\s+([a-zA-Z0-9\-_]+)(?:\s*([+-]?\d+))?$";
        var match = Regex.Match(trimmedMessage, stockPattern, RegexOptions.IgnoreCase);

        if (match.Success)
        {
            command.CommandType = "stok";
            command.ProductCode = match.Groups[1].Value.ToUpperInvariant();
            command.IsValid = true;

            if (match.Groups[2].Success)
            {
                var changeStr = match.Groups[2].Value;
                if (int.TryParse(changeStr, out int change))
                {
                    command.StockChange = change;
                }
                else
                {
                    command.IsValid = false;
                    command.ErrorMessage = "Geçersiz stok miktarı";
                }
            }

            return command;
        }

        command.ErrorMessage = "Komut anlaşılamadı. 'yardim' yazarak komutları görebilirsiniz.";
        return command;
    }

    public async Task<StockQueryResult> QueryStockAsync(int userId, string productCode)
    {
        var product = await _context.Products
            .Include(p => p.ProductMappings)
                .ThenInclude(pm => pm.PlatformConnection)
            .FirstOrDefaultAsync(p => p.UserId == userId &&
                (p.MasterSKU.ToLower() == productCode.ToLower() ||
                 p.Barcode == productCode ||
                 p.Sku == productCode));

        if (product == null)
        {
            return new StockQueryResult
            {
                Success = false,
                ErrorMessage = $"'{productCode}' kodlu ürün bulunamadı."
            };
        }

        var platformStatuses = product.ProductMappings
            .Where(pm => pm.PlatformConnection.IsActive)
            .Select(pm => new PlatformSyncStatus
            {
                PlatformName = pm.PlatformConnection.PlatformType.ToString(),
                IsSynced = pm.LastSyncedAt.HasValue && pm.LastSyncedAt.Value > DateTime.UtcNow.AddMinutes(-30),
                StockOnPlatform = pm.CurrentStockOnPlatform
            })
            .ToList();

        return new StockQueryResult
        {
            Success = true,
            ProductName = product.Name,
            ProductCode = product.MasterSKU,
            CurrentStock = product.MasterStock,
            SafetyStock = product.SafetyStock,
            PlatformStatuses = platformStatuses
        };
    }

    public async Task<StockQueryResult> UpdateStockAsync(int userId, string productCode, int change)
    {
        var product = await _context.Products
            .Include(p => p.ProductMappings)
                .ThenInclude(pm => pm.PlatformConnection)
            .FirstOrDefaultAsync(p => p.UserId == userId &&
                (p.MasterSKU.ToLower() == productCode.ToLower() ||
                 p.Barcode == productCode ||
                 p.Sku == productCode));

        if (product == null)
        {
            return new StockQueryResult
            {
                Success = false,
                ErrorMessage = $"'{productCode}' kodlu ürün bulunamadı."
            };
        }

        var previousStock = product.MasterStock;
        var newStock = previousStock + change;

        if (newStock < 0)
        {
            return new StockQueryResult
            {
                Success = false,
                ErrorMessage = $"Stok negatif olamaz. Mevcut stok: {previousStock}, İstenen düşüş: {Math.Abs(change)}"
            };
        }

        // Update the stock
        product.MasterStock = newStock;
        product.UpdatedAt = DateTime.UtcNow;

        // Create stock movement record
        var stockMovement = new StockMovement
        {
            ProductId = product.Id,
            UserId = userId,
            PreviousStock = previousStock,
            NewStock = newStock,
            Change = change,
            Source = "whatsapp",
            Note = $"WhatsApp ile güncellendi",
            CreatedAt = DateTime.UtcNow
        };

        _context.StockMovements.Add(stockMovement);
        await _context.SaveChangesAsync();

        // Get platform sync statuses
        var platformStatuses = product.ProductMappings
            .Where(pm => pm.PlatformConnection.IsActive)
            .Select(pm => new PlatformSyncStatus
            {
                PlatformName = pm.PlatformConnection.PlatformType.ToString(),
                IsSynced = false, // Will be synced by background job
                StockOnPlatform = pm.CurrentStockOnPlatform
            })
            .ToList();

        _logger.LogInformation(
            "Stock updated via WhatsApp: Product {ProductCode}, {PreviousStock} -> {NewStock} (Change: {Change})",
            productCode, previousStock, newStock, change);

        return new StockQueryResult
        {
            Success = true,
            ProductName = product.Name,
            ProductCode = product.MasterSKU,
            PreviousStock = previousStock,
            NewStock = newStock,
            Change = change,
            CurrentStock = newStock,
            SafetyStock = product.SafetyStock,
            PlatformStatuses = platformStatuses
        };
    }

    public async Task<List<LowStockProduct>> GetLowStockProductsAsync(int userId, int limit = 10)
    {
        return await _context.Products
            .Where(p => p.UserId == userId && p.MasterStock <= p.SafetyStock)
            .OrderBy(p => p.MasterStock - p.SafetyStock)
            .Take(limit)
            .Select(p => new LowStockProduct
            {
                ProductCode = p.MasterSKU,
                ProductName = p.Name,
                CurrentStock = p.MasterStock,
                SafetyStock = p.SafetyStock
            })
            .ToListAsync();
    }

    public async Task<bool> SendMessageAsync(string phoneNumber, string message)
    {
        if (string.IsNullOrEmpty(_whatsAppToken) || string.IsNullOrEmpty(_phoneNumberId))
        {
            _logger.LogWarning("WhatsApp not configured. Token or PhoneNumberId missing.");
            return false;
        }

        try
        {
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _whatsAppToken);

            var payload = new WhatsAppSendMessageRequest
            {
                MessagingProduct = "whatsapp",
                To = phoneNumber,
                Type = "text",
                Text = new WhatsAppSendText { Body = message }
            };

            var response = await client.PostAsJsonAsync(
                $"{_whatsAppApiUrl}/{_phoneNumberId}/messages",
                payload);

            if (response.IsSuccessStatusCode)
            {
                _logger.LogInformation("WhatsApp message sent to {PhoneNumber}", phoneNumber);
                return true;
            }

            var error = await response.Content.ReadAsStringAsync();
            _logger.LogError("Failed to send WhatsApp message: {Error}", error);
            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error sending WhatsApp message to {PhoneNumber}", phoneNumber);
            return false;
        }
    }

    public async Task<int?> GetUserIdByPhoneAsync(string phoneNumber)
    {
        // Normalize phone number (remove + and leading zeros)
        var normalizedPhone = phoneNumber.TrimStart('+', '0');
        var lastDigits = new string(normalizedPhone.TakeLast(10).ToArray());

        // Try to find user by phone number
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.PhoneNumber != null &&
                u.PhoneNumber.Replace("+", "").Replace(" ", "").Replace("-", "").EndsWith(lastDigits));

        return user?.Id;
    }

    public string FormatStockResponse(StockQueryResult result)
    {
        if (!result.Success)
        {
            return $"❌ {result.ErrorMessage}";
        }

        var response = $@"📦 *{result.ProductName}*
Kod: {result.ProductCode}
Stok: *{result.CurrentStock}* adet
Güvenlik Stoğu: {result.SafetyStock} adet";

        if (result.CurrentStock <= result.SafetyStock)
        {
            response += "\n⚠️ Düşük stok uyarısı!";
        }

        if (result.PlatformStatuses?.Any() == true)
        {
            response += "\n\n🔗 Platformlar:";
            foreach (var platform in result.PlatformStatuses)
            {
                var syncIcon = platform.IsSynced ? "✓" : "○";
                response += $"\n{syncIcon} {platform.PlatformName}: {platform.StockOnPlatform ?? 0}";
            }
        }

        return response;
    }

    public string FormatStockUpdateResponse(StockQueryResult result)
    {
        if (!result.Success)
        {
            return $"❌ {result.ErrorMessage}";
        }

        var changeSymbol = result.Change > 0 ? "+" : "";
        var response = $@"✅ *Stok Güncellendi!*

📦 {result.ProductName}
Kod: {result.ProductCode}
Önceki: {result.PreviousStock}
Değişim: {changeSymbol}{result.Change}
*Yeni: {result.NewStock}*";

        if (result.PlatformStatuses?.Any() == true)
        {
            response += "\n\n🔄 Platformlara senkronize edilecek:";
            foreach (var platform in result.PlatformStatuses)
            {
                response += $"\n○ {platform.PlatformName}";
            }
        }

        return response;
    }

    public string FormatLowStockResponse(List<LowStockProduct> products)
    {
        if (!products.Any())
        {
            return "✅ Düşük stoklu ürün bulunmuyor.";
        }

        var response = $"⚠️ *Düşük Stoklu Ürünler* ({products.Count})\n";

        foreach (var product in products)
        {
            var urgency = product.CurrentStock == 0 ? "🔴" : "🟡";
            response += $"\n{urgency} *{product.ProductCode}*\n";
            response += $"   {product.ProductName}\n";
            response += $"   Stok: {product.CurrentStock}/{product.SafetyStock}\n";
        }

        return response;
    }

    public string GetHelpMessage()
    {
        return @"📱 *EasyStok Komutları*

📦 *Stok Sorgula:*
`stok <ürün-kodu>`
Örnek: stok NIKE-001

📝 *Stok Güncelle:*
`stok <ürün-kodu> <+/- miktar>`
Örnek: stok NIKE-001 +10
Örnek: stok NIKE-001 -5

📊 *Düşük Stoklar:*
`stoklar`

❓ *Yardım:*
`yardim`

💡 Ürün kodunu barkod veya SKU olarak da kullanabilirsiniz.";
    }

    public async Task<bool> SendAlertNotificationAsync(User user, StockAlert alert)
    {
        // Check if user has WhatsApp notifications enabled and has a phone number
        if (!user.WhatsAppAlertNotifications || string.IsNullOrEmpty(user.PhoneNumber))
        {
            _logger.LogDebug("WhatsApp notifications disabled or no phone number for user {UserId}", user.Id);
            return false;
        }

        // Check severity preference
        if (alert.Severity == AlertSeverity.Critical && !user.NotifyCriticalAlerts)
            return false;
        if (alert.Severity == AlertSeverity.Warning && !user.NotifyWarningAlerts)
            return false;
        if (alert.Severity == AlertSeverity.Info && !user.NotifyInfoAlerts)
            return false;

        var message = FormatAlertNotification(alert);
        return await SendMessageAsync(user.PhoneNumber, message);
    }

    public async Task<bool> SendAlertSummaryAsync(User user, List<StockAlert> alerts)
    {
        // Check if user has WhatsApp notifications enabled and has a phone number
        if (!user.WhatsAppAlertNotifications || string.IsNullOrEmpty(user.PhoneNumber))
        {
            _logger.LogDebug("WhatsApp notifications disabled or no phone number for user {UserId}", user.Id);
            return false;
        }

        // Filter alerts based on user preferences
        var filteredAlerts = alerts.Where(a =>
            (a.Severity == AlertSeverity.Critical && user.NotifyCriticalAlerts) ||
            (a.Severity == AlertSeverity.Warning && user.NotifyWarningAlerts) ||
            (a.Severity == AlertSeverity.Info && user.NotifyInfoAlerts)
        ).ToList();

        if (!filteredAlerts.Any())
        {
            return false;
        }

        var message = FormatAlertSummary(filteredAlerts);
        return await SendMessageAsync(user.PhoneNumber, message);
    }

    private string FormatAlertNotification(StockAlert alert)
    {
        var severityEmoji = alert.Severity switch
        {
            AlertSeverity.Critical => "🔴",
            AlertSeverity.Warning => "🟡",
            AlertSeverity.Info => "🔵",
            _ => "⚪"
        };

        var alertTypeText = alert.AlertType switch
        {
            AlertType.OutOfStock => "STOK TÜKENDI",
            AlertType.LowStock => "DÜŞÜK STOK",
            AlertType.StockoutWarning => "TÜKENME UYARISI",
            AlertType.TrendAlert => "TREND UYARISI",
            _ => "UYARI"
        };

        var message = $@"{severityEmoji} *EasyStok Uyarı*

⚠️ *{alertTypeText}*

📦 *{alert.Product?.Name ?? "Bilinmeyen Ürün"}*
Kod: {alert.Product?.MasterSKU ?? "N/A"}

📊 Mevcut Stok: *{alert.CurrentStock}*
🛡️ Güvenlik Stoğu: {alert.SafetyStock}";

        if (alert.DaysUntilStockout.HasValue)
        {
            message += $"\n⏱️ Tahmini Tükenme: ~{alert.DaysUntilStockout} gün";
        }

        if (alert.AvgDailySales.HasValue && alert.AvgDailySales > 0)
        {
            message += $"\n📈 Günlük Satış Ort.: {alert.AvgDailySales:F1}";
        }

        message += "\n\n💡 Stok eklemek için: `stok " + (alert.Product?.MasterSKU ?? "URUN-KODU") + " +MIKTAR`";

        return message;
    }

    private string FormatAlertSummary(List<StockAlert> alerts)
    {
        var criticalCount = alerts.Count(a => a.Severity == AlertSeverity.Critical);
        var warningCount = alerts.Count(a => a.Severity == AlertSeverity.Warning);
        var infoCount = alerts.Count(a => a.Severity == AlertSeverity.Info);

        var message = $@"🔔 *EasyStok Uyarı Özeti*

📊 Toplam: *{alerts.Count}* yeni uyarı";

        if (criticalCount > 0)
            message += $"\n🔴 Kritik: {criticalCount}";
        if (warningCount > 0)
            message += $"\n🟡 Uyarı: {warningCount}";
        if (infoCount > 0)
            message += $"\n🔵 Bilgi: {infoCount}";

        message += "\n\n*Kritik Ürünler:*";

        // List top 5 critical/warning alerts
        var topAlerts = alerts
            .OrderBy(a => a.Severity)
            .ThenBy(a => a.CurrentStock)
            .Take(5)
            .ToList();

        foreach (var alert in topAlerts)
        {
            var emoji = alert.Severity == AlertSeverity.Critical ? "🔴" : "🟡";
            message += $"\n{emoji} {alert.Product?.MasterSKU ?? "N/A"}: {alert.CurrentStock} adet";
        }

        if (alerts.Count > 5)
        {
            message += $"\n... ve {alerts.Count - 5} ürün daha";
        }

        message += "\n\n📱 Detaylar için EasyStok uygulamasını açın.";

        return message;
    }
}
