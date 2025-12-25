using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using StokSync.Core.DTOs;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

/// <summary>
/// WhatsApp Bot Service - Handles interactive conversation flow with buttons and lists
/// </summary>
public interface IWhatsAppBotService
{
    Task ProcessMessageAsync(string phoneNumber, WhatsAppMessage message);
    Task SendMainMenuAsync(string phoneNumber, string? greeting = null);
}

public class WhatsAppBotService : IWhatsAppBotService
{
    private readonly ApplicationDbContext _context;
    private readonly IWhatsAppSessionService _sessionService;
    private readonly IWhatsAppService _whatsAppService;
    private readonly IFuzzyCommandParser _fuzzyParser;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<WhatsAppBotService> _logger;

    private readonly string _whatsAppApiUrl;
    private readonly string _whatsAppToken;
    private readonly string _phoneNumberId;

    // Button IDs for main menu
    private const string BTN_STOCK_QUERY = "btn_stock_query";
    private const string BTN_STOCK_ADD = "btn_stock_add";
    private const string BTN_STOCK_REMOVE = "btn_stock_remove";
    private const string BTN_LOW_STOCKS = "btn_low_stocks";
    private const string BTN_MAIN_MENU = "btn_main_menu";
    private const string BTN_CONFIRM_YES = "btn_confirm_yes";
    private const string BTN_CONFIRM_NO = "btn_confirm_no";

    // Quick amount buttons
    private const string BTN_AMOUNT_1 = "btn_amount_1";
    private const string BTN_AMOUNT_5 = "btn_amount_5";
    private const string BTN_AMOUNT_10 = "btn_amount_10";

    public WhatsAppBotService(
        ApplicationDbContext context,
        IWhatsAppSessionService sessionService,
        IWhatsAppService whatsAppService,
        IFuzzyCommandParser fuzzyParser,
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<WhatsAppBotService> logger)
    {
        _context = context;
        _sessionService = sessionService;
        _whatsAppService = whatsAppService;
        _fuzzyParser = fuzzyParser;
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;

        _whatsAppApiUrl = _configuration["WhatsApp:ApiUrl"] ?? "https://graph.facebook.com/v18.0";
        _whatsAppToken = _configuration["WhatsApp:AccessToken"] ?? "";
        _phoneNumberId = _configuration["WhatsApp:PhoneNumberId"] ?? "";
    }

