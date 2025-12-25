using System.Text.Json.Serialization;

namespace StokSync.Core.DTOs;

// Incoming Webhook DTOs from Meta Cloud API
public class WhatsAppWebhookPayload
{
    [JsonPropertyName("object")]
    public string Object { get; set; } = string.Empty;

    [JsonPropertyName("entry")]
    public List<WhatsAppEntry> Entry { get; set; } = new();
}

public class WhatsAppEntry
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("changes")]
    public List<WhatsAppChange> Changes { get; set; } = new();
}

public class WhatsAppChange
{
    [JsonPropertyName("value")]
    public WhatsAppValue Value { get; set; } = new();

    [JsonPropertyName("field")]
    public string Field { get; set; } = string.Empty;
}

public class WhatsAppValue
{
    [JsonPropertyName("messaging_product")]
    public string MessagingProduct { get; set; } = string.Empty;

    [JsonPropertyName("metadata")]
    public WhatsAppMetadata Metadata { get; set; } = new();

    [JsonPropertyName("contacts")]
    public List<WhatsAppContact>? Contacts { get; set; }

    [JsonPropertyName("messages")]
    public List<WhatsAppMessage>? Messages { get; set; }

    [JsonPropertyName("statuses")]
    public List<WhatsAppStatus>? Statuses { get; set; }
}

public class WhatsAppMetadata
{
    [JsonPropertyName("display_phone_number")]
    public string DisplayPhoneNumber { get; set; } = string.Empty;

    [JsonPropertyName("phone_number_id")]
    public string PhoneNumberId { get; set; } = string.Empty;
}

public class WhatsAppContact
{
    [JsonPropertyName("profile")]
    public WhatsAppProfile Profile { get; set; } = new();

    [JsonPropertyName("wa_id")]
    public string WaId { get; set; } = string.Empty;
}

public class WhatsAppProfile
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;
}

public class WhatsAppMessage
{
    [JsonPropertyName("from")]
    public string From { get; set; } = string.Empty;

    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("timestamp")]
    public string Timestamp { get; set; } = string.Empty;

    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;

    [JsonPropertyName("text")]
    public WhatsAppText? Text { get; set; }

    [JsonPropertyName("interactive")]
    public WhatsAppInteractiveResponse? Interactive { get; set; }
}

public class WhatsAppText
{
    [JsonPropertyName("body")]
    public string Body { get; set; } = string.Empty;
}

public class WhatsAppStatus
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("status")]
    public string Status { get; set; } = string.Empty;

    [JsonPropertyName("timestamp")]
    public string Timestamp { get; set; } = string.Empty;

    [JsonPropertyName("recipient_id")]
    public string RecipientId { get; set; } = string.Empty;
}

// Outgoing Message DTOs
public class WhatsAppSendMessageRequest
{
    [JsonPropertyName("messaging_product")]
    public string MessagingProduct { get; set; } = "whatsapp";

    [JsonPropertyName("to")]
    public string To { get; set; } = string.Empty;

    [JsonPropertyName("type")]
    public string Type { get; set; } = "text";

    [JsonPropertyName("text")]
    public WhatsAppSendText? Text { get; set; }
}

public class WhatsAppSendText
{
    [JsonPropertyName("body")]
    public string Body { get; set; } = string.Empty;

    [JsonPropertyName("preview_url")]
    public bool PreviewUrl { get; set; } = false;
}

// Parsed Command DTO
public class WhatsAppCommand
{
    public string CommandType { get; set; } = string.Empty; // stok, stoklar, yardim
    public string? ProductCode { get; set; }
    public int? StockChange { get; set; }
    public string RawMessage { get; set; } = string.Empty;
    public bool IsValid { get; set; }
    public string? ErrorMessage { get; set; }
}

// Stock Response DTO
public class StockQueryResult
{
    public bool Success { get; set; }
    public string? ProductName { get; set; }
    public string? ProductCode { get; set; }
    public int? CurrentStock { get; set; }
    public int? SafetyStock { get; set; }
    public int? PreviousStock { get; set; }
    public int? NewStock { get; set; }
    public int? Change { get; set; }
    public string? ErrorMessage { get; set; }
    public List<PlatformSyncStatus>? PlatformStatuses { get; set; }
}

