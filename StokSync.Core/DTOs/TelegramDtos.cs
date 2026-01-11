using System.Text.Json.Serialization;

namespace StokSync.Core.DTOs;

// Telegram Bot API - Incoming Update
public class TelegramUpdate
{
    [JsonPropertyName("update_id")]
    public long UpdateId { get; set; }

    [JsonPropertyName("message")]
    public TelegramMessage? Message { get; set; }

    [JsonPropertyName("callback_query")]
    public TelegramCallbackQuery? CallbackQuery { get; set; }
}

public class TelegramMessage
{
    [JsonPropertyName("message_id")]
    public long MessageId { get; set; }

    [JsonPropertyName("from")]
    public TelegramUser? From { get; set; }

    [JsonPropertyName("chat")]
    public TelegramChat? Chat { get; set; }

    [JsonPropertyName("date")]
    public long Date { get; set; }

    [JsonPropertyName("text")]
    public string? Text { get; set; }
}

public class TelegramUser
{
    [JsonPropertyName("id")]
    public long Id { get; set; }

    [JsonPropertyName("is_bot")]
    public bool IsBot { get; set; }

    [JsonPropertyName("first_name")]
    public string FirstName { get; set; } = string.Empty;

    [JsonPropertyName("last_name")]
    public string? LastName { get; set; }

    [JsonPropertyName("username")]
    public string? Username { get; set; }
}

public class TelegramChat
{
    [JsonPropertyName("id")]
    public long Id { get; set; }

    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;

    [JsonPropertyName("first_name")]
    public string? FirstName { get; set; }

    [JsonPropertyName("last_name")]
    public string? LastName { get; set; }

    [JsonPropertyName("username")]
    public string? Username { get; set; }
}

public class TelegramCallbackQuery
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("from")]
    public TelegramUser? From { get; set; }

    [JsonPropertyName("message")]
    public TelegramMessage? Message { get; set; }

    [JsonPropertyName("data")]
    public string? Data { get; set; }
}

// Telegram Bot API - Outgoing Messages
public class SendMessageRequest
{
    [JsonPropertyName("chat_id")]
    public long ChatId { get; set; }

    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;

    [JsonPropertyName("parse_mode")]
    public string? ParseMode { get; set; } = "Markdown";

    [JsonPropertyName("reply_markup")]
    public object? ReplyMarkup { get; set; }
}

public class InlineKeyboardMarkup
{
    [JsonPropertyName("inline_keyboard")]
    public List<List<InlineKeyboardButton>> InlineKeyboard { get; set; } = new();
}

public class InlineKeyboardButton
{
    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;

    [JsonPropertyName("callback_data")]
    public string? CallbackData { get; set; }

    [JsonPropertyName("url")]
    public string? Url { get; set; }
}

public class ReplyKeyboardMarkup
{
    [JsonPropertyName("keyboard")]
    public List<List<KeyboardButton>> Keyboard { get; set; } = new();

    [JsonPropertyName("resize_keyboard")]
    public bool ResizeKeyboard { get; set; } = true;

    [JsonPropertyName("one_time_keyboard")]
    public bool OneTimeKeyboard { get; set; } = false;
}

public class KeyboardButton
{
    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;
}

// Business Logic DTOs
public class TelegramCommand
{
    public bool IsValid { get; set; }
    public string CommandType { get; set; } = string.Empty;
    public string? ProductCode { get; set; }
    public int? Amount { get; set; }
    public int? StockChange { get; set; }
    public string? RawMessage { get; set; }
    public string? ErrorMessage { get; set; }
}

public class StockQueryResult
{
    public bool Success { get; set; }
    public string? ProductCode { get; set; }
    public string? ProductName { get; set; }
    public int CurrentStock { get; set; }
    public int SafetyStock { get; set; }
    public string? ErrorMessage { get; set; }
}

public class StockUpdateResult
{
    public bool Success { get; set; }
    public string? ProductCode { get; set; }
    public string? ProductName { get; set; }
    public int PreviousStock { get; set; }
    public int NewStock { get; set; }
    public int Change { get; set; }
    public string? ErrorMessage { get; set; }
}

public class LowStockProduct
{
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int CurrentStock { get; set; }
    public int SafetyStock { get; set; }
}