    public async Task ProcessMessageAsync(string phoneNumber, WhatsAppMessage message)
    {
        try
        {
            // Get or create session
            var session = await _sessionService.GetSessionAsync(phoneNumber) ?? new WhatsAppSession
            {
                PhoneNumber = phoneNumber,
                BotState = "MainMenu"
            };

            // Get user ID if not cached
            if (session.UserId == null)
            {
                session.UserId = await _whatsAppService.GetUserIdByPhoneAsync(phoneNumber);
                if (session.UserId == null)
                {
                    await SendTextMessageAsync(phoneNumber,
                        "Merhaba! Bu numara henuz bir EasyStok hesabina bagli degil.\n\n" +
                        "Kayit olmak icin: easystok.com.tr");
                    return;
                }
            }

            // Handle interactive response (button/list click)
            if (message.Type == "interactive" && message.Interactive != null)
            {
                await HandleInteractiveResponseAsync(phoneNumber, session, message.Interactive);
                return;
            }

            // Handle text message
            if (message.Type == "text" && message.Text != null)
            {
                var text = message.Text.Body.Trim();

                // Check if it's a power user command (fuzzy parser fallback)
                var command = _fuzzyParser.Parse(text);
                if (command.IsValid && command.CommandType != "yardim")
                {
                    await HandlePowerUserCommandAsync(phoneNumber, session, command);
                    return;
                }

                // Handle based on current bot state
                await HandleTextInputAsync(phoneNumber, session, text);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing message from {PhoneNumber}", phoneNumber);
            await SendTextMessageAsync(phoneNumber, "Bir hata olustu. Lutfen tekrar deneyin.");
            await SendMainMenuAsync(phoneNumber);
        }
    }

    public async Task SendMainMenuAsync(string phoneNumber, string? greeting = null)
    {
        var bodyText = greeting ?? "Merhaba! Size nasil yardimci olabilirim?";

        var message = new WhatsAppInteractiveButtonMessage
        {
            To = phoneNumber,
            Interactive = new InteractiveButton
            {
                Header = new InteractiveHeader { Text = "EasyStok" },
                Body = new InteractiveBody { Text = bodyText },
                Footer = new InteractiveFooter { Text = "Secim yapin veya urun kodu yazin" },
                Action = new ButtonAction
                {
                    Buttons = new List<ReplyButton>
                    {
                        new() { Reply = new ButtonReply { Id = BTN_STOCK_QUERY, Title = "Stok Sorgula" } },
                        new() { Reply = new ButtonReply { Id = BTN_STOCK_ADD, Title = "Stok Ekle" } },
                        new() { Reply = new ButtonReply { Id = BTN_LOW_STOCKS, Title = "Dusuk Stoklar" } }
                    }
                }
            }
        };

        await SendInteractiveButtonMessageAsync(message);

        // Update session state
        var session = await _sessionService.GetSessionAsync(phoneNumber) ?? new WhatsAppSession { PhoneNumber = phoneNumber };
        session.BotState = "MainMenu";
        session.SelectedProductCode = null;
        session.PendingAction = null;
        session.PendingAmount = null;
        await _sessionService.SetSessionAsync(phoneNumber, session);
    }

    private async Task HandleInteractiveResponseAsync(string phoneNumber, WhatsAppSession session, WhatsAppInteractiveResponse response)
    {
        var buttonId = response.ButtonReply?.Id ?? response.ListReply?.Id;
        if (string.IsNullOrEmpty(buttonId)) return;

        _logger.LogInformation("Button clicked: {ButtonId} by {PhoneNumber}", buttonId, phoneNumber);

        switch (buttonId)
        {
            case BTN_STOCK_QUERY:
                session.PendingAction = "Query";
                session.BotState = "AwaitingProductCode";
                await _sessionService.SetSessionAsync(phoneNumber, session);
                await SendProductSelectionAsync(phoneNumber, session.UserId!.Value, "Hangi urunun stokunu sorgulamak istiyorsunuz?");
                break;

            case BTN_STOCK_ADD:
                session.PendingAction = "Add";
                session.BotState = "AwaitingProductCode";
                await _sessionService.SetSessionAsync(phoneNumber, session);
                await SendProductSelectionAsync(phoneNumber, session.UserId!.Value, "Hangi urune stok eklemek istiyorsunuz?");
                break;

            case BTN_STOCK_REMOVE:
                session.PendingAction = "Remove";
                session.BotState = "AwaitingProductCode";
                await _sessionService.SetSessionAsync(phoneNumber, session);
                await SendProductSelectionAsync(phoneNumber, session.UserId!.Value, "Hangi urunden stok dusmek istiyorsunuz?");
                break;

            case BTN_LOW_STOCKS:
                await SendLowStocksAsync(phoneNumber, session.UserId!.Value);
                break;

            case BTN_MAIN_MENU:
                await SendMainMenuAsync(phoneNumber);
                break;

            case BTN_CONFIRM_YES:
                await ExecutePendingActionAsync(phoneNumber, session);
                break;

            case BTN_CONFIRM_NO:
                await SendMainMenuAsync(phoneNumber, "Islem iptal edildi.");
                break;

            case BTN_AMOUNT_1:
                session.PendingAmount = 1;
                await SendConfirmationAsync(phoneNumber, session);
                break;

            case BTN_AMOUNT_5:
                session.PendingAmount = 5;
                await SendConfirmationAsync(phoneNumber, session);
                break;

            case BTN_AMOUNT_10:
                session.PendingAmount = 10;
                await SendConfirmationAsync(phoneNumber, session);
                break;

            default:
                // Check if it's a product selection
                if (buttonId.StartsWith("product_"))
                {
                    var productCode = buttonId.Replace("product_", "");
                    session.SelectedProductCode = productCode;
                    await _sessionService.SetSessionAsync(phoneNumber, session);

                    if (session.PendingAction == "Query")
                    {
                        await SendProductDetailsAsync(phoneNumber, session);
                    }
                    else
                    {
                        session.BotState = "AwaitingStockAmount";
                        await _sessionService.SetSessionAsync(phoneNumber, session);
                        await SendAmountSelectionAsync(phoneNumber, session);
                    }
                }
                break;
        }
    }

    private async Task HandleTextInputAsync(string phoneNumber, WhatsAppSession session, string text)
    {
        switch (session.BotState)
        {
            case "AwaitingProductCode":
                // User typed a product code
                var product = await FindProductAsync(session.UserId!.Value, text);
                if (product == null)
                {
                    await SendTextMessageAsync(phoneNumber, $"'{text}' kodlu urun bulunamadi. Lutfen listeden secin veya dogru kodu yazin.");
                    await SendProductSelectionAsync(phoneNumber, session.UserId!.Value, "Urun secin:");
                    return;
                }

                session.SelectedProductCode = product.MasterSKU;
                await _sessionService.SetSessionAsync(phoneNumber, session);

                if (session.PendingAction == "Query")
                {
                    await SendProductDetailsAsync(phoneNumber, session);
                }
                else
                {
                    session.BotState = "AwaitingStockAmount";
                    await _sessionService.SetSessionAsync(phoneNumber, session);
                    await SendAmountSelectionAsync(phoneNumber, session);
                }
                break;

            case "AwaitingStockAmount":
                // User typed an amount
                if (int.TryParse(text, out var amount) && amount > 0)
                {
                    session.PendingAmount = amount;
                    await SendConfirmationAsync(phoneNumber, session);
                }
                else
                {
                    await SendTextMessageAsync(phoneNumber, "Lutfen gecerli bir sayi girin (ornek: 10)");
                }
                break;

            default:
                // Show main menu for any other text
                await SendMainMenuAsync(phoneNumber);
                break;
        }
    }

    private async Task HandlePowerUserCommandAsync(string phoneNumber, WhatsAppSession session, WhatsAppCommand command)
    {
        _logger.LogInformation("Power user command: {CommandType} from {PhoneNumber}", command.CommandType, phoneNumber);

        switch (command.CommandType)
        {
            case "stok":
                if (command.StockChange.HasValue)
                {
                    // Direct stock update
                    var result = await _whatsAppService.UpdateStockAsync(session.UserId!.Value, command.ProductCode!, command.StockChange.Value);
                    var response = _whatsAppService.FormatStockUpdateResponse(result);
                    await SendTextMessageAsync(phoneNumber, response);
                }
                else
                {
                    // Stock query
                    var result = await _whatsAppService.QueryStockAsync(session.UserId!.Value, command.ProductCode!);
                    var response = _whatsAppService.FormatStockResponse(result);
                    await SendTextMessageAsync(phoneNumber, response);
                }
                await SendMainMenuAsync(phoneNumber, "Baska bir islem yapmak ister misiniz?");
                break;

            case "stoklar":
                await SendLowStocksAsync(phoneNumber, session.UserId!.Value);
                break;
        }
    }

    private async Task SendProductSelectionAsync(string phoneNumber, int userId, string prompt)
    {
        // Get recent/popular products (max 10 for list)
        var products = await _context.Products
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.UpdatedAt)
            .Take(10)
            .Select(p => new { p.MasterSKU, p.Name, p.MasterStock })
            .ToListAsync();

        if (!products.Any())
        {
            await SendTextMessageAsync(phoneNumber, "Henuz urun eklenmemis. Web panelinden urun ekleyebilirsiniz.");
            await SendMainMenuAsync(phoneNumber);
            return;
        }

        var message = new WhatsAppInteractiveListMessage
        {
            To = phoneNumber,
            Interactive = new InteractiveList
            {
                Header = new InteractiveHeader { Text = "Urun Sec" },
                Body = new InteractiveBody { Text = prompt },
                Footer = new InteractiveFooter { Text = "Veya urun kodunu yazin" },
                Action = new ListAction
                {
                    Button = "Urunler",
                    Sections = new List<ListSection>
                    {
                        new()
                        {
                            Title = "Son Urunler",
                            Rows = products.Select(p => new ListRow
                            {
                                Id = $"product_{p.MasterSKU}",
                                Title = TruncateString(p.MasterSKU, 24),
                                Description = TruncateString($"{p.Name} - Stok: {p.MasterStock}", 72)
                            }).ToList()
                        }
                    }
                }
            }
        };

        await SendInteractiveListMessageAsync(message);
    }

