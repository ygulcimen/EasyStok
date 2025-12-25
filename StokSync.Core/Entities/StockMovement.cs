using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StokSync.Core.Entities;

/// <summary>
/// Tracks all stock movements for audit and history purposes
/// </summary>
public class StockMovement
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int ProductId { get; set; }

    public int? UserId { get; set; }

    [Required]
    public int PreviousStock { get; set; }

    [Required]
    public int NewStock { get; set; }

    [Required]
    public int Change { get; set; }

    /// <summary>
    /// Source of the stock change: 'whatsapp', 'web', 'sync', 'manual', 'order'
    /// </summary>
    [Required]
    [MaxLength(50)]
    public string Source { get; set; } = "manual";

    [MaxLength(255)]
    public string? Note { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    [ForeignKey(nameof(ProductId))]
    public Product Product { get; set; } = null!;

    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }
}
