using StokSync.Core.Entities;
using StokSync.Core.Enums;

namespace StokSync.Core.Interfaces;

public interface IPlatformService
{
    Task<List<PlatformConnection>> GetAllConnectionsAsync(int userId);
    Task<PlatformConnection?> GetConnectionByIdAsync(int connectionId, int userId);
    Task<PlatformConnection?> ConnectTrendyolAsync(int userId, string apiKey, string apiSecret, string supplierId);
    Task<PlatformConnection?> ConnectHepsiburadaAsync(int userId, string username, string password, string merchantId, string userAgent = "");
    Task<bool> DisconnectPlatformAsync(int connectionId, int userId);
    Task<bool> TestConnectionAsync(int connectionId, int userId);
    Task<Dictionary<string, string>> GetDecryptedCredentialsAsync(PlatformConnection connection);
    Task UpdateLastSyncTimeAsync(int connectionId);
}