    private async Task SendProductDetailsAsync(string phoneNumber, WhatsAppSession session)
    {
        var result = await _whatsAppService.QueryStockAsync(session.UserId!.Value, session.SelectedProductCode!);

        if (!result.Success)
        {
            await SendTextMessageAsync(phoneNumber, result.ErrorMessage!);
            await SendMainMenuAsync(phoneNumber);
            return;
        }

        var stockStatus = result.CurrentStock <= result.SafetyStock ? "Dusuk Stok!" : "Normal";
        var bodyText = $"*{result.ProductName}*\n" +
                      $"Kod: {result.ProductCode}\n" +
                      $"Stok: *{result.CurrentStock}* adet\n" +
                      $"Guvenlik: {result.SafetyStock} adet\n" +
                      $"Durum: {stockStatus}";

        if (result.PlatformStatuses?.Any() == true)
        {
            bodyText += "\n\nPlatformlar:";
            foreach (var platform in result.PlatformStatuses)
            {
                var icon = platform.IsSynced ? "+" : "o";
                bodyText += $"\n{icon} {platform.PlatformName}: {platform.StockOnPlatform ?? 0}";
            }
        }

        var message = new WhatsAppInteractiveButtonMessage
        {
            To = phoneNumber,
            Interactive = new InteractiveButton
            {
                Header = new InteractiveHeader { Text = "Stok Bilgisi" },
                Body = new InteractiveBody { Text = bodyText },
                Action = new ButtonAction
                {
                    Buttons = new List<ReplyButton>
                    {
                        new() { Reply = new ButtonReply { Id = BTN_STOCK_ADD, Title = "Stok Ekle" } },
                        new() { Reply = new ButtonReply { Id = BTN_STOCK_REMOVE, Title = "Stok Dus" } },
                        new() { Reply = new ButtonReply { Id = BTN_MAIN_MENU, Title = "Ana Menu" } }
                    }
                }
            }
        };

        await SendInteractiveButtonMessageAsync(message);

        // Keep the selected product in session for quick add/remove
        session.BotState = "AwaitingStockAction";
        await _sessionService.SetSessionAsync(phoneNumber, session);
    }

