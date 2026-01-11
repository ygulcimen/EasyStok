using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using StokSync.Core.DTOs;
using StokSync.Core.Entities;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

public class TelegramBotService : ITelegramBotService
{
    private readonly ApplicationDbContext _context;
    private readonly ITelegramCommandParser _commandParser;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<TelegramBotService> _logger;

    private readonly string _botToken;
    private readonly string _apiUrl;

    public TelegramBotService(
        ApplicationDbContext context,
        ITelegramCommandParser commandParser,
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<TelegramBotService> logger)
    {
        _context = context;
        _commandParser = commandParser;
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;

        _botToken = _configuration["Telegram:BotToken"] ?? "";
        _apiUrl = $"https://api.telegram.org/bot{_botToken}";
    }

    public async Task ProcessUpdateAsync(TelegramUpdate update)
    {
        try
        {
            if (update.Message != null)
            {
                await HandleMessageAsync(update.Message);
            }
            else if (update.CallbackQuery != null)
            {
                await HandleCallbackQueryAsync(update.CallbackQuery);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing Telegram update {UpdateId}", update.UpdateId);
        }
    }

    private async Task HandleMessageAsync(TelegramMessage message)
    {
        if (message.Chat == null || string.IsNullOrEmpty(message.Text))
            return;

        var chatId = message.Chat.Id;
        var text = message.Text.Trim();
        var telegramUserId = message.From?.Id ?? 0;

        _logger.LogInformation("Received message from chat {ChatId}: {Text}", chatId, text);

        // Find user by Telegram ID
        var user = await _context.Users.FirstOrDefaultAsync(u => u.TelegramChatId == chatId);

        // Handle /start command - link account
        if (text.StartsWith("/start"))
        {
            await HandleStartCommandAsync(chatId, telegramUserId, text);
            return;
        }

        // Check if user is linked
        if (user == null)
        {
            await SendMessageAsync(chatId,
                "Merhaba! Henuz hesabiniz bagli degil.\n\n" +
                "EasyStok hesabinizi baglamak icin:\n" +
                "1. easystok.com.tr adresinden giris yapin\n" +
                "2. Ayarlar > Telegram Bot sekmesine gidin\n" +
                "3. Baglanti kodunu buraya gonderin\n\n" +
                "Ornek: `/start ABC123`");
            return;
        }

        // Check if we're waiting for user input (conversation state)
        var conversationState = await GetConversationStateAsync(chatId);
        if (conversationState != null && conversationState.State != "none")
        {
            await HandleConversationInputAsync(chatId, user.Id, text, conversationState);
            return;
        }

        // Parse and execute command
        var command = _commandParser.Parse(text);

        if (!command.IsValid)
        {
            // If not a command, treat as product search
            if (!text.StartsWith("/"))
            {
                await HandleProductSearchAsync(chatId, user.Id, text);
                return;
            }
            await SendMainMenuAsync(chatId, user.Id, "Komut anlasilamadi. Asagidaki seceneklerden birini kullanabilirsiniz:");
            return;
        }

        switch (command.CommandType)
        {
            case "start":
                await SendMainMenuAsync(chatId, user.Id, $"Hos geldiniz, {user.FirstName}!");
                break;

            case "stok":
                await HandleStockQueryAsync(chatId, user.Id, command.ProductCode!);
                break;

            case "ekle":
                await HandleStockUpdateAsync(chatId, user.Id, command.ProductCode!, command.Amount!.Value);
                break;

            case "dus":
                await HandleStockUpdateAsync(chatId, user.Id, command.ProductCode!, -command.Amount!.Value);
                break;

            case "dusukstok":
                await HandleLowStockQueryAsync(chatId, user.Id);
                break;

            case "yardim":
                await SendHelpMessageAsync(chatId);
                break;

            default:
                await SendMainMenuAsync(chatId, user.Id);
                break;
        }
    }

    private async Task HandleCallbackQueryAsync(TelegramCallbackQuery callback)
    {
        if (callback.Message?.Chat == null || string.IsNullOrEmpty(callback.Data))
            return;

        var chatId = callback.Message.Chat.Id;
        var data = callback.Data;

        _logger.LogInformation("Received callback from chat {ChatId}: {Data}", chatId, data);

        // Answer callback to remove loading state
        await AnswerCallbackQueryAsync(callback.Id);

        // Find user
        var user = await _context.Users.FirstOrDefaultAsync(u => u.TelegramChatId == chatId);
        if (user == null)
        {
            await SendMessageAsync(chatId, "Oturum bulunamadi. Lutfen /start ile yeniden baslayin.");
            return;
        }

        // Handle callback data
        if (data == "menu")
        {
            await ClearConversationStateAsync(chatId);
            await SendMainMenuAsync(chatId, user.Id);
        }
        else if (data == "dusukstok")
        {
            await HandleLowStockQueryAsync(chatId, user.Id);
        }
        else if (data == "yardim")
        {
            await SendHelpMessageAsync(chatId);
        }
        else if (data == "search")
        {
            await StartSearchModeAsync(chatId, user.Id);
        }
        else if (data == "recent")
        {
            await ShowRecentProductsAsync(chatId, user.Id);
        }
        // Edit flow: edit_{SKU} -> Show Ekle/Düş options
        else if (data.StartsWith("edit_"))
        {
            var sku = data.Substring(5);
            await SendEditOptionsAsync(chatId, user.Id, sku);
        }
        // Amount selected: confirm_{add/sub}_{SKU}_{amount} -> Show confirmation
        else if (data.StartsWith("confirm_"))
        {
            await SendConfirmationAsync(chatId, user.Id, data);
        }
        // Confirmed: execute_{add/sub}_{SKU}_{amount} -> Actually update stock
        else if (data.StartsWith("execute_"))
        {
            await ExecuteStockUpdateAsync(chatId, user.Id, data);
        }
        // Cancel operation
        else if (data.StartsWith("cancel_"))
        {
            var sku = data.Substring(7);
            await HandleStockQueryAsync(chatId, user.Id, sku);
        }
        // Custom amount: custom_{add/sub}_{SKU}
        else if (data.StartsWith("custom_"))
        {
            await StartCustomAmountModeAsync(chatId, user.Id, data);
        }
        // Select product from search results: select_{productId}
        else if (data.StartsWith("select_"))
        {
            var productIdStr = data.Substring(7);
            if (int.TryParse(productIdStr, out var productId))
            {
                await HandleProductSelectionAsync(chatId, user.Id, productId);
            }
        }
        // Operation selection: add_{SKU} or sub_{SKU} -> Show amount options
        else if (data.StartsWith("add_"))
        {
            var sku = data.Substring(4);
            await SendAmountOptionsAsync(chatId, sku, "add");
        }
        else if (data.StartsWith("sub_"))
        {
            var sku = data.Substring(4);
            await SendAmountOptionsAsync(chatId, sku, "sub");
        }
    }

    #region Conversation State Management

    private async Task<TelegramConversationState?> GetConversationStateAsync(long chatId)
    {
        return await _context.TelegramConversationStates
            .FirstOrDefaultAsync(s => s.ChatId == chatId);
    }

    private async Task SetConversationStateAsync(long chatId, int userId, string state, string? contextData = null)
    {
        var existing = await _context.TelegramConversationStates
            .FirstOrDefaultAsync(s => s.ChatId == chatId);

        if (existing != null)
        {
            existing.State = state;
            existing.ContextData = contextData;
            existing.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            _context.TelegramConversationStates.Add(new TelegramConversationState
            {
                ChatId = chatId,
                UserId = userId,
                State = state,
                ContextData = contextData,
                UpdatedAt = DateTime.UtcNow
            });
        }
        await _context.SaveChangesAsync();
    }

    private async Task ClearConversationStateAsync(long chatId)
    {
        var existing = await _context.TelegramConversationStates
            .FirstOrDefaultAsync(s => s.ChatId == chatId);

        if (existing != null)
        {
            existing.State = "none";
            existing.ContextData = null;
            existing.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }
    }

    private async Task HandleConversationInputAsync(long chatId, int userId, string text, TelegramConversationState state)
    {
        switch (state.State)
        {
            case "awaiting_search":
                await ClearConversationStateAsync(chatId);
                await HandleProductSearchAsync(chatId, userId, text);
                break;

            case "awaiting_custom_amount":
                await HandleCustomAmountInputAsync(chatId, userId, text, state.ContextData);
                break;

            default:
                await ClearConversationStateAsync(chatId);
                await SendMainMenuAsync(chatId, userId);
                break;
        }
    }

    #endregion

    #region Product Search Feature

    private async Task StartSearchModeAsync(long chatId, int userId)
    {
        await SetConversationStateAsync(chatId, userId, "awaiting_search");

        var message = "🔍 *Ürün Ara*\n\n" +
                     "Aramak istediğiniz ürün adını yazın:\n\n" +
                     "_Örnek: bisiklet, nike, tişört_";

        var keyboard = new InlineKeyboardMarkup
        {
            InlineKeyboard = new List<List<InlineKeyboardButton>>
            {
                new()
                {
                    new InlineKeyboardButton { Text = "❌ İptal", CallbackData = "menu" }
                }
            }
        };

        await SendMessageAsync(chatId, message, keyboard);
    }

    private async Task HandleProductSearchAsync(long chatId, int userId, string searchText)
    {
        var products = await _context.Products
            .Where(p => p.UserId == userId &&
                (EF.Functions.ILike(p.Name, $"%{searchText}%") ||
                 EF.Functions.ILike(p.MasterSKU, $"%{searchText}%") ||
                 EF.Functions.ILike(p.Barcode ?? "", $"%{searchText}%")))
            .OrderBy(p => p.Name)
            .Take(10)
            .Select(p => new { p.Id, p.Name, p.MasterSKU, p.MasterStock })
            .ToListAsync();

        if (!products.Any())
        {
            var message = $"❌ *Sonuç bulunamadı*\n\n" +
                         $"\"{searchText}\" için ürün bulunamadı.\n\n" +
                         "_Farklı bir arama terimi deneyin._";

            var keyboard = new InlineKeyboardMarkup
            {
                InlineKeyboard = new List<List<InlineKeyboardButton>>
                {
                    new()
                    {
                        new InlineKeyboardButton { Text = "🔍 Tekrar Ara", CallbackData = "search" }
                    },
                    new()
                    {
                        new InlineKeyboardButton { Text = "🏠 Ana Menü", CallbackData = "menu" }
                    }
                }
            };

            await SendMessageAsync(chatId, message, keyboard);
            return;
        }

        var resultMessage = $"🔍 *\"{searchText}\" için {products.Count} sonuç:*\n\n";

        var buttons = new List<List<InlineKeyboardButton>>();

        foreach (var product in products)
        {
            // Truncate name if too long for button (max ~30 chars)
            var displayName = product.Name.Length > 25 ? product.Name.Substring(0, 22) + "..." : product.Name;
            buttons.Add(new List<InlineKeyboardButton>
            {
                new InlineKeyboardButton
                {
                    Text = $"{displayName} - {product.MasterStock} adet",
                    CallbackData = $"select_{product.Id}"
                }
            });
        }

        buttons.Add(new List<InlineKeyboardButton>
        {
            new InlineKeyboardButton { Text = "🔍 Yeni Arama", CallbackData = "search" }
        });
        buttons.Add(new List<InlineKeyboardButton>
        {
            new InlineKeyboardButton { Text = "🏠 Ana Menü", CallbackData = "menu" }
        });

        var keyboard2 = new InlineKeyboardMarkup { InlineKeyboard = buttons };
        await SendMessageAsync(chatId, resultMessage, keyboard2);
    }

    private async Task HandleProductSelectionAsync(long chatId, int userId, int productId)
    {
        var product = await _context.Products
            .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

        if (product == null)
        {
            await SendMessageAsync(chatId, "❌ Ürün bulunamadı.");
            return;
        }

        // Track this product as recently accessed
        await TrackRecentProductAsync(userId, productId);

        // Show product details with edit button
        await HandleStockQueryAsync(chatId, userId, product.MasterSKU);
    }

    #endregion

    #region Custom Amount Feature

    private async Task StartCustomAmountModeAsync(long chatId, int userId, string data)
    {
        // Parse: custom_{add/sub}_{SKU}
        var parts = data.Split('_');
        if (parts.Length < 3)
        {
            await SendMessageAsync(chatId, "Geçersiz işlem.");
            return;
        }

        var operation = parts[1]; // add or sub
        var sku = parts[2];

        var contextData = JsonSerializer.Serialize(new { operation, sku });
        await SetConversationStateAsync(chatId, userId, "awaiting_custom_amount", contextData);

        var operationText = operation == "add" ? "eklemek" : "düşmek";
        var operationEmoji = operation == "add" ? "➕" : "➖";

        var message = $"{operationEmoji} *Özel Miktar*\n\n" +
                     $"Lütfen {operationText} istediğiniz miktarı yazın:\n\n" +
                     "_Sadece sayı girin (örn: 3, 15, 250)_";

        var keyboard = new InlineKeyboardMarkup
        {
            InlineKeyboard = new List<List<InlineKeyboardButton>>
            {
                new()
                {
                    new InlineKeyboardButton { Text = "⬅️ Geri", CallbackData = $"edit_{sku}" }
                }
            }
        };

        await SendMessageAsync(chatId, message, keyboard);
    }

    private async Task HandleCustomAmountInputAsync(long chatId, int userId, string text, string? contextDataJson)
    {
        if (string.IsNullOrEmpty(contextDataJson))
        {
            await ClearConversationStateAsync(chatId);
            await SendMainMenuAsync(chatId, userId, "Oturum süresi doldu. Lütfen tekrar deneyin.");
            return;
        }

        try
        {
            var contextData = JsonSerializer.Deserialize<JsonElement>(contextDataJson);
            var operation = contextData.GetProperty("operation").GetString();
            var sku = contextData.GetProperty("sku").GetString();

            if (string.IsNullOrEmpty(operation) || string.IsNullOrEmpty(sku))
            {
                throw new Exception("Invalid context");
            }

            // Parse amount
            if (!int.TryParse(text.Trim(), out var amount) || amount <= 0)
            {
                await SendMessageAsync(chatId,
                    "❌ *Geçersiz miktar!*\n\n" +
                    "Lütfen pozitif bir sayı girin (örn: 3, 15, 250)");
                return;
            }

            // Clear state and proceed with confirmation
            await ClearConversationStateAsync(chatId);

            // Show confirmation
            var confirmData = $"confirm_{operation}_{sku}_{amount}";
            await SendConfirmationAsync(chatId, userId, confirmData);
        }
        catch
        {
            await ClearConversationStateAsync(chatId);
            await SendMainMenuAsync(chatId, userId, "Bir hata oluştu. Lütfen tekrar deneyin.");
        }
    }

    #endregion

    #region Recent Products Feature

    private async Task TrackRecentProductAsync(int userId, int productId)
    {
        var existing = await _context.UserRecentProducts
            .FirstOrDefaultAsync(r => r.UserId == userId && r.ProductId == productId);

        if (existing != null)
        {
            existing.AccessedAt = DateTime.UtcNow;
        }
        else
        {
            _context.UserRecentProducts.Add(new UserRecentProduct
            {
                UserId = userId,
                ProductId = productId,
                AccessedAt = DateTime.UtcNow
            });

            // Keep only last 10 products per user
            var oldRecords = await _context.UserRecentProducts
                .Where(r => r.UserId == userId)
                .OrderByDescending(r => r.AccessedAt)
                .Skip(10)
                .ToListAsync();

            if (oldRecords.Any())
            {
                _context.UserRecentProducts.RemoveRange(oldRecords);
            }
        }

        await _context.SaveChangesAsync();
    }

    private async Task ShowRecentProductsAsync(long chatId, int userId)
    {
        var recentProducts = await _context.UserRecentProducts
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.AccessedAt)
            .Take(10)
            .Include(r => r.Product)
            .Select(r => new { r.Product.Id, r.Product.Name, r.Product.MasterSKU, r.Product.MasterStock })
            .ToListAsync();

        if (!recentProducts.Any())
        {
            var message = "🕐 *Son Kullanılanlar*\n\n" +
                         "Henüz ürün görüntülemediniz.\n\n" +
                         "_Ürün aramak için aşağıdaki butonu kullanın._";

            var keyboard = new InlineKeyboardMarkup
            {
                InlineKeyboard = new List<List<InlineKeyboardButton>>
                {
                    new()
                    {
                        new InlineKeyboardButton { Text = "🔍 Ürün Ara", CallbackData = "search" }
                    },
                    new()
                    {
                        new InlineKeyboardButton { Text = "🏠 Ana Menü", CallbackData = "menu" }
                    }
                }
            };

            await SendMessageAsync(chatId, message, keyboard);
            return;
        }

        var resultMessage = $"🕐 *Son kullandığınız ürünler:*\n\n";

        var buttons = new List<List<InlineKeyboardButton>>();

        foreach (var product in recentProducts)
        {
            var displayName = product.Name.Length > 25 ? product.Name.Substring(0, 22) + "..." : product.Name;
            buttons.Add(new List<InlineKeyboardButton>
            {
                new InlineKeyboardButton
                {
                    Text = $"{displayName} - {product.MasterStock} adet",
                    CallbackData = $"select_{product.Id}"
                }
            });
        }

        buttons.Add(new List<InlineKeyboardButton>
        {
            new InlineKeyboardButton { Text = "🏠 Ana Menü", CallbackData = "menu" }
        });

        var keyboard2 = new InlineKeyboardMarkup { InlineKeyboard = buttons };
        await SendMessageAsync(chatId, resultMessage, keyboard2);
    }

