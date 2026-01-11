using StokSync.Core.Entities;
using StokSync.Core.Enums;

namespace StokSync.Core.Interfaces;

public interface IUserService
{
    Task<User?> GetUserByIdAsync(int userId);
    Task<Subscription?> GetActiveSubscriptionAsync(int userId);
    Task<Subscription> CreateSubscriptionAsync(int userId, SubscriptionPlanType planType, SubscriptionStatus status = SubscriptionStatus.Active);
    Task UpdateSubscriptionAsync(Subscription subscription);
    Task<bool> UpdateProfileAsync(int userId, string firstName, string lastName, string? phoneNumber, string? companyName, string? taxNumber, string? taxOffice);
    Task<(bool Success, string Error)> ChangePasswordAsync(int userId, string currentPassword, string newPassword);
    Task<bool> UpdateNotificationPreferencesAsync(int userId, bool whatsAppAlerts, bool emailAlerts, bool criticalAlerts, bool warningAlerts, bool infoAlerts);
    Task SetTelegramLinkCodeAsync(int userId, string code, DateTime expiry);
    Task DisconnectTelegramAsync(int userId);
}
