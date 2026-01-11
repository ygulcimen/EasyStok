using System.ComponentModel.DataAnnotations;

namespace StokSync.Core.Entities;

public class TelegramConversationState
{
    [Key]
    public int Id { get; set; }

    public long ChatId { get; set; }

    public int UserId { get; set; }

    /// <summary>
    /// Current state: none, awaiting_search, awaiting_custom_amount
    /// </summary>
    [MaxLength(50)]
    public string State { get; set; } = "none";

    /// <summary>
    /// Context data as JSON (e.g., {"operation": "add", "sku": "NIKE-001"})
    /// </summary>
    [MaxLength(500)]
    public string? ContextData { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation property
    public User User { get; set; } = null!;
}