    private async Task SendAmountSelectionAsync(string phoneNumber, WhatsAppSession session)
    {
        var action = session.PendingAction == "Add" ? "eklemek" : "dusmek";
        var product = await FindProductAsync(session.UserId!.Value, session.SelectedProductCode!);
        var currentStock = product?.MasterStock ?? 0;

        var message = new WhatsAppInteractiveButtonMessage
        {
            To = phoneNumber,
            Interactive = new InteractiveButton
            {
                Header = new InteractiveHeader { Text = session.SelectedProductCode },
                Body = new InteractiveBody { Text = $"Mevcut stok: {currentStock}\nKac adet {action} istiyorsunuz?" },
                Footer = new InteractiveFooter { Text = "Veya miktar yazin" },
                Action = new ButtonAction
                {
                    Buttons = new List<ReplyButton>
                    {
                        new() { Reply = new ButtonReply { Id = BTN_AMOUNT_1, Title = "1 Adet" } },
                        new() { Reply = new ButtonReply { Id = BTN_AMOUNT_5, Title = "5 Adet" } },
                        new() { Reply = new ButtonReply { Id = BTN_AMOUNT_10, Title = "10 Adet" } }
                    }
                }
            }
        };

        await SendInteractiveButtonMessageAsync(message);
    }

    private async Task SendConfirmationAsync(string phoneNumber, WhatsAppSession session)
    {
        var product = await FindProductAsync(session.UserId!.Value, session.SelectedProductCode!);
        if (product == null)
        {
            await SendTextMessageAsync(phoneNumber, "Urun bulunamadi.");
            await SendMainMenuAsync(phoneNumber);
            return;
        }

        var action = session.PendingAction == "Add" ? "+" : "-";
        var actionText = session.PendingAction == "Add" ? "eklenecek" : "dusulecek";
        var newStock = session.PendingAction == "Add"
            ? product.MasterStock + session.PendingAmount!.Value
            : product.MasterStock - session.PendingAmount!.Value;

        var bodyText = $"*{product.Name}*\n" +
                      $"Kod: {product.MasterSKU}\n\n" +
                      $"Mevcut: {product.MasterStock}\n" +
                      $"Degisim: {action}{session.PendingAmount}\n" +
                      $"Yeni: *{newStock}*\n\n" +
                      $"Onayliyor musunuz?";

        var message = new WhatsAppInteractiveButtonMessage
        {
            To = phoneNumber,
            Interactive = new InteractiveButton
            {
                Header = new InteractiveHeader { Text = "Stok Guncelleme" },
                Body = new InteractiveBody { Text = bodyText },
                Action = new ButtonAction
                {
                    Buttons = new List<ReplyButton>
                    {
                        new() { Reply = new ButtonReply { Id = BTN_CONFIRM_YES, Title = "Evet, Onayla" } },
                        new() { Reply = new ButtonReply { Id = BTN_CONFIRM_NO, Title = "Iptal" } }
                    }
                }
            }
        };

        await SendInteractiveButtonMessageAsync(message);

        session.BotState = "AwaitingConfirmation";
        await _sessionService.SetSessionAsync(phoneNumber, session);
    }

