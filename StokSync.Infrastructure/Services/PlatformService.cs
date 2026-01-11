using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

public class PlatformService : IPlatformService
{
    private readonly ApplicationDbContext _context;
    private readonly IDataProtector _dataProtector;
    private readonly ITrendyolService _trendyolService;
    private readonly IHepsiburadaService _hepsiburadaService;

    public PlatformService(
        ApplicationDbContext context,
        IDataProtectionProvider dataProtectionProvider,
        ITrendyolService trendyolService,
        IHepsiburadaService hepsiburadaService)
    {
        _context = context;
        _dataProtector = dataProtectionProvider.CreateProtector("PlatformCredentials");
        _trendyolService = trendyolService;
        _hepsiburadaService = hepsiburadaService;
    }

    public async Task<List<PlatformConnection>> GetAllConnectionsAsync(int userId)
    {
        return await _context.PlatformConnections
            .Where(pc => pc.UserId == userId)
            .OrderByDescending(pc => pc.CreatedAt)
            .ToListAsync();
    }

    public async Task<PlatformConnection?> GetConnectionByIdAsync(int connectionId, int userId)
    {
        return await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == connectionId && pc.UserId == userId);
    }

    public async Task<PlatformConnection?> ConnectTrendyolAsync(int userId, string apiKey, string apiSecret, string supplierId)
    {
        // Check if any connection already exists (active or inactive)
        var existingConnection = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.UserId == userId && pc.PlatformType == PlatformType.Trendyol);

        if (existingConnection != null && existingConnection.IsActive)
        {
            throw new InvalidOperationException("Trendyol connection already exists. Please disconnect first.");
        }

        // Encrypt credentials
        var encryptedApiKey = _dataProtector.Protect(apiKey);
        var encryptedApiSecret = _dataProtector.Protect(apiSecret);
        var encryptedSupplierId = _dataProtector.Protect(supplierId);

        if (existingConnection != null)
        {
            // Reactivate and update existing inactive connection
            existingConnection.AccessToken = encryptedApiKey;
            existingConnection.RefreshToken = encryptedApiSecret + "|" + encryptedSupplierId;
            existingConnection.IsActive = true;
            existingConnection.CreatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return existingConnection;
        }

        // Create new connection if none exists
        var connection = new PlatformConnection
        {
            UserId = userId,
            PlatformType = PlatformType.Trendyol,
            AccessToken = encryptedApiKey,
            RefreshToken = encryptedApiSecret + "|" + encryptedSupplierId,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _context.PlatformConnections.Add(connection);
        await _context.SaveChangesAsync();

        // TODO: Test actual API connection in Week 2

        return connection;
    }

    public async Task<PlatformConnection?> ConnectHepsiburadaAsync(int userId, string username, string password, string merchantId, string userAgent = "")
    {
        // Check if any connection already exists (active or inactive)
        var existingConnection = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.UserId == userId && pc.PlatformType == PlatformType.Hepsiburada);

        if (existingConnection != null && existingConnection.IsActive)
        {
            throw new InvalidOperationException("Hepsiburada connection already exists. Please disconnect first.");
        }

        // TEST CONNECTION BEFORE SAVING - verify credentials work
        var testResult = await _hepsiburadaService.TestConnectionAsync(username, password, merchantId, userAgent);
        if (!testResult)
        {
            throw new InvalidOperationException("Hepsiburada bağlantısı başarısız. Lütfen bilgilerinizi kontrol edin.");
        }

        // Encrypt credentials
        var encryptedUsername = _dataProtector.Protect(username);
        var encryptedPassword = _dataProtector.Protect(password);
        var encryptedMerchantId = _dataProtector.Protect(merchantId);
        var encryptedUserAgent = _dataProtector.Protect(userAgent);

        if (existingConnection != null)
        {
            // Reactivate and update existing inactive connection
            // Use ::: as delimiter (safe, won't appear in Base64)
            // Format: username:::password:::userAgent
            existingConnection.AccessToken = encryptedUsername + ":::" + encryptedPassword + ":::" + encryptedUserAgent;
            existingConnection.RefreshToken = encryptedMerchantId;
            existingConnection.IsActive = true;
            existingConnection.CreatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return existingConnection;
        }

        // Create new connection if none exists
        var connection = new PlatformConnection
        {
            UserId = userId,
            PlatformType = PlatformType.Hepsiburada,
            // Use ::: as delimiter (safe, won't appear in Base64)
            // Format: username:::password:::userAgent
            AccessToken = encryptedUsername + ":::" + encryptedPassword + ":::" + encryptedUserAgent,
            RefreshToken = encryptedMerchantId,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _context.PlatformConnections.Add(connection);
        await _context.SaveChangesAsync();

        return connection;
    }

    public async Task<bool> DisconnectPlatformAsync(int connectionId, int userId)
    {
        var connection = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == connectionId && pc.UserId == userId);

        if (connection == null)
        {
            return false;
        }

        // Delete all related orders and their items
        var orders = await _context.Orders
            .Include(o => o.OrderItems)
            .Where(o => o.PlatformConnectionId == connectionId)
            .ToListAsync();

        foreach (var order in orders)
        {
            _context.OrderItems.RemoveRange(order.OrderItems);
        }
        _context.Orders.RemoveRange(orders);

        // Delete processed orders
        var processedOrders = await _context.ProcessedOrders
            .Where(po => po.PlatformConnectionId == connectionId)
            .ToListAsync();
        _context.ProcessedOrders.RemoveRange(processedOrders);

        // Delete product mappings - Products are NEVER deleted, only mappings
        var mappings = await _context.ProductMappings
            .Where(pm => pm.PlatformConnectionId == connectionId)
            .ToListAsync();
        _context.ProductMappings.RemoveRange(mappings);

        // Delete the platform connection
        _context.PlatformConnections.Remove(connection);
        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<bool> TestConnectionAsync(int connectionId, int userId)
    {
        var connection = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == connectionId && pc.UserId == userId);

        if (connection == null)
        {
            return false;
        }

        // TODO: Implement actual API test in Week 2
        // For now, just return true if connection exists and is active

        return connection.IsActive;
    }

    public Task<Dictionary<string, string>> GetDecryptedCredentialsAsync(PlatformConnection connection)
    {
        var credentials = new Dictionary<string, string>();

        if (connection.PlatformType == PlatformType.Trendyol)
        {
            try
            {
                credentials["ApiKey"] = _dataProtector.Unprotect(connection.AccessToken);
                var parts = connection.RefreshToken?.Split('|') ?? Array.Empty<string>();
                if (parts.Length == 2)
                {
                    credentials["ApiSecret"] = _dataProtector.Unprotect(parts[0]);
                    credentials["SupplierId"] = _dataProtector.Unprotect(parts[1]);
                }
            }
            catch (Exception ex)
            {
                // Decryption failed - credentials were encrypted with different keys
                // This can happen after app restart or key rotation
                throw new InvalidOperationException(
                    "Platform kimlik bilgileri çözülemedi. Lütfen platformu yeniden bağlayın.", ex);
            }
        }
        else if (connection.PlatformType == PlatformType.Hepsiburada)
        {
            // Support both ::: (new) and | (old) delimiters
            string[] parts;
            if (connection.AccessToken?.Contains(":::") == true)
            {
                parts = connection.AccessToken.Split(new[] { ":::" }, StringSplitOptions.None);
            }
            else
            {
                parts = connection.AccessToken?.Split('|') ?? Array.Empty<string>();
            }

            if (parts.Length >= 2)
            {
                credentials["Username"] = _dataProtector.Unprotect(parts[0]);
                credentials["Password"] = _dataProtector.Unprotect(parts[1]);
            }
            if (parts.Length >= 3)
            {
                credentials["UserAgent"] = _dataProtector.Unprotect(parts[2]);
            }
            if (!string.IsNullOrEmpty(connection.RefreshToken))
            {
                credentials["MerchantId"] = _dataProtector.Unprotect(connection.RefreshToken);
            }
        }

        return Task.FromResult(credentials);
    }

    public async Task UpdateLastSyncTimeAsync(int connectionId)
    {
        var connection = await _context.PlatformConnections.FindAsync(connectionId);
        if (connection != null)
        {
            connection.LastSyncAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }
    }
}
