using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StokSync.Core.Entities;

public class ProcessedOrder
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int UserId { get; set; }

    [Required]
    public int ProductId { get; set; }

    [Required]
    public int PlatformConnectionId { get; set; }

    /// <summary>
    /// Unique order ID from the platform (e.g., Trendyol order number)
    /// </summary>
    [Required]
    [MaxLength(100)]
    public string PlatformOrderId { get; set; } = string.Empty;

    /// <summary>
    /// Order line item ID (for orders with multiple items)
    /// </summary>
    [MaxLength(100)]
    public string? PlatformOrderLineId { get; set; }

    /// <summary>
    /// Quantity of items in this order
    /// </summary>
    public int Quantity { get; set; }

    /// <summary>
    /// Order status from platform: Created, Shipped, Delivered, Cancelled
    /// </summary>
    [Required]
    [MaxLength(50)]
    public string OrderStatus { get; set; } = "Created";

    /// <summary>
    /// What action we took on stock: Deducted, Refunded, None
    /// </summary>
    [Required]
    [MaxLength(20)]
    public string StockAction { get; set; } = "None";

    /// <summary>
    /// JSON array of platform connection IDs that were affected by this order
    /// e.g., ["1", "3", "5"] - used for refunding on cancellation
    /// </summary>
    [MaxLength(500)]
    public string? AffectedPlatformIds { get; set; }

    /// <summary>
    /// When this order was processed by our system
    /// </summary>
    public DateTime ProcessedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Original order date from platform
    /// </summary>
    public DateTime? OrderDate { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey(nameof(UserId))]
    public User User { get; set; } = null!;

    [ForeignKey(nameof(ProductId))]
    public Product Product { get; set; } = null!;

    [ForeignKey(nameof(PlatformConnectionId))]
    public PlatformConnection PlatformConnection { get; set; } = null!;
}
