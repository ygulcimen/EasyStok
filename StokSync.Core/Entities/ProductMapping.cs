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

    /// <summary>
    /// Stock amount user wants to allocate to this platform (user-controlled)
    /// This is what gets pushed to the platform API
    /// </summary>
    public int AllocatedStock { get; set; } = 0;

    /// <summary>
    /// Actual stock on platform (synced from platform API)
    /// May differ from AllocatedStock due to sales or manual changes on platform
    /// </summary>
    public int CurrentStockOnPlatform { get; set; } = 0;

    public DateTime? LastSyncedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey(nameof(ProductId))]
    public Product Product { get; set; } = null!;

    [ForeignKey(nameof(PlatformConnectionId))]
    public PlatformConnection PlatformConnection { get; set; } = null!;
}
