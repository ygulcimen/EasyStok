using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using StokSync.Core.Enums;

namespace StokSync.Core.Entities;

public class PlatformConnection
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int UserId { get; set; }

    [Required]
    public PlatformType PlatformType { get; set; }

    [Required]
    public string AccessToken { get; set; } = string.Empty; // Encrypted

    public string? RefreshToken { get; set; } // Encrypted

    public DateTime? TokenExpiresAt { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime? LastSyncAt { get; set; }

    /// <summary>
    /// Last time we fetched orders from this platform for stock deduction
    /// Used for incremental order fetching (only fetch orders after this date)
    /// </summary>
    public DateTime? LastOrderFetchAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey(nameof(UserId))]
    public User User { get; set; } = null!;

    public ICollection<ProductMapping> ProductMappings { get; set; } = new List<ProductMapping>();
    public ICollection<Order> Orders { get; set; } = new List<Order>();
}
