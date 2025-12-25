using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StokSync.Core.Entities;

public enum AlertType
{
    OutOfStock = 0,     // Stock is 0
    LowStock = 1,       // Stock below safety level
    StockoutWarning = 2, // Predicted to run out within X days
    TrendAlert = 3      // Sales spike detected
}

public enum AlertSeverity
{
    Critical = 0,   // Red - immediate attention
    Warning = 1,    // Orange - needs attention soon
    Info = 2        // Yellow - informational
}

public class StockAlert
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int UserId { get; set; }

    [Required]
    public int ProductId { get; set; }

    [Required]
    public AlertType AlertType { get; set; }

    [Required]
    public AlertSeverity Severity { get; set; }

    [Required]
    [MaxLength(500)]
    public string Message { get; set; } = string.Empty;

    /// <summary>
    /// Current stock at the time of alert
    /// </summary>
    public int CurrentStock { get; set; }

    /// <summary>
    /// Safety stock level
    /// </summary>
    public int SafetyStock { get; set; }

    /// <summary>
    /// Predicted days until stockout (for StockoutWarning alerts)
    /// </summary>
    public int? DaysUntilStockout { get; set; }

    /// <summary>
    /// Average daily sales (for predictions)
    /// </summary>
    public decimal? AvgDailySales { get; set; }

    /// <summary>
    /// Whether the alert has been read by the user
    /// </summary>
    public bool IsRead { get; set; } = false;

    /// <summary>
    /// Whether the alert has been dismissed
    /// </summary>
    public bool IsDismissed { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? ReadAt { get; set; }

    public DateTime? DismissedAt { get; set; }

    // Navigation properties
    [ForeignKey(nameof(UserId))]
    public User User { get; set; } = null!;

    [ForeignKey(nameof(ProductId))]
    public Product Product { get; set; } = null!;
}
