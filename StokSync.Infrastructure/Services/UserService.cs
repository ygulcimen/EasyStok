using Microsoft.EntityFrameworkCore;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

public class UserService : IUserService
{
    private readonly ApplicationDbContext _context;

    public UserService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<User?> GetUserByIdAsync(int userId)
    {
        return await _context.Users.FindAsync(userId);
    }

    public async Task<Subscription?> GetActiveSubscriptionAsync(int userId)
    {
        return await _context.Subscriptions
            .Where(s => s.UserId == userId &&
                       (s.Status == SubscriptionStatus.Active ||
                        s.Status == SubscriptionStatus.Trial))
            .OrderByDescending(s => s.CreatedAt)
            .FirstOrDefaultAsync();
    }

    public async Task<Subscription> CreateSubscriptionAsync(int userId, SubscriptionPlanType planType, SubscriptionStatus status = SubscriptionStatus.Active)
    {
        // Get pricing based on plan type
        var monthlyPrice = planType switch
        {
            SubscriptionPlanType.Temel => 149m,
            SubscriptionPlanType.Pro => 399m,
            _ => 149m
        };

        var subscription = new Subscription
        {
            UserId = userId,
            PlanType = planType,
            Status = status,
            StartDate = DateTime.UtcNow,
            EndDate = DateTime.UtcNow.AddMonths(1),
            MonthlyPrice = monthlyPrice,
            TrialEndsAt = status == SubscriptionStatus.Trial ? DateTime.UtcNow.AddDays(14) : null,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Subscriptions.Add(subscription);
        await _context.SaveChangesAsync();

        return subscription;
    }

    public async Task UpdateSubscriptionAsync(Subscription subscription)
    {
        _context.Subscriptions.Update(subscription);
        await _context.SaveChangesAsync();
    }

    public async Task<bool> UpdateProfileAsync(
        int userId,
        string firstName,
        string lastName,
        string? phoneNumber,
        string? companyName,
        string? taxNumber,
        string? taxOffice)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null)
        {
            return false;
        }

        user.FirstName = firstName;
        user.LastName = lastName;
        user.PhoneNumber = phoneNumber;
        user.CompanyName = companyName;
        user.TaxNumber = taxNumber;
        user.TaxOffice = taxOffice;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<(bool Success, string Error)> ChangePasswordAsync(int userId, string currentPassword, string newPassword)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null)
        {
            return (false, "User not found");
        }

        // Verify current password
        if (!BCrypt.Net.BCrypt.Verify(currentPassword, user.PasswordHash))
        {
            return (false, "Current password is incorrect");
        }

        // Hash and update new password
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(newPassword);
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return (true, string.Empty);
    }

    public async Task<bool> UpdateNotificationPreferencesAsync(
        int userId,
        bool telegramAlerts,
        bool emailAlerts,
        bool criticalAlerts,
        bool warningAlerts,
        bool infoAlerts)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null)
        {
            return false;
        }

        user.TelegramAlertNotifications = telegramAlerts;
        user.EmailAlertNotifications = emailAlerts;
        user.NotifyCriticalAlerts = criticalAlerts;
        user.NotifyWarningAlerts = warningAlerts;
        user.NotifyInfoAlerts = infoAlerts;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task SetTelegramLinkCodeAsync(int userId, string code, DateTime expiry)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) return;

        user.TelegramLinkCode = code;
        user.TelegramLinkCodeExpiry = expiry;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
    }

    public async Task DisconnectTelegramAsync(int userId)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) return;

        user.TelegramChatId = null;
        user.TelegramUsername = null;
        user.TelegramConnectedAt = null;
        user.TelegramLinkCode = null;
        user.TelegramLinkCodeExpiry = null;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
    }
}