public class PlatformSyncStatus
{
    public string PlatformName { get; set; } = string.Empty;
    public bool IsSynced { get; set; }
    public int? StockOnPlatform { get; set; }
}

public class LowStockProduct
{
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int CurrentStock { get; set; }
    public int SafetyStock { get; set; }
}

// ============================================
// WhatsApp Interactive Message DTOs
// ============================================

/// <summary>
/// Interactive message with buttons (Reply Buttons) - Max 3 buttons
/// </summary>
public class WhatsAppInteractiveButtonMessage
{
    [JsonPropertyName("messaging_product")]
    public string MessagingProduct { get; set; } = "whatsapp";

    [JsonPropertyName("recipient_type")]
    public string RecipientType { get; set; } = "individual";

    [JsonPropertyName("to")]
    public string To { get; set; } = string.Empty;

    [JsonPropertyName("type")]
    public string Type { get; set; } = "interactive";

    [JsonPropertyName("interactive")]
    public InteractiveButton Interactive { get; set; } = new();
}

public class InteractiveButton
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = "button";

    [JsonPropertyName("header")]
    public InteractiveHeader? Header { get; set; }

    [JsonPropertyName("body")]
    public InteractiveBody Body { get; set; } = new();

    [JsonPropertyName("footer")]
    public InteractiveFooter? Footer { get; set; }

    [JsonPropertyName("action")]
    public ButtonAction Action { get; set; } = new();
}

public class InteractiveHeader
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = "text"; // text, image, video, document

    [JsonPropertyName("text")]
    public string? Text { get; set; }
}

public class InteractiveBody
{
    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;
}

public class InteractiveFooter
{
    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;
}

public class ButtonAction
{
    [JsonPropertyName("buttons")]
    public List<ReplyButton> Buttons { get; set; } = new();
}

public class ReplyButton
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = "reply";

    [JsonPropertyName("reply")]
    public ButtonReply Reply { get; set; } = new();
}

public class ButtonReply
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty; // Max 20 chars
}

/// <summary>
/// Interactive message with list (List Message) - Max 10 items per section
/// </summary>
public class WhatsAppInteractiveListMessage
{
    [JsonPropertyName("messaging_product")]
    public string MessagingProduct { get; set; } = "whatsapp";

    [JsonPropertyName("recipient_type")]
    public string RecipientType { get; set; } = "individual";

    [JsonPropertyName("to")]
    public string To { get; set; } = string.Empty;

    [JsonPropertyName("type")]
    public string Type { get; set; } = "interactive";

    [JsonPropertyName("interactive")]
    public InteractiveList Interactive { get; set; } = new();
}

public class InteractiveList
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = "list";

    [JsonPropertyName("header")]
    public InteractiveHeader? Header { get; set; }

    [JsonPropertyName("body")]
    public InteractiveBody Body { get; set; } = new();

    [JsonPropertyName("footer")]
    public InteractiveFooter? Footer { get; set; }

    [JsonPropertyName("action")]
    public ListAction Action { get; set; } = new();
}

public class ListAction
{
    [JsonPropertyName("button")]
    public string Button { get; set; } = string.Empty; // Button text, max 20 chars

    [JsonPropertyName("sections")]
    public List<ListSection> Sections { get; set; } = new();
}

public class ListSection
{
    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty; // Max 24 chars

    [JsonPropertyName("rows")]
    public List<ListRow> Rows { get; set; } = new();
}

public class ListRow
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty; // Max 24 chars

    [JsonPropertyName("description")]
    public string? Description { get; set; } // Max 72 chars
}

// Incoming interactive message response
public class WhatsAppInteractiveResponse
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty; // button_reply or list_reply

    [JsonPropertyName("button_reply")]
    public ButtonReplyResponse? ButtonReply { get; set; }

    [JsonPropertyName("list_reply")]
    public ListReplyResponse? ListReply { get; set; }
}

public class ButtonReplyResponse
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;
}

public class ListReplyResponse
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;

    [JsonPropertyName("description")]
    public string? Description { get; set; }
}

// Bot conversation state
public enum BotState
{
    MainMenu,
    AwaitingProductCode,
    AwaitingProductSelection,
    AwaitingStockAction,
    AwaitingStockAmount,
    AwaitingConfirmation
}

public enum StockActionType
{
    Query,
    Add,
    Remove
}
