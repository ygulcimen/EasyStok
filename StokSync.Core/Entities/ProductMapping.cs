using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StokSync.Core.Entities;

public class ProductMapping
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int ProductId { get; set; }

    [Required]
    public int PlatformConnectionId { get; set; }

    [Required]
    [MaxLength(200)]
    public string PlatformProductId { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? PlatformBarcode { get; set; }

    public int CurrentStockOnPlatform { get; set; } = 0;

    public DateTime? LastSyncedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey(nameof(ProductId))]
    public Product Product { get; set; } = null!;

    [ForeignKey(nameof(PlatformConnectionId))]
    public PlatformConnection PlatformConnection { get; set; } = null!;
}
