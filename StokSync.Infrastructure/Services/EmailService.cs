using Microsoft.Extensions.Options;
using Resend;
using StokSync.Core.Interfaces;
using StokSync.Core.Settings;

namespace StokSync.Infrastructure.Services;

public class EmailService : IEmailService
{
    private readonly EmailSettings _settings;
    private readonly IResend _resend;

    public EmailService(IOptions<EmailSettings> settings, IResend resend)
    {
        _settings = settings.Value;
        _resend = resend;
    }

    public async Task<bool> SendEmailVerificationAsync(string toEmail, string firstName, string verificationLink)
    {
        try
        {
            var htmlContent = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }}
        .container {{ max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }}
        .header {{ background: linear-gradient(135deg, #22c55e 0%, #10b981 100%); padding: 40px 30px; text-align: center; }}
        .header h1 {{ color: white; margin: 0; font-size: 28px; }}
        .content {{ padding: 40px 30px; }}
        .content h2 {{ color: #1e293b; margin-top: 0; }}
        .content p {{ color: #64748b; line-height: 1.6; }}
        .button {{ display: inline-block; background: linear-gradient(135deg, #22c55e 0%, #10b981 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; margin: 20px 0; }}
        .footer {{ background: #f1f5f9; padding: 20px 30px; text-align: center; color: #94a3b8; font-size: 12px; }}
        .code {{ background: #f1f5f9; padding: 15px 25px; border-radius: 8px; font-size: 24px; font-weight: bold; letter-spacing: 4px; color: #22c55e; display: inline-block; margin: 20px 0; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>EasyStok</h1>
        </div>
        <div class='content'>
            <h2>Merhaba {firstName}!</h2>
            <p>EasyStok'a hosgeldiniz! Hesabinizi aktive etmek icin asagidaki butona tiklayin.</p>
            <div style='text-align: center;'>
                <a href='{verificationLink}' class='button'>E-postami Dogrula</a>
            </div>
            <p style='font-size: 14px; color: #94a3b8;'>Buton calismiyorsa, asagidaki linki tarayiciniza kopyalayin:</p>
            <p style='font-size: 12px; word-break: break-all; color: #64748b;'>{verificationLink}</p>
            <p style='font-size: 14px; color: #94a3b8;'>Bu link 24 saat gecerlidir.</p>
        </div>
        <div class='footer'>
            <p>Bu e-postayi siz talep etmediyseniz, guvenlice silebilirsiniz.</p>
            <p>&copy; 2025 EasyStok. Tum haklari saklidir.</p>
        </div>
    </div>
</body>
</html>";

            var message = new EmailMessage
            {
                From = $"{_settings.FromName} <{_settings.FromEmail}>",
                To = toEmail,
                Subject = "EasyStok - E-posta Dogrulama",
                HtmlBody = htmlContent
            };

            var response = await _resend.EmailSendAsync(message);
            Console.WriteLine($"[Email] Verification email sent to {toEmail}");
            return true;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Email] Failed to send verification email: {ex.Message}");
            return false;
        }
    }

    public async Task<bool> SendWelcomeEmailAsync(string toEmail, string firstName)
    {
        try
        {
            var htmlContent = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }}
        .container {{ max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }}
        .header {{ background: linear-gradient(135deg, #22c55e 0%, #10b981 100%); padding: 40px 30px; text-align: center; }}
        .header h1 {{ color: white; margin: 0; font-size: 28px; }}
        .content {{ padding: 40px 30px; }}
        .content h2 {{ color: #1e293b; margin-top: 0; }}
        .content p {{ color: #64748b; line-height: 1.6; }}
        .feature {{ background: #f1f5f9; padding: 15px 20px; border-radius: 8px; margin: 10px 0; }}
        .feature-title {{ color: #22c55e; font-weight: 600; margin-bottom: 5px; }}
        .footer {{ background: #f1f5f9; padding: 20px 30px; text-align: center; color: #94a3b8; font-size: 12px; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>Hosgeldiniz!</h1>
        </div>
        <div class='content'>
            <h2>Merhaba {firstName}!</h2>
            <p>E-posta adresiniz basariyla dogrulandi. Artik EasyStok'un tum ozelliklerini kullanabilirsiniz.</p>

            <div class='feature'>
                <div class='feature-title'>Stok Yonetimi</div>
                <p style='margin: 0; font-size: 14px;'>Tum pazaryerlerindeki stoklarinizi tek yerden yonetin.</p>
            </div>

            <div class='feature'>
                <div class='feature-title'>Otomatik Senkronizasyon</div>
                <p style='margin: 0; font-size: 14px;'>Stok degisiklikleri aninda tum platformlara yansir.</p>
            </div>

            <div class='feature'>
                <div class='feature-title'>WhatsApp Bildirimleri</div>
                <p style='margin: 0; font-size: 14px;'>Onemli gelismelerden aninda haberdar olun.</p>
            </div>
        </div>
        <div class='footer'>
            <p>Sorulariniz mi var? destek@easystok.com.tr adresinden bize ulasin.</p>
            <p>&copy; 2025 EasyStok. Tum haklari saklidir.</p>
        </div>
    </div>
</body>
</html>";

            var message = new EmailMessage
            {
                From = $"{_settings.FromName} <{_settings.FromEmail}>",
                To = toEmail,
                Subject = "EasyStok'a Hosgeldiniz!",
                HtmlBody = htmlContent
            };

            var response = await _resend.EmailSendAsync(message);
            Console.WriteLine($"[Email] Welcome email sent to {toEmail}");
            return true;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Email] Failed to send welcome email: {ex.Message}");
            return false;
        }
    }

    public async Task<bool> SendPasswordResetAsync(string toEmail, string firstName, string resetLink)
    {
        try
        {
            var htmlContent = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }}
        .container {{ max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }}
        .header {{ background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 40px 30px; text-align: center; }}
        .header h1 {{ color: white; margin: 0; font-size: 28px; }}
        .content {{ padding: 40px 30px; }}
        .content h2 {{ color: #1e293b; margin-top: 0; }}
        .content p {{ color: #64748b; line-height: 1.6; }}
        .button {{ display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; margin: 20px 0; }}
        .footer {{ background: #f1f5f9; padding: 20px 30px; text-align: center; color: #94a3b8; font-size: 12px; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>Sifre Sifirlama</h1>
        </div>
        <div class='content'>
            <h2>Merhaba {firstName}!</h2>
            <p>Sifrenizi sifirlamak icin bir talep aldik. Asagidaki butona tiklayarak yeni sifrenizi belirleyebilirsiniz.</p>
            <div style='text-align: center;'>
                <a href='{resetLink}' class='button'>Sifremi Sifirla</a>
            </div>
            <p style='font-size: 14px; color: #94a3b8;'>Bu link 1 saat gecerlidir.</p>
            <p style='font-size: 14px; color: #ef4444;'><strong>Bu istegi siz yapmadiysiniz:</strong> Bu e-postayi guvenlice silebilirsiniz. Hesabiniz guvendedir.</p>
        </div>
        <div class='footer'>
            <p>&copy; 2025 EasyStok. Tum haklari saklidir.</p>
        </div>
    </div>
</body>
</html>";

            var message = new EmailMessage
            {
                From = $"{_settings.FromName} <{_settings.FromEmail}>",
                To = toEmail,
                Subject = "EasyStok - Sifre Sifirlama",
                HtmlBody = htmlContent
            };

            var response = await _resend.EmailSendAsync(message);
            Console.WriteLine($"[Email] Password reset email sent to {toEmail}");
            return true;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Email] Failed to send password reset email: {ex.Message}");
            return false;
        }
    }
}