    #endregion

    private async Task HandleStartCommandAsync(long chatId, long telegramUserId, string text)
    {
        // Check if already linked
        var existingUser = await _context.Users.FirstOrDefaultAsync(u => u.TelegramChatId == chatId);
        if (existingUser != null)
        {
            await SendMainMenuAsync(chatId, existingUser.Id, $"Tekrar hos geldiniz, {existingUser.FirstName}!");
            return;
        }

        // Check for linking code (e.g., /start ABC123)
        var parts = text.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length > 1)
        {
            var linkCode = parts[1].Trim().ToUpperInvariant();

            // Find user by link code (stored temporarily in a field or cache)
            var userToLink = await _context.Users.FirstOrDefaultAsync(u =>
                u.TelegramLinkCode == linkCode &&
                u.TelegramLinkCodeExpiry > DateTime.UtcNow);

            if (userToLink != null)
            {
                userToLink.TelegramChatId = chatId;
                userToLink.TelegramLinkCode = null;
                userToLink.TelegramLinkCodeExpiry = null;
                await _context.SaveChangesAsync();

                await SendMainMenuAsync(chatId, userToLink.Id,
                    $"Harika! Hesabiniz basariyla baglandi, {userToLink.FirstName}!\n\n" +
                    "Artik Telegram uzerinden stok islemlerinizi yonetebilirsiniz.");
                return;
            }
        }

