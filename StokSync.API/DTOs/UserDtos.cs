namespace StokSync.API.DTOs;

public class UserProfileResponse
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public string? CompanyName { get; set; }
    public string? TaxNumber { get; set; }
    public string? TaxOffice { get; set; }
    public bool IsEmailVerified { get; set; }
    public DateTime CreatedAt { get; set; }

    // Notification Preferences
    public bool TelegramAlertNotifications { get; set; }
    public bool EmailAlertNotifications { get; set; }
    public bool NotifyCriticalAlerts { get; set; }
    public bool NotifyWarningAlerts { get; set; }
    public bool NotifyInfoAlerts { get; set; }
}

public class SubscriptionResponse
{
    public int Id { get; set; }
    public string PlanType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public DateTime? TrialEndsAt { get; set; }
    public decimal MonthlyPrice { get; set; }

    // Feature flags based on plan
    public bool HasPlatformAccess { get; set; }
    public int MaxProducts { get; set; }
    public int MaxPlatforms { get; set; }
}

public class UpdateProfileRequest
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public string? CompanyName { get; set; }
    public string? TaxNumber { get; set; }
    public string? TaxOffice { get; set; }
}

public class ChangePasswordRequest
{
    public string CurrentPassword { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}

public class UpdateNotificationPreferencesRequest
{
    public bool TelegramAlertNotifications { get; set; }
    public bool EmailAlertNotifications { get; set; }
    public bool NotifyCriticalAlerts { get; set; }
    public bool NotifyWarningAlerts { get; set; }
    public bool NotifyInfoAlerts { get; set; }
}
