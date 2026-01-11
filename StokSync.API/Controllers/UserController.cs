using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StokSync.API.DTOs;
using StokSync.Core.Enums;
using StokSync.Core.Interfaces;
using System.Security.Claims;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly ILogger<UserController> _logger;

    public UserController(IUserService userService, ILogger<UserController> logger)
    {
        _userService = userService;
        _logger = logger;
    }

    private int GetUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.Parse(userIdClaim!);
    }

    [HttpGet("profile")]
    public async Task<ActionResult<UserProfileResponse>> GetProfile()
    {
        try
        {
            var userId = GetUserId();
            var user = await _userService.GetUserByIdAsync(userId);

            if (user == null)
            {
                return NotFound(new { message = "User not found" });
            }

            var response = new UserProfileResponse
            {
                Id = user.Id,
                Email = user.Email,
                FirstName = user.FirstName,
                LastName = user.LastName,
                PhoneNumber = user.PhoneNumber,
                CompanyName = user.CompanyName,
                TaxNumber = user.TaxNumber,
                TaxOffice = user.TaxOffice,
                IsEmailVerified = user.IsEmailVerified,
                CreatedAt = user.CreatedAt,
                // Notification Preferences
                TelegramAlertNotifications = user.TelegramAlertNotifications,
                EmailAlertNotifications = user.EmailAlertNotifications,
                NotifyCriticalAlerts = user.NotifyCriticalAlerts,
                NotifyWarningAlerts = user.NotifyWarningAlerts,
                NotifyInfoAlerts = user.NotifyInfoAlerts
            };

            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting user profile");
            return StatusCode(500, new { message = "An error occurred while getting profile" });
        }
    }

    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request)
    {
        try
        {
            var userId = GetUserId();

            var success = await _userService.UpdateProfileAsync(
                userId,
                request.FirstName,
                request.LastName,
                request.PhoneNumber,
                request.CompanyName,
                request.TaxNumber,
                request.TaxOffice
            );

            if (!success)
            {
                return NotFound(new { message = "User not found" });
            }

            return Ok(new { message = "Profile updated successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating user profile");
            return StatusCode(500, new { message = "An error occurred while updating profile" });
        }
    }

    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        try
        {
            var userId = GetUserId();

            if (string.IsNullOrWhiteSpace(request.CurrentPassword) ||
                string.IsNullOrWhiteSpace(request.NewPassword))
            {
                return BadRequest(new { message = "Current password and new password are required" });
            }

            if (request.NewPassword.Length < 6)
            {
                return BadRequest(new { message = "New password must be at least 6 characters long" });
            }

            var (success, error) = await _userService.ChangePasswordAsync(
                userId,
                request.CurrentPassword,
                request.NewPassword
            );

            if (!success)
            {
                return BadRequest(new { message = error });
            }

            return Ok(new { message = "Password changed successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error changing password");
            return StatusCode(500, new { message = "An error occurred while changing password" });
        }
    }

    [HttpPut("notification-preferences")]
    public async Task<IActionResult> UpdateNotificationPreferences([FromBody] UpdateNotificationPreferencesRequest request)
    {
        try
        {
            var userId = GetUserId();

            var success = await _userService.UpdateNotificationPreferencesAsync(
                userId,
                request.TelegramAlertNotifications,
                request.EmailAlertNotifications,
                request.NotifyCriticalAlerts,
                request.NotifyWarningAlerts,
                request.NotifyInfoAlerts
            );

            if (!success)
            {
                return BadRequest(new { message = "Failed to update notification preferences" });
            }

            return Ok(new { message = "Notification preferences updated successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating notification preferences");
            return StatusCode(500, new { message = "An error occurred while updating notification preferences" });
        }
    }

    // DEV ONLY: Debug subscription for current user
    [HttpGet("debug-subscription")]
    public async Task<IActionResult> DebugSubscription()
    {
        var userId = GetUserId();
        var subscription = await _userService.GetActiveSubscriptionAsync(userId);

        if (subscription == null)
        {
            return Ok(new {
                message = "No active subscription found",
                userId = userId,
                hasSubscription = false
            });
        }

        return Ok(new {
            message = "Found subscription",
            userId = userId,
            subscriptionId = subscription.Id,
            planType = subscription.PlanType.ToString(),
            status = subscription.Status.ToString(),
            statusValue = (int)subscription.Status
        });
    }

    // DEV ONLY: Upgrade to Pro subscription for current user
    [HttpPost("upgrade-to-pro")]
    public async Task<IActionResult> UpgradeToProSubscription()
    {
        try
        {
            var userId = GetUserId();

            // Get existing subscription
            var existing = await _userService.GetActiveSubscriptionAsync(userId);
            if (existing != null)
            {
                // Update to Pro
                existing.PlanType = SubscriptionPlanType.Pro;
                existing.MonthlyPrice = 349m;
                existing.UpdatedAt = DateTime.UtcNow;
                await _userService.UpdateSubscriptionAsync(existing);
                return Ok(new { message = "Upgraded to Pro subscription", planType = "Pro" });
            }

            // Create Pro subscription if none exists
            var subscription = await _userService.CreateSubscriptionAsync(userId, SubscriptionPlanType.Pro);
            return Ok(new { message = "Pro subscription created", subscriptionId = subscription.Id });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error upgrading to Pro subscription");
            return StatusCode(500, new { message = "An error occurred" });
        }
    }

    [HttpGet("telegram/status")]
    public async Task<IActionResult> GetTelegramStatus()
    {
        try
        {
            var userId = GetUserId();
            var user = await _userService.GetUserByIdAsync(userId);

            if (user == null)
            {
                return NotFound(new { message = "User not found" });
            }

            return Ok(new
            {
                isConnected = user.TelegramChatId.HasValue,
                username = user.TelegramUsername,
                connectedAt = user.TelegramConnectedAt,
                linkCode = user.TelegramLinkCode,
                linkCodeExpiry = user.TelegramLinkCodeExpiry
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting Telegram status");
            return StatusCode(500, new { message = "An error occurred" });
        }
    }

    [HttpPost("telegram/generate-code")]
    public async Task<IActionResult> GenerateTelegramLinkCode()
    {
        try
        {
            var userId = GetUserId();
            var user = await _userService.GetUserByIdAsync(userId);

            if (user == null)
            {
                return NotFound(new { message = "User not found" });
            }

            // Generate a random 6-character alphanumeric code
            var code = GenerateRandomCode(6);
            var expiry = DateTime.UtcNow.AddMinutes(15); // Code valid for 15 minutes

            await _userService.SetTelegramLinkCodeAsync(userId, code, expiry);

            return Ok(new
            {
                linkCode = code,
                expiresAt = expiry,
                botUsername = "EasyStok_Bot",
                deepLink = $"https://t.me/EasyStok_Bot?start={code}"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating Telegram link code");
            return StatusCode(500, new { message = "An error occurred" });
        }
    }

    [HttpPost("telegram/disconnect")]
    public async Task<IActionResult> DisconnectTelegram()
    {
        try
        {
            var userId = GetUserId();
            await _userService.DisconnectTelegramAsync(userId);
            return Ok(new { message = "Telegram disconnected successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error disconnecting Telegram");
            return StatusCode(500, new { message = "An error occurred" });
        }
    }

    private static string GenerateRandomCode(int length)
    {
        const string chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        var random = new Random();
        return new string(Enumerable.Repeat(chars, length)
            .Select(s => s[random.Next(s.Length)]).ToArray());
    }

    [HttpGet("subscription")]
    public async Task<ActionResult<SubscriptionResponse>> GetSubscription()
    {
        try
        {
            var userId = GetUserId();
            var subscription = await _userService.GetActiveSubscriptionAsync(userId);

            if (subscription == null)
            {
                // Return default Temel plan for users without subscription
                return Ok(new SubscriptionResponse
                {
                    Id = 0,
                    PlanType = "Temel",
                    Status = "Trial",
                    StartDate = DateTime.UtcNow,
                    EndDate = DateTime.UtcNow.AddDays(14),
                    TrialEndsAt = DateTime.UtcNow.AddDays(14),
                    MonthlyPrice = 149,
                    HasPlatformAccess = false,
                    MaxProducts = 100,
                    MaxPlatforms = 0
                });
            }

            // Determine feature flags based on plan type
            // Temel: No platform access, unlimited products
            // Pro: Trendyol + Hepsiburada access, unlimited products
            var (hasPlatformAccess, maxProducts, maxPlatforms) = subscription.PlanType switch
            {
                SubscriptionPlanType.Temel => (false, int.MaxValue, 0),
                SubscriptionPlanType.Pro => (true, int.MaxValue, 2),
                _ => (false, int.MaxValue, 0)
            };

            var response = new SubscriptionResponse
            {
                Id = subscription.Id,
                PlanType = subscription.PlanType.ToString(),
                Status = subscription.Status.ToString(),
                StartDate = subscription.StartDate,
                EndDate = subscription.EndDate,
                TrialEndsAt = subscription.TrialEndsAt,
                MonthlyPrice = subscription.MonthlyPrice,
                HasPlatformAccess = hasPlatformAccess,
                MaxProducts = maxProducts,
                MaxPlatforms = maxPlatforms
            };

            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting subscription");
            return StatusCode(500, new { message = "An error occurred while getting subscription" });
        }
    }
}