        await SendMessageAsync(chatId,
            "Merhaba! EasyStok Telegram Bot'a hos geldiniz!\n\n" +
            "Hesabinizi baglamak icin:\n" +
            "1. easystok.com.tr adresinden giris yapin\n" +
            "2. Ayarlar > Telegram Bot sekmesine gidin\n" +
            "3. Orada gorunen kodu buraya gonderin\n\n" +
            "Ornek: `/start ABC123`");
    }

    private async Task HandleStockQueryAsync(long chatId, int userId, string productCode)
    {
        var product = await _context.Products
            .FirstOrDefaultAsync(p => p.UserId == userId &&
                (p.MasterSKU.ToLower() == productCode.ToLower() ||
                 p.Barcode == productCode ||
                 p.Sku == productCode));

        if (product == null)
        {
            await SendMessageAsync(chatId, $"Urun bulunamadi: `{productCode}`");
            return;
        }

        // Track as recently accessed
        await TrackRecentProductAsync(userId, product.Id);

        var stockStatus = product.MasterStock <= product.SafetyStock ? "Dusuk Stok" : "Normal";
        var statusEmoji = product.MasterStock <= product.SafetyStock ? "⚠️" : "✅";

        var message = $"*{product.Name}*\n\n" +
                     $"Kod: `{product.MasterSKU}`\n" +
                     $"Stok: *{product.MasterStock}* adet\n" +
                     $"Guvenlik Stogu: {product.SafetyStock} adet\n" +
                     $"Durum: {statusEmoji} {stockStatus}";

        var keyboard = new InlineKeyboardMarkup
        {
            InlineKeyboard = new List<List<InlineKeyboardButton>>
            {
                new()
                {
                    new InlineKeyboardButton { Text = "✏️ Düzenle", CallbackData = $"edit_{product.MasterSKU}" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "🏠 Ana Menü", CallbackData = "menu" }
                }
            }
        };

        await SendMessageAsync(chatId, message, keyboard);
    }

    private async Task HandleStockUpdateAsync(long chatId, int userId, string productCode, int change)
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
            await SendMessageAsync(chatId, $"Urun bulunamadi: `{productCode}`");
            return;
        }

        var previousStock = product.MasterStock;
        var newStock = previousStock + change;

        if (newStock < 0)
        {
            await SendMessageAsync(chatId,
                $"Hata: Stok negatif olamaz.\n" +
                $"Mevcut: {previousStock}, Talep edilen degisim: {change}");
            return;
        }

        product.MasterStock = newStock;
        product.UpdatedAt = DateTime.UtcNow;

        // Check if any platform stocks exceed the new MasterStock
        var platformsExceeding = product.ProductMappings
            .Where(pm => pm.AllocatedStock > newStock)
            .ToList();

        // Record movement
        var movement = new StockMovement
        {
            ProductId = product.Id,
            UserId = userId,
            PreviousStock = previousStock,
            NewStock = newStock,
            Change = change,
            Source = "telegram",
            Note = "Telegram bot ile guncellendi",
            CreatedAt = DateTime.UtcNow
        };

        _context.StockMovements.Add(movement);
        await _context.SaveChangesAsync();

        var changeSymbol = change > 0 ? "+" : "";
        var emoji = change > 0 ? "📦" : "📤";

        // Build message with platform stock info if available
        var messageBuilder = new System.Text.StringBuilder();
        messageBuilder.AppendLine($"{emoji} *Stok Guncellendi!*");
        messageBuilder.AppendLine();
        messageBuilder.AppendLine($"*{product.Name}*");
        messageBuilder.AppendLine($"Kod: `{product.MasterSKU}`");
        messageBuilder.AppendLine();
        messageBuilder.AppendLine($"Onceki: {previousStock}");
        messageBuilder.AppendLine($"Degisim: {changeSymbol}{change}");
        messageBuilder.AppendLine($"*Yeni: {newStock}*");

        // Show platform stocks if any
        if (product.ProductMappings.Any())
        {
            messageBuilder.AppendLine();
            messageBuilder.AppendLine("📊 *Platform Stoklari:*");
            foreach (var mapping in product.ProductMappings)
            {
                var platformEmoji = mapping.PlatformConnection.PlatformType.ToString() == "Trendyol" ? "🟠" : "🟣";
                var warningEmoji = mapping.AllocatedStock > newStock ? "⚠️" : "";
                messageBuilder.AppendLine($"{platformEmoji} {mapping.PlatformConnection.PlatformType}: {mapping.AllocatedStock} {warningEmoji}");
            }
        }

        // Warn if platform stocks exceed new master stock
        if (platformsExceeding.Any())
        {
            messageBuilder.AppendLine();
            messageBuilder.AppendLine("⚠️ *Dikkat:* Bazi platform stoklari ana stoktan yuksek!");
            messageBuilder.AppendLine("Web panelinden platform stoklarini guncelleyin.");
        }

        var keyboard = new InlineKeyboardMarkup
        {
            InlineKeyboard = new List<List<InlineKeyboardButton>>
            {
                new()
                {
                    new InlineKeyboardButton { Text = "✏️ Tekrar Düzenle", CallbackData = $"edit_{product.MasterSKU}" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "🏠 Ana Menü", CallbackData = "menu" }
                }
            }
        };

        await SendMessageAsync(chatId, messageBuilder.ToString(), keyboard);
    }

    private async Task SendEditOptionsAsync(long chatId, int userId, string sku)
    {
        var product = await _context.Products
            .FirstOrDefaultAsync(p => p.UserId == userId &&
                (p.MasterSKU.ToLower() == sku.ToLower() ||
                 p.Barcode == sku ||
                 p.Sku == sku));

        if (product == null)
        {
            await SendMessageAsync(chatId, $"Ürün bulunamadı: `{sku}`");
            return;
        }

        var message = $"*{product.Name}*\n" +
                     $"Mevcut Stok: *{product.MasterStock}* adet\n\n" +
                     "Ne yapmak istiyorsunuz?";

        var keyboard = new InlineKeyboardMarkup
        {
            InlineKeyboard = new List<List<InlineKeyboardButton>>
            {
                new()
                {
                    new InlineKeyboardButton { Text = "➕ Stok Ekle", CallbackData = $"add_{product.MasterSKU}" },
                    new InlineKeyboardButton { Text = "➖ Stok Düş", CallbackData = $"sub_{product.MasterSKU}" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "❌ İptal", CallbackData = $"cancel_{product.MasterSKU}" }
                }
            }
        };

        await SendMessageAsync(chatId, message, keyboard);
    }

    private async Task SendAmountOptionsAsync(long chatId, string sku, string operation)
    {
        var operationText = operation == "add" ? "eklemek" : "düşmek";
        var operationEmoji = operation == "add" ? "➕" : "➖";

        var message = $"{operationEmoji} Ne kadar stok {operationText} istiyorsunuz?";

        var keyboard = new InlineKeyboardMarkup
        {
            InlineKeyboard = new List<List<InlineKeyboardButton>>
            {
                new()
                {
                    new InlineKeyboardButton { Text = "5", CallbackData = $"confirm_{operation}_{sku}_5" },
                    new InlineKeyboardButton { Text = "10", CallbackData = $"confirm_{operation}_{sku}_10" },
                    new InlineKeyboardButton { Text = "20", CallbackData = $"confirm_{operation}_{sku}_20" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "50", CallbackData = $"confirm_{operation}_{sku}_50" },
                    new InlineKeyboardButton { Text = "100", CallbackData = $"confirm_{operation}_{sku}_100" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "✏️ Farklı Miktar", CallbackData = $"custom_{operation}_{sku}" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "⬅️ Geri", CallbackData = $"edit_{sku}" }
                }
            }
        };

        await SendMessageAsync(chatId, message, keyboard);
    }

    private async Task SendConfirmationAsync(long chatId, int userId, string data)
    {
        // Parse: confirm_{add/sub}_{SKU}_{amount}
        var parts = data.Split('_');
        if (parts.Length < 4)
        {
            await SendMessageAsync(chatId, "Geçersiz işlem.");
            return;
        }

        var operation = parts[1]; // add or sub
        var sku = parts[2];
        if (!int.TryParse(parts[3], out var amount))
        {
            await SendMessageAsync(chatId, "Geçersiz miktar.");
            return;
        }

        var product = await _context.Products
            .FirstOrDefaultAsync(p => p.UserId == userId &&
                (p.MasterSKU.ToLower() == sku.ToLower() ||
                 p.Barcode == sku ||
                 p.Sku == sku));

        if (product == null)
        {
            await SendMessageAsync(chatId, $"Ürün bulunamadı: `{sku}`");
            return;
        }

        var change = operation == "add" ? amount : -amount;
        var newStock = product.MasterStock + change;
        var operationText = operation == "add" ? "eklenecek" : "düşülecek";
        var operationEmoji = operation == "add" ? "➕" : "➖";

        if (newStock < 0)
        {
            await SendMessageAsync(chatId,
                $"⚠️ *Hata!*\n\n" +
                $"Mevcut stok: *{product.MasterStock}*\n" +
                $"Düşülecek: *{amount}*\n\n" +
                $"Stok negatif olamaz!");
            return;
        }

        var message = $"⚠️ *Onay Gerekli*\n\n" +
                     $"*{product.Name}*\n" +
                     $"Kod: `{product.MasterSKU}`\n\n" +
                     $"Mevcut Stok: *{product.MasterStock}*\n" +
                     $"{operationEmoji} {operationText.ToUpperInvariant()}: *{amount}*\n" +
                     $"Yeni Stok: *{newStock}*\n\n" +
                     "Bu işlemi onaylıyor musunuz?";

        var keyboard = new InlineKeyboardMarkup
        {
            InlineKeyboard = new List<List<InlineKeyboardButton>>
            {
                new()
                {
                    new InlineKeyboardButton { Text = "✅ Onayla", CallbackData = $"execute_{operation}_{sku}_{amount}" },
                    new InlineKeyboardButton { Text = "❌ İptal", CallbackData = $"cancel_{sku}" }
                }
            }
        };

        await SendMessageAsync(chatId, message, keyboard);
    }

    private async Task ExecuteStockUpdateAsync(long chatId, int userId, string data)
    {
        // Parse: execute_{add/sub}_{SKU}_{amount}
        var parts = data.Split('_');
        if (parts.Length < 4)
        {
            await SendMessageAsync(chatId, "Geçersiz işlem.");
            return;
        }

        var operation = parts[1]; // add or sub
        var sku = parts[2];
        if (!int.TryParse(parts[3], out var amount))
        {
            await SendMessageAsync(chatId, "Geçersiz miktar.");
            return;
        }

        var change = operation == "add" ? amount : -amount;
        await HandleStockUpdateAsync(chatId, userId, sku, change);
    }

    private async Task HandleLowStockQueryAsync(long chatId, int userId)
    {
        var lowStockProducts = await _context.Products
            .Where(p => p.UserId == userId && p.MasterStock <= p.SafetyStock)
            .OrderBy(p => p.MasterStock)
            .Take(10)
            .Select(p => new { p.Id, p.MasterSKU, p.Name, p.MasterStock, p.SafetyStock })
            .ToListAsync();

        if (!lowStockProducts.Any())
        {
            await SendMessageAsync(chatId, "✅ *Harika!* Dusuk stoklu urun yok.");
            return;
        }

        var message = $"⚠️ *Dusuk Stoklar ({lowStockProducts.Count} urun)*\n\n";

        var buttons = new List<List<InlineKeyboardButton>>();

        foreach (var product in lowStockProducts)
        {
            var emoji = product.MasterStock == 0 ? "🔴" : "🟡";
            message += $"{emoji} `{product.MasterSKU}`: *{product.MasterStock}*/{product.SafetyStock}\n";

            // Add button for each product
            var displayName = product.Name.Length > 20 ? product.Name.Substring(0, 17) + "..." : product.Name;
            buttons.Add(new List<InlineKeyboardButton>
            {
                new InlineKeyboardButton
                {
                    Text = $"{emoji} {displayName}",
                    CallbackData = $"select_{product.Id}"
                }
            });
        }

        buttons.Add(new List<InlineKeyboardButton>
        {
            new InlineKeyboardButton { Text = "🏠 Ana Menü", CallbackData = "menu" }
        });

        var keyboard = new InlineKeyboardMarkup { InlineKeyboard = buttons };
        await SendMessageAsync(chatId, message, keyboard);
    }

    private async Task SendHelpMessageAsync(long chatId)
    {
        var message = "*EasyStok Bot Komutları*\n\n" +
                     "🔍 *Ürün Arama*\n" +
                     "Menüden 'Ürün Ara' butonuna tıklayın veya direkt ürün adını yazın\n\n" +
                     "📦 *Stok Sorgulama*\n" +
                     "`/stok URUN-KODU`\n" +
                     "Örnek: `/stok NIKE-001`\n\n" +
                     "➕ *Stok Ekleme*\n" +
                     "`/ekle URUN-KODU MIKTAR`\n" +
                     "Örnek: `/ekle NIKE-001 10`\n\n" +
                     "➖ *Stok Düşme*\n" +
                     "`/dus URUN-KODU MIKTAR`\n" +
                     "Örnek: `/dus NIKE-001 5`\n\n" +
                     "🕐 *Son Kullanılanlar*\n" +
                     "En son görüntülediğiniz 10 ürüne hızlı erişim\n\n" +
                     "⚠️ *Düşük Stoklar*\n" +
                     "`/dusukstok`\n\n" +
                     "❓ *Yardım*\n" +
                     "`/yardim`\n\n" +
                     "_💡 İpucu: Ürün adını direkt yazarak da arama yapabilirsiniz!_";

        var keyboard = new InlineKeyboardMarkup
        {
            InlineKeyboard = new List<List<InlineKeyboardButton>>
            {
                new()
                {
                    new InlineKeyboardButton { Text = "🔍 Ürün Ara", CallbackData = "search" },
                    new InlineKeyboardButton { Text = "🕐 Son Kullanılanlar", CallbackData = "recent" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "⚠️ Düşük Stoklar", CallbackData = "dusukstok" },
                    new InlineKeyboardButton { Text = "🏠 Ana Menü", CallbackData = "menu" }
                }
            }
        };

        await SendMessageAsync(chatId, message, keyboard);
    }

    public async Task SendMainMenuAsync(long chatId, string? greeting = null)
    {
        await SendMainMenuAsync(chatId, 0, greeting);
    }

    public async Task SendMainMenuAsync(long chatId, int userId, string? greeting = null)
    {
        // Get critical stock count for the greeting
        var criticalCount = 0;
        if (userId > 0)
        {
            criticalCount = await _context.Products
                .CountAsync(p => p.UserId == userId && p.MasterStock <= p.SafetyStock);
        }

        var user = userId > 0 ? await _context.Users.FindAsync(userId) : null;
        var userName = user?.FirstName ?? "";

        string message;
        if (!string.IsNullOrEmpty(greeting))
        {
            message = greeting;
        }
        else if (!string.IsNullOrEmpty(userName))
        {
            message = $"👋 Merhaba {userName}!";
            if (criticalCount > 0)
            {
                message += $"\n📊 {criticalCount} ürün kritik seviyede";
            }
        }
        else
        {
            message = "Merhaba! Size nasıl yardımcı olabilirim?";
        }

        var keyboard = new InlineKeyboardMarkup
        {
            InlineKeyboard = new List<List<InlineKeyboardButton>>
            {
                new()
                {
                    new InlineKeyboardButton { Text = "🔍 Ürün Ara", CallbackData = "search" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "🕐 Son Kullanılanlar", CallbackData = "recent" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "⚠️ Düşük Stoklar", CallbackData = "dusukstok" }
                },
                new()
                {
                    new InlineKeyboardButton { Text = "❓ Yardım", CallbackData = "yardim" }
                }
            }
        };

        await SendMessageAsync(chatId, message, keyboard);
    }

    public async Task SendMessageAsync(long chatId, string message, object? replyMarkup = null)
    {
        if (string.IsNullOrEmpty(_botToken))
        {
            _logger.LogWarning("Telegram bot token not configured");
            return;
        }

        try
        {
            var client = _httpClientFactory.CreateClient();
            var request = new SendMessageRequest
            {
                ChatId = chatId,
                Text = message,
                ParseMode = "Markdown",
                ReplyMarkup = replyMarkup
            };

            // Use JsonSerializerOptions to properly serialize with JsonPropertyName attributes
            var jsonOptions = new JsonSerializerOptions
            {
                PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
            };

            var response = await client.PostAsJsonAsync($"{_apiUrl}/sendMessage", request, jsonOptions);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync();
                _logger.LogError("Failed to send Telegram message: {Error}", error);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error sending Telegram message to chat {ChatId}", chatId);
        }
    }

    private async Task AnswerCallbackQueryAsync(string callbackQueryId)
    {
        try
        {
            var client = _httpClientFactory.CreateClient();
            await client.PostAsJsonAsync($"{_apiUrl}/answerCallbackQuery", new { callback_query_id = callbackQueryId });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error answering callback query {CallbackQueryId}", callbackQueryId);
        }
    }
}

