using StokSync.Core.Entities;

namespace StokSync.Core.Interfaces;

public interface IAuthService
{
    Task<(bool Success, string Token, User? User, string Error)> RegisterAsync(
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
        string? planType = null);

    Task<(bool Success, string Token, User? User, string Error)> LoginAsync(string email, string password);

    Task<bool> VerifyEmailAsync(string token);

    Task<bool> ForgotPasswordAsync(string email);

    Task<bool> ResetPasswordAsync(string token, string newPassword);

    Task<bool> ResendVerificationEmailAsync(string email);

    string GenerateJwtToken(User user);
}
