using System.ComponentModel.DataAnnotations;

namespace StokSync.Core.Entities;

public class UserRecentProduct
{
    [Key]
    public int Id { get; set; }

    public int UserId { get; set; }

    public int ProductId { get; set; }

    public DateTime AccessedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public User User { get; set; } = null!;
    public Product Product { get; set; } = null!;
}
