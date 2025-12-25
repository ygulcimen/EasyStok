using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using StokSync.Core.Interfaces;
using StokSync.Core.Enums;
using StokSync.Infrastructure.Data;
using StokSync.API.DTOs;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PaymentController : ControllerBase
{
    private readonly IPaymentService _paymentService;
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;

    public PaymentController(
        IPaymentService paymentService,
        ApplicationDbContext context,
        IConfiguration configuration)
    {
        _paymentService = paymentService;
        _context = context;
        _configuration = configuration;
    }

    [HttpPost("initialize-checkout")]
    [Authorize]
    public async Task<IActionResult> InitializeCheckout([FromBody] InitializeCheckoutRequest request)
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("UserId")?.Value;

        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new { error = "Invalid user token" });
        }

        var user = await _context.Users.FindAsync(userId);
        if (user == null)
        {
            return NotFound(new { error = "User not found" });
        }

        var planType = request.PlanType?.ToLower() switch
        {
            "pro" => SubscriptionPlanType.Pro,
            _ => SubscriptionPlanType.Temel
        };

        // Callback URL should point to the backend API, which will then redirect to frontend
        var backendUrl = "http://localhost:5145";
        var callbackUrl = $"{backendUrl}/api/payment/iyzico-callback";

        var result = await _paymentService.InitializeSubscriptionCheckoutAsync(user, planType, callbackUrl);

        if (!result.Success)
        {
            return BadRequest(new InitializeCheckoutResponse
            {
                Success = false,
                ErrorMessage = result.ErrorMessage
            });
        }

        return Ok(new InitializeCheckoutResponse
        {
            Success = true,
            CheckoutFormContent = result.CheckoutFormContent,
            Token = result.Token
        });
    }

    /// <summary>
    /// Handles iyzico callback - receives POST from iyzico and redirects to frontend
    /// </summary>
    [HttpPost("iyzico-callback")]
    public async Task<IActionResult> IyzicoCallback([FromForm] string token)
    {
        var frontendUrl = _configuration["FrontendUrl"] ?? "http://localhost:5173";

        if (string.IsNullOrEmpty(token))
        {
            Console.WriteLine("[Payment] Callback received without token");
            return Redirect($"{frontendUrl}/payment/callback?status=error&message=Token+bulunamadi");
        }

        Console.WriteLine($"[Payment] Processing iyzico callback with token: {token.Substring(0, Math.Min(20, token.Length))}...");

        var result = await _paymentService.RetrieveCheckoutResultAsync(token);

        if (!result.Success)
        {
            Console.WriteLine($"[Payment] Payment failed: {result.ErrorMessage}");
            return Redirect($"{frontendUrl}/payment/callback?status=failed&message={Uri.EscapeDataString(result.ErrorMessage ?? "Odeme basarisiz")}");
        }

        // Activate subscription after successful payment
        if (result.UserId.HasValue)
        {
            var subscription = await _context.Subscriptions
                .Where(s => s.UserId == result.UserId.Value && s.Status == SubscriptionStatus.Pending)
                .OrderByDescending(s => s.CreatedAt)
                .FirstOrDefaultAsync();

            if (subscription != null)
            {
                var now = DateTime.UtcNow;
                subscription.Status = SubscriptionStatus.Active;
                subscription.StartDate = now;
                subscription.EndDate = now.AddMonths(1);
                subscription.IyzicoPaymentId = result.PaymentId;
                subscription.UpdatedAt = now;

                await _context.SaveChangesAsync();

                Console.WriteLine($"[Payment] Subscription activated for user {result.UserId.Value}");
            }
            else
            {
                Console.WriteLine($"[Payment] No pending subscription found for user {result.UserId.Value}");
            }
        }
        else
        {
            Console.WriteLine($"[Payment] Could not extract user ID from payment result");
        }

        Console.WriteLine("[Payment] Payment successful, redirecting to frontend");
        return Redirect($"{frontendUrl}/payment/callback?status=success");
    }

    /// <summary>
    /// API endpoint for frontend to verify payment (used for AJAX calls)
    /// </summary>
    [HttpPost("callback")]
    public async Task<IActionResult> PaymentCallback([FromBody] PaymentCallbackRequest request)
    {
        if (string.IsNullOrEmpty(request.Token))
        {
            return BadRequest(new PaymentCallbackResponse
            {
                Success = false,
                Message = "Token is required"
            });
        }

        var result = await _paymentService.RetrieveCheckoutResultAsync(request.Token);

        if (!result.Success)
        {
            return Ok(new PaymentCallbackResponse
            {
                Success = false,
                Status = result.Status,
                Message = result.ErrorMessage,
                RedirectUrl = "/checkout?error=payment_failed"
            });
        }

        return Ok(new PaymentCallbackResponse
        {
            Success = true,
            Status = "SUCCESS",
            Message = "Payment successful",
            RedirectUrl = "/dashboard"
        });
    }

    [HttpGet("subscription-status")]
    [Authorize]
    public async Task<IActionResult> GetSubscriptionStatus()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("UserId")?.Value;

        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new { error = "Invalid user token" });
        }

        var subscription = await _context.Subscriptions
            .Where(s => s.UserId == userId)
            .OrderByDescending(s => s.CreatedAt)
            .FirstOrDefaultAsync();

        if (subscription == null)
        {
            return Ok(new SubscriptionStatusResponse
            {
                Active = false,
                Status = "NO_SUBSCRIPTION"
            });
        }

        return Ok(new SubscriptionStatusResponse
        {
            Active = subscription.Status == SubscriptionStatus.Active,
            PlanType = subscription.PlanType.ToString(),
            StartDate = subscription.StartDate,
            EndDate = subscription.EndDate,
            Status = subscription.Status.ToString()
        });
    }

    [HttpPost("cancel")]
    [Authorize]
    public async Task<IActionResult> CancelSubscription()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("UserId")?.Value;

        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new { error = "Invalid user token" });
        }

        var subscription = await _context.Subscriptions
            .Where(s => s.UserId == userId && s.Status == SubscriptionStatus.Active)
            .FirstOrDefaultAsync();

        if (subscription == null)
        {
            return NotFound(new { error = "No active subscription found" });
        }

        // Cancel with iyzico if there's a reference code
        if (!string.IsNullOrEmpty(subscription.IyzicoSubscriptionReferenceCode))
        {
            await _paymentService.CancelSubscriptionAsync(subscription.IyzicoSubscriptionReferenceCode);
        }

        // Update local subscription status
        subscription.Status = SubscriptionStatus.Cancelled;
        subscription.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(new { message = "Subscription cancelled successfully" });
    }

    [HttpPost("webhook")]
    public async Task<IActionResult> IyzicoWebhook()
    {
        // Read the webhook payload
        using var reader = new StreamReader(Request.Body);
        var payload = await reader.ReadToEndAsync();

        // Log webhook for debugging
        Console.WriteLine($"[Iyzico Webhook] Received: {payload}");

        // TODO: Implement webhook signature verification
        // TODO: Parse and handle different webhook events:
        // - subscription.created
        // - subscription.updated
        // - subscription.cancelled
        // - payment.success
        // - payment.failure

        return Ok(new { received = true });
    }
}
