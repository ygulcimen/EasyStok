using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using StokSync.Core.Enums;

namespace StokSync.Core.Entities;

public class Order
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int UserId { get; set; }

    [Required]
    public int PlatformConnectionId { get; set; }

    [Required]
    [MaxLength(200)]
    public string PlatformOrderId { get; set; } = string.Empty; // Unique per platform

    [Required]
    [MaxLength(200)]
    public string OrderNumber { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string CustomerName { get; set; } = string.Empty;

    [MaxLength(255)]
    public string? CustomerEmail { get; set; }

    [MaxLength(20)]
    public string? CustomerPhone { get; set; }

    public string? CustomerAddress { get; set; }

    [MaxLength(20)]
    public string? CustomerTaxNumber { get; set; }

    [MaxLength(100)]
    public string? CustomerTaxOffice { get; set; }

    public DateTime OrderDate { get; set; }

    [Required]
    public OrderStatus Status { get; set; } = OrderStatus.Pending;

    [Column(TypeName = "decimal(18,2)")]
    public decimal TotalAmount { get; set; }

    [MaxLength(10)]
    public string Currency { get; set; } = "TRY";

    [Column(TypeName = "decimal(18,2)")]
    public decimal? ShippingFee { get; set; }

    [MaxLength(100)]
    public string? PaymentMethod { get; set; }

    [MaxLength(200)]
    public string? CargoTrackingNumber { get; set; }

    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey(nameof(UserId))]
    public User User { get; set; } = null!;

    [ForeignKey(nameof(PlatformConnectionId))]
    public PlatformConnection PlatformConnection { get; set; } = null!;

    public ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
}