public class TelegramCommandParser : ITelegramCommandParser
{
    public TelegramCommand Parse(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return new TelegramCommand { IsValid = false, ErrorMessage = "Bos komut" };
        }

        text = text.Trim();

        // /start
        if (text.StartsWith("/start", StringComparison.OrdinalIgnoreCase))
        {
            return new TelegramCommand { IsValid = true, CommandType = "start" };
        }

        // /yardim or /help
        if (text.StartsWith("/yardim", StringComparison.OrdinalIgnoreCase) ||
            text.StartsWith("/help", StringComparison.OrdinalIgnoreCase))
        {
            return new TelegramCommand { IsValid = true, CommandType = "yardim" };
        }

        // /dusukstok
        if (text.StartsWith("/dusukstok", StringComparison.OrdinalIgnoreCase) ||
            text.StartsWith("/lowstock", StringComparison.OrdinalIgnoreCase))
        {
            return new TelegramCommand { IsValid = true, CommandType = "dusukstok" };
        }

        // /stok PRODUCT-CODE
        var stokMatch = Regex.Match(text, @"^/stok\s+(\S+)$", RegexOptions.IgnoreCase);
        if (stokMatch.Success)
        {
            return new TelegramCommand
            {
                IsValid = true,
                CommandType = "stok",
                ProductCode = stokMatch.Groups[1].Value
            };
        }

        // /ekle PRODUCT-CODE AMOUNT
        var ekleMatch = Regex.Match(text, @"^/ekle\s+(\S+)\s+(\d+)$", RegexOptions.IgnoreCase);
        if (ekleMatch.Success)
        {
            return new TelegramCommand
            {
                IsValid = true,
                CommandType = "ekle",
                ProductCode = ekleMatch.Groups[1].Value,
                Amount = int.Parse(ekleMatch.Groups[2].Value)
            };
        }

        // /dus PRODUCT-CODE AMOUNT
        var dusMatch = Regex.Match(text, @"^/dus\s+(\S+)\s+(\d+)$", RegexOptions.IgnoreCase);
        if (dusMatch.Success)
        {
            return new TelegramCommand
            {
                IsValid = true,
                CommandType = "dus",
                ProductCode = dusMatch.Groups[1].Value,
                Amount = int.Parse(dusMatch.Groups[2].Value)
            };
        }

        return new TelegramCommand { IsValid = false, ErrorMessage = "Taninmayan komut" };
    }
}
