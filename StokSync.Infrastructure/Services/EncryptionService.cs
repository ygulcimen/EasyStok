using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;
using StokSync.Core.Interfaces;

namespace StokSync.Infrastructure.Services;

public class EncryptionService : IEncryptionService
{
    private readonly byte[] _key;
    private readonly byte[] _iv;

    public EncryptionService(IConfiguration configuration)
    {
        // Get encryption settings from configuration (environment variables recommended)
        var keyString = configuration["Encryption:Key"] ?? throw new InvalidOperationException("Encryption key not configured");
        var ivString = configuration["Encryption:IV"] ?? throw new InvalidOperationException("Encryption IV not configured");

        try
        {
            _key = Convert.FromBase64String(keyString);
            _iv = Convert.FromBase64String(ivString);

            // Validate key and IV sizes for AES-256
            if (_key.Length != 32) // 256 bits = 32 bytes
                throw new InvalidOperationException("Encryption key must be 256 bits (32 bytes)");

            if (_iv.Length != 16) // AES block size is always 128 bits (16 bytes)
                throw new InvalidOperationException("Encryption IV must be 128 bits (16 bytes)");
        }
        catch (FormatException)
        {
            throw new InvalidOperationException("Encryption key or IV is not a valid Base64 string");
        }
    }

    public string Encrypt(string plainText)
    {
        if (string.IsNullOrEmpty(plainText))
            return plainText;

        using var aes = Aes.Create();
        aes.Key = _key;
        aes.IV = _iv;
        aes.Mode = CipherMode.CBC;
        aes.Padding = PaddingMode.PKCS7;

        using var encryptor = aes.CreateEncryptor();
        using var msEncrypt = new MemoryStream();
        using (var csEncrypt = new CryptoStream(msEncrypt, encryptor, CryptoStreamMode.Write))
        using (var swEncrypt = new StreamWriter(csEncrypt))
        {
            swEncrypt.Write(plainText);
        }

        return Convert.ToBase64String(msEncrypt.ToArray());
    }

    public string Decrypt(string cipherText)
    {
        if (string.IsNullOrEmpty(cipherText))
            return cipherText;

        try
        {
            var cipherBytes = Convert.FromBase64String(cipherText);

            using var aes = Aes.Create();
            aes.Key = _key;
            aes.IV = _iv;
            aes.Mode = CipherMode.CBC;
            aes.Padding = PaddingMode.PKCS7;

            using var decryptor = aes.CreateDecryptor();
            using var msDecrypt = new MemoryStream(cipherBytes);
            using var csDecrypt = new CryptoStream(msDecrypt, decryptor, CryptoStreamMode.Read);
            using var srDecrypt = new StreamReader(csDecrypt);

            return srDecrypt.ReadToEnd();
        }
        catch (Exception ex)
        {
            throw new InvalidOperationException("Failed to decrypt data. The encryption key or data may be corrupted.", ex);
        }
    }
}
