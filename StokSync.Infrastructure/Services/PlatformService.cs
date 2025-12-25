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

    public async Task<PlatformConnection?> ConnectHepsiburadaAsync(int userId, string username, string password, string merchantId)
    {
        // Check if any connection already exists (active or inactive)
        var existingConnection = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.UserId == userId && pc.PlatformType == PlatformType.Hepsiburada);

        if (existingConnection != null && existingConnection.IsActive)
        {
            throw new InvalidOperationException("Hepsiburada connection already exists. Please disconnect first.");
        }

        // Encrypt credentials
        var encryptedUsername = _dataProtector.Protect(username);
        var encryptedPassword = _dataProtector.Protect(password);
        var encryptedMerchantId = _dataProtector.Protect(merchantId);

        if (existingConnection != null)
        {
            // Reactivate and update existing inactive connection
            existingConnection.AccessToken = encryptedUsername + "|" + encryptedPassword;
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
            AccessToken = encryptedUsername + "|" + encryptedPassword,
            RefreshToken = encryptedMerchantId,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _context.PlatformConnections.Add(connection);
        await _context.SaveChangesAsync();

        // TODO: Test actual API connection in Week 2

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

        // Mark as inactive instead of deleting (to preserve mappings)
        connection.IsActive = false;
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
            credentials["ApiKey"] = _dataProtector.Unprotect(connection.AccessToken);
            var parts = connection.RefreshToken?.Split('|') ?? Array.Empty<string>();
            if (parts.Length == 2)
            {
                credentials["ApiSecret"] = _dataProtector.Unprotect(parts[0]);
                credentials["SupplierId"] = _dataProtector.Unprotect(parts[1]);
            }
        }
        else if (connection.PlatformType == PlatformType.Hepsiburada)
        {
            var parts = connection.AccessToken?.Split('|') ?? Array.Empty<string>();
            if (parts.Length == 2)
            {
                credentials["Username"] = _dataProtector.Unprotect(parts[0]);
                credentials["Password"] = _dataProtector.Unprotect(parts[1]);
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
