namespace StokSync.Core.Interfaces;

public interface IEmailService
{
    Task<bool> SendEmailVerificationAsync(string toEmail, string firstName, string verificationLink);
    Task<bool> SendWelcomeEmailAsync(string toEmail, string firstName);
    Task<bool> SendPasswordResetAsync(string toEmail, string firstName, string resetLink);
}
