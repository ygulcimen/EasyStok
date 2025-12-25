using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StokSync.Core.Entities;

public class Product
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int UserId { get; set; }

    [Required]
    [MaxLength(100)]
    public string MasterSKU { get; set; } = string.Empty;

    [Required]
    [MaxLength(500)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? Sku { get; set; }

    [MaxLength(100)]
    public string? Barcode { get; set; }

    public decimal? SalePrice { get; set; }

    public int MasterStock { get; set; } = 0;

    public int SafetyStock { get; set; } = 0;

    /// <summary>
    /// Source of the product: 'platform', 'manual', 'import'
    /// </summary>
    [MaxLength(20)]
    public string Source { get; set; } = "platform";

    [MaxLength(100)]
    public string? Category { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey(nameof(UserId))]
    public User User { get; set; } = null!;

    public ICollection<ProductMapping> ProductMappings { get; set; } = new List<ProductMapping>();
    public ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
    public ICollection<SyncLog> SyncLogs { get; set; } = new List<SyncLog>();
    public ICollection<StockMovement> StockMovements { get; set; } = new List<StockMovement>();
}
