using Microsoft.AspNetCore.Mvc;
using StokSync.Core.Interfaces;
using StokSync.API.DTOs;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        // Get IP address from HttpContext
        var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();

        var result = await _authService.RegisterAsync(
            request.Email,
            request.Password,
            request.FirstName,
            request.LastName,
            request.PhoneNumber,
            request.CompanyName,
            request.TaxNumber,
            request.TaxOffice,
            request.KvkkConsent,
            request.TermsConsent,
            request.MarketingConsent,
            ipAddress,
            request.PlanType
        );

        if (!result.Success)
        {
            return BadRequest(new { error = result.Error });
        }

        var response = new AuthResponse
        {
            Token = result.Token,
            UserId = result.User!.Id,
            Email = result.User.Email,
            FullName = $"{result.User.FirstName} {result.User.LastName}",
            FirstName = result.User.FirstName,
            LastName = result.User.LastName
        };

        return Ok(response);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var result = await _authService.LoginAsync(request.Email, request.Password);

        if (!result.Success)
        {
            return Unauthorized(new { error = result.Error });
        }

        var response = new AuthResponse
        {
            Token = result.Token,
            UserId = result.User!.Id,
            Email = result.User.Email,
            FullName = $"{result.User.FirstName} {result.User.LastName}",
            FirstName = result.User.FirstName,
            LastName = result.User.LastName
        };

        return Ok(response);
    }

    [HttpPost("verify-email")]
    public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailRequest request)
    {
        var result = await _authService.VerifyEmailAsync(request.Token);

        if (!result)
        {
            return BadRequest(new { error = "Invalid or expired verification token" });
        }

        return Ok(new { message = "Email verified successfully" });
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        await _authService.ForgotPasswordAsync(request.Email);

        // Always return success to prevent email enumeration
        return Ok(new { message = "If the email exists, a password reset link has been sent" });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
    {
        var result = await _authService.ResetPasswordAsync(request.Token, request.NewPassword);

        if (!result)
        {
            return BadRequest(new { error = "Invalid or expired reset token" });
        }

        return Ok(new { message = "Password reset successfully" });
    }

    [HttpPost("resend-verification")]
    public async Task<IActionResult> ResendVerification([FromBody] ResendVerificationRequest request)
    {
        await _authService.ResendVerificationEmailAsync(request.Email);

        // Always return success to prevent email enumeration
        return Ok(new { message = "If the email exists and is not verified, a new verification link has been sent" });
    }
}
