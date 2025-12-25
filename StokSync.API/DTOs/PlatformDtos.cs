namespace StokSync.API.DTOs;

public class PlatformConnectionResponse
{
    public int Id { get; set; }
    public string PlatformType { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public DateTime? LastSyncAt { get; set; }
    public DateTime? LastOrderFetchAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class ConnectTrendyolRequest
{
    public string ApiKey { get; set; } = string.Empty;
    public string ApiSecret { get; set; } = string.Empty;
    public string SupplierId { get; set; } = string.Empty;
}

public class ConnectHepsiburadaRequest
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string MerchantId { get; set; } = string.Empty;
}