    private async Task ExecutePendingActionAsync(string phoneNumber, WhatsAppSession session)
    {
        if (string.IsNullOrEmpty(session.SelectedProductCode) || !session.PendingAmount.HasValue)
        {
            await SendTextMessageAsync(phoneNumber, "Islem bilgileri eksik.");
            await SendMainMenuAsync(phoneNumber);
            return;
        }

        var change = session.PendingAction == "Add"
            ? session.PendingAmount.Value
            : -session.PendingAmount.Value;

        var result = await _whatsAppService.UpdateStockAsync(session.UserId!.Value, session.SelectedProductCode, change);

        if (result.Success)
        {
            var changeSymbol = change > 0 ? "+" : "";
            await SendTextMessageAsync(phoneNumber,
                $"Stok guncellendi!\n\n" +
                $"*{result.ProductName}*\n" +
                $"{result.PreviousStock} -> *{result.NewStock}* ({changeSymbol}{change})");
        }
        else
        {
            await SendTextMessageAsync(phoneNumber, $"Hata: {result.ErrorMessage}");
        }

        await SendMainMenuAsync(phoneNumber, "Baska bir islem yapmak ister misiniz?");
    }

    private async Task SendLowStocksAsync(string phoneNumber, int userId)
    {
        var lowStocks = await _whatsAppService.GetLowStockProductsAsync(userId);

        if (!lowStocks.Any())
        {
            await SendTextMessageAsync(phoneNumber, "Harika! Dusuk stoklu urun yok.");
            await SendMainMenuAsync(phoneNumber);
            return;
        }

        // Create list message with low stock products
        var message = new WhatsAppInteractiveListMessage
        {
            To = phoneNumber,
            Interactive = new InteractiveList
            {
                Header = new InteractiveHeader { Text = "Dusuk Stoklar" },
                Body = new InteractiveBody { Text = $"{lowStocks.Count} urun dusuk stokta. Detay icin secin:" },
                Action = new ListAction
                {
                    Button = "Urunleri Gor",
                    Sections = new List<ListSection>
                    {
                        new()
                        {
                            Title = "Kritik Urunler",
                            Rows = lowStocks.Take(10).Select(p => new ListRow
                            {
                                Id = $"product_{p.ProductCode}",
                                Title = TruncateString(p.ProductCode, 24),
                                Description = TruncateString($"{p.ProductName} - {p.CurrentStock}/{p.SafetyStock}", 72)
                            }).ToList()
                        }
                    }
                }
            }
        };

        await SendInteractiveListMessageAsync(message);

        // Set state so clicking a product shows details
        var session = await _sessionService.GetSessionAsync(phoneNumber) ?? new WhatsAppSession { PhoneNumber = phoneNumber };
        session.PendingAction = "Query";
        session.BotState = "AwaitingProductSelection";
        await _sessionService.SetSessionAsync(phoneNumber, session);
    }

    private async Task<StokSync.Core.Entities.Product?> FindProductAsync(int userId, string code)
    {
        return await _context.Products
            .FirstOrDefaultAsync(p => p.UserId == userId &&
                (p.MasterSKU.ToLower() == code.ToLower() ||
                 p.Barcode == code ||
                 p.Sku == code));
    }

    private async Task SendTextMessageAsync(string phoneNumber, string message)
    {
        await _whatsAppService.SendMessageAsync(phoneNumber, message);
    }

    private async Task SendInteractiveButtonMessageAsync(WhatsAppInteractiveButtonMessage message)
    {
        if (string.IsNullOrEmpty(_whatsAppToken) || string.IsNullOrEmpty(_phoneNumberId))
        {
            _logger.LogWarning("WhatsApp not configured. Token or PhoneNumberId missing.");
            return;
        }

        try
        {
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _whatsAppToken);

            var response = await client.PostAsJsonAsync(
                $"{_whatsAppApiUrl}/{_phoneNumberId}/messages",
                message);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync();
                _logger.LogError("Failed to send WhatsApp button message: {Error}", error);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error sending WhatsApp button message");
        }
    }

    private async Task SendInteractiveListMessageAsync(WhatsAppInteractiveListMessage message)
    {
        if (string.IsNullOrEmpty(_whatsAppToken) || string.IsNullOrEmpty(_phoneNumberId))
        {
            _logger.LogWarning("WhatsApp not configured. Token or PhoneNumberId missing.");
            return;
        }

        try
        {
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _whatsAppToken);

            var response = await client.PostAsJsonAsync(
                $"{_whatsAppApiUrl}/{_phoneNumberId}/messages",
                message);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync();
                _logger.LogError("Failed to send WhatsApp list message: {Error}", error);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error sending WhatsApp list message");
        }
    }

    private static string TruncateString(string str, int maxLength)
    {
        if (string.IsNullOrEmpty(str)) return str;
        return str.Length <= maxLength ? str : str[..(maxLength - 3)] + "...";
    }
}
