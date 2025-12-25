using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using StokSync.Core.Enums;

namespace StokSync.Core.Entities;

public class SyncLog
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int UserId { get; set; }

    public int? ProductId { get; set; }

    [Required]
    public PlatformType PlatformType { get; set; }

    [Required]
    public SyncType SyncType { get; set; }

    [Required]
    public SyncStatus Status { get; set; }

    public int? StockBefore { get; set; }

    public int? StockAfter { get; set; }

    public string? ErrorMessage { get; set; }

    public DateTime SyncedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey(nameof(UserId))]
    public User User { get; set; } = null!;

    [ForeignKey(nameof(ProductId))]
    public Product? Product { get; set; }
}
