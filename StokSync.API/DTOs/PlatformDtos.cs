using System.Text.Json.Serialization;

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
    [JsonPropertyName("apiKey")]
    public string ApiKey { get; set; } = string.Empty;

    [JsonPropertyName("apiSecret")]
    public string ApiSecret { get; set; } = string.Empty;

    [JsonPropertyName("supplierId")]
    public string SupplierId { get; set; } = string.Empty;
}

public class ConnectHepsiburadaRequest
{
    [JsonPropertyName("username")]
    public string Username { get; set; } = string.Empty;

    [JsonPropertyName("password")]
    public string Password { get; set; } = string.Empty;

    [JsonPropertyName("merchantId")]
    public string MerchantId { get; set; } = string.Empty;

    [JsonPropertyName("userAgent")]
    public string UserAgent { get; set; } = string.Empty;
}
