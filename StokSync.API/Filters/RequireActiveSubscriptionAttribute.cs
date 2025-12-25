using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using StokSync.Core.Enums;
using StokSync.Infrastructure.Data;

namespace StokSync.API.Filters;

/// <summary>
/// Attribute to require an active subscription for accessing certain endpoints
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public class RequireActiveSubscriptionAttribute : Attribute, IAsyncAuthorizationFilter
{
    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var user = context.HttpContext.User;

        if (!user.Identity?.IsAuthenticated ?? true)
        {
            context.Result = new UnauthorizedResult();
            return;
        }

        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? user.FindFirst("UserId")?.Value;

        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
        {
            context.Result = new UnauthorizedResult();
            return;
        }

        var dbContext = context.HttpContext.RequestServices.GetRequiredService<ApplicationDbContext>();

        var subscription = await dbContext.Subscriptions
            .Where(s => s.UserId == userId)
            .OrderByDescending(s => s.CreatedAt)
            .FirstOrDefaultAsync();

        if (subscription == null || subscription.Status != SubscriptionStatus.Active)
        {
            context.Result = new ObjectResult(new
            {
                error = "Active subscription required",
                code = "SUBSCRIPTION_REQUIRED",
                message = "You need an active subscription to access this feature. Please complete your payment."
            })
            {
                StatusCode = 403
            };
            return;
        }

        // Check if subscription is expired
        if (subscription.EndDate < DateTime.UtcNow)
        {
            // Update status to expired
            subscription.Status = SubscriptionStatus.Expired;
            subscription.UpdatedAt = DateTime.UtcNow;
            await dbContext.SaveChangesAsync();

            context.Result = new ObjectResult(new
            {
                error = "Subscription expired",
                code = "SUBSCRIPTION_EXPIRED",
                message = "Your subscription has expired. Please renew to continue using the service."
            })
            {
                StatusCode = 403
            };
            return;
        }
    }
}
