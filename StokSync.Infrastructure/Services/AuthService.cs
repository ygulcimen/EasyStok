using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;
using BCrypt.Net;

namespace StokSync.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IEmailService _emailService;

    public AuthService(ApplicationDbContext context, IConfiguration configuration, IEmailService emailService)
    {
        _context = context;
        _configuration = configuration;
        _emailService = emailService;
    }

    public async Task<(bool Success, string Token, User? User, string Error)> RegisterAsync(
        string email,
        string password,
        string firstName,
        string lastName,
        string? phoneNumber = null,
        string? companyName = null,
        string? taxNumber = null,
        string? taxOffice = null,
        bool kvkkConsent = false,
        bool termsConsent = false,
        bool marketingConsent = false,
        string? ipAddress = null,
        string? planType = null)
    {
        // Validate required consents
        if (!kvkkConsent)
        {
            return (false, string.Empty, null, "KVKK consent is required");
        }

        if (!termsConsent)
        {
            return (false, string.Empty, null, "Terms of Service acceptance is required");
        }

        // Check if user already exists
        var existingUser = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (existingUser != null)
        {
            return (false, string.Empty, null, "User with this email already exists");
        }

        // Hash password
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(password);

        var now = DateTime.UtcNow;

        // Generate email verification token
        var verificationToken = GenerateSecureToken();

        // Create user
        var user = new User
        {
            Email = email,
            PasswordHash = passwordHash,
            FirstName = firstName,
            LastName = lastName,
            PhoneNumber = phoneNumber,
            CompanyName = companyName,
            TaxNumber = taxNumber,
            TaxOffice = taxOffice,
            IsEmailVerified = false,
            EmailVerificationToken = verificationToken,
            EmailVerificationTokenExpiry = now.AddHours(24), // 24 hour expiry

            // KVKK Consent Tracking
            KvkkConsentAccepted = kvkkConsent,
            KvkkConsentAcceptedAt = now,
            KvkkConsentIpAddress = ipAddress,

            // Terms Consent Tracking
            TermsAccepted = termsConsent,
            TermsAcceptedAt = now,
            TermsAcceptedIpAddress = ipAddress,

            // Marketing Consent Tracking
            MarketingConsent = marketingConsent,
            MarketingConsentAt = marketingConsent ? now : null,

            CreatedAt = now,
            UpdatedAt = now
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        // Send verification email
        var frontendUrl = _configuration["FrontendUrl"] ?? "http://localhost:5173";
        var verificationLink = $"{frontendUrl}/verify-email?token={verificationToken}";

        try
        {
            await _emailService.SendEmailVerificationAsync(email, firstName, verificationLink);
            Console.WriteLine($"[Auth] Verification email sent to {email}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Auth] Failed to send verification email: {ex.Message}");
            // Don't fail registration if email fails - user can resend
        }

        // Parse plan type and create subscription
        var subscriptionPlanType = planType?.ToLower() switch
        {
            "pro" => SubscriptionPlanType.Pro,
            _ => SubscriptionPlanType.Temel
        };

        var subscription = new Subscription
        {
            UserId = user.Id,
            PlanType = subscriptionPlanType,
            Status = SubscriptionStatus.Pending, // Pending until payment is completed
            StartDate = now,
            EndDate = now, // Will be set after successful payment
            CreatedAt = now,
            UpdatedAt = now
        };

        _context.Subscriptions.Add(subscription);
        await _context.SaveChangesAsync();

        // Generate JWT token
        var token = GenerateJwtToken(user);

        return (true, token, user, string.Empty);
    }

    public async Task<(bool Success, string Token, User? User, string Error)> LoginAsync(string email, string password)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user == null)
        {
            return (false, string.Empty, null, "Invalid email or password");
        }

        // Verify password
        bool isPasswordValid = BCrypt.Net.BCrypt.Verify(password, user.PasswordHash);

        if (!isPasswordValid)
        {
            return (false, string.Empty, null, "Invalid email or password");
        }

        // For MVP, we can skip email verification check
        // if (!user.IsEmailVerified)
        // {
        //     return (false, string.Empty, null, "Please verify your email first");
        // }

        // Generate JWT token
        var token = GenerateJwtToken(user);

        return (true, token, user, string.Empty);
    }

    public async Task<bool> VerifyEmailAsync(string token)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u =>
            u.EmailVerificationToken == token &&
            u.EmailVerificationTokenExpiry > DateTime.UtcNow);

        if (user == null)
        {
            return false;
        }

        user.IsEmailVerified = true;
        user.EmailVerificationToken = null;
        user.EmailVerificationTokenExpiry = null;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        // Send welcome email
        try
        {
            await _emailService.SendWelcomeEmailAsync(user.Email, user.FirstName);
            Console.WriteLine($"[Auth] Welcome email sent to {user.Email}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Auth] Failed to send welcome email: {ex.Message}");
        }

        return true;
    }

    public async Task<bool> ForgotPasswordAsync(string email)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user == null)
        {
            // Don't reveal if user exists or not (security best practice)
            return true;
        }

        // Generate password reset token
        var resetToken = GenerateSecureToken();
        user.PasswordResetToken = resetToken;
        user.PasswordResetTokenExpiry = DateTime.UtcNow.AddHours(1); // 1 hour expiry
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        // Send password reset email
        var frontendUrl = _configuration["FrontendUrl"] ?? "http://localhost:5173";
        var resetLink = $"{frontendUrl}/reset-password?token={resetToken}";

        try
        {
            await _emailService.SendPasswordResetAsync(user.Email, user.FirstName, resetLink);
            Console.WriteLine($"[Auth] Password reset email sent to {user.Email}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Auth] Failed to send password reset email: {ex.Message}");
        }

        return true;
    }

    public async Task<bool> ResetPasswordAsync(string token, string newPassword)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u =>
            u.PasswordResetToken == token &&
            u.PasswordResetTokenExpiry > DateTime.UtcNow);

        if (user == null)
        {
            return false;
        }

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(newPassword);
        user.PasswordResetToken = null;
        user.PasswordResetTokenExpiry = null;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<bool> ResendVerificationEmailAsync(string email)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user == null || user.IsEmailVerified)
        {
            // Don't reveal if user exists or is already verified
            return true;
        }

        // Generate new verification token
        var verificationToken = GenerateSecureToken();
        user.EmailVerificationToken = verificationToken;
        user.EmailVerificationTokenExpiry = DateTime.UtcNow.AddHours(24);
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        // Send verification email
        var frontendUrl = _configuration["FrontendUrl"] ?? "http://localhost:5173";
        var verificationLink = $"{frontendUrl}/verify-email?token={verificationToken}";

        try
        {
            await _emailService.SendEmailVerificationAsync(user.Email, user.FirstName, verificationLink);
            Console.WriteLine($"[Auth] Verification email resent to {user.Email}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Auth] Failed to resend verification email: {ex.Message}");
        }

        return true;
    }

    private static string GenerateSecureToken()
    {
        var randomBytes = new byte[32];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomBytes);
        return Convert.ToBase64String(randomBytes).Replace("+", "-").Replace("/", "_").Replace("=", "");
    }

    public string GenerateJwtToken(User user)
    {
        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secretKey = jwtSettings["SecretKey"]!;
        var issuer = jwtSettings["Issuer"]!;
        var audience = jwtSettings["Audience"]!;
        var expiryMinutes = int.Parse(jwtSettings["ExpiryInMinutes"]!);

        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Name, $"{user.FirstName} {user.LastName}"),
            new Claim("UserId", user.Id.ToString())
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(expiryMinutes),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
