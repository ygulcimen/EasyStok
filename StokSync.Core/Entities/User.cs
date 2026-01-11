using System.ComponentModel.DataAnnotations;

namespace StokSync.Core.Entities;

public class User
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(255)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string LastName { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? PhoneNumber { get; set; }

    [MaxLength(200)]
    public string? CompanyName { get; set; }

    [MaxLength(20)]
    public string? TaxNumber { get; set; }

    [MaxLength(100)]
    public string? TaxOffice { get; set; }

    public bool IsEmailVerified { get; set; } = false;

    // Email Verification
    [MaxLength(100)]
    public string? EmailVerificationToken { get; set; }
    public DateTime? EmailVerificationTokenExpiry { get; set; }

    // Password Reset
    [MaxLength(100)]
    public string? PasswordResetToken { get; set; }
    public DateTime? PasswordResetTokenExpiry { get; set; }

    // KVKK Consent Fields
    public bool KvkkConsentAccepted { get; set; } = false;
    public DateTime? KvkkConsentAcceptedAt { get; set; }
    [MaxLength(45)]
    public string? KvkkConsentIpAddress { get; set; }

    public bool TermsAccepted { get; set; } = false;
    public DateTime? TermsAcceptedAt { get; set; }
    [MaxLength(45)]
    public string? TermsAcceptedIpAddress { get; set; }

    public bool MarketingConsent { get; set; } = false;
    public DateTime? MarketingConsentAt { get; set; }

    // Telegram Integration
    public long? TelegramChatId { get; set; }

    [MaxLength(100)]
    public string? TelegramUsername { get; set; }

    public DateTime? TelegramConnectedAt { get; set; }

    [MaxLength(10)]
    public string? TelegramLinkCode { get; set; }

    public DateTime? TelegramLinkCodeExpiry { get; set; }

    // Notification Preferences
    public bool TelegramAlertNotifications { get; set; } = true;
    public bool EmailAlertNotifications { get; set; } = true;
    public bool NotifyCriticalAlerts { get; set; } = true;
    public bool NotifyWarningAlerts { get; set; } = true;
    public bool NotifyInfoAlerts { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public ICollection<Product> Products { get; set; } = new List<Product>();
    public ICollection<PlatformConnection> PlatformConnections { get; set; } = new List<PlatformConnection>();
    public ICollection<Order> Orders { get; set; } = new List<Order>();
    public ICollection<Subscription> Subscriptions { get; set; } = new List<Subscription>();
    public ICollection<SyncLog> SyncLogs { get; set; } = new List<SyncLog>();
    public ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();
    public ICollection<UserRecentProduct> RecentProducts { get; set; } = new List<UserRecentProduct>();
}
