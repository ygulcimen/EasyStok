using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using StokSync.Core.Configuration;
using StokSync.Core.DTOs;
using StokSync.Core.Interfaces;

namespace StokSync.Infrastructure.Services;

public class TrendyolService : ITrendyolService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<TrendyolService> _logger;
    private readonly TrendyolSettings _settings;

    public TrendyolService(
        IHttpClientFactory httpClientFactory,
        ILogger<TrendyolService> logger,
        IOptions<ExternalAPISettings> settings)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
        _settings = settings.Value.Trendyol;
    }

    private HttpClient CreateClient(string apiKey, string apiSecret)
    {
        var client = _httpClientFactory.CreateClient();

        // Trendyol uses Basic Authentication with apiKey:apiSecret
        var credentials = Convert.ToBase64String(Encoding.ASCII.GetBytes($"{apiKey}:{apiSecret}"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", credentials);

        // Add browser-like headers to bypass Cloudflare protection
        client.DefaultRequestHeaders.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
        client.DefaultRequestHeaders.Add("Accept", "application/json, text/plain, */*");
        client.DefaultRequestHeaders.Add("Accept-Language", "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7");
        // Accept-Encoding is handled automatically by HttpClientHandler with AutomaticDecompression

        return client;
    }

    public async Task<List<TrendyolProduct>> GetProductsAsync(string apiKey, string apiSecret, string supplierId)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret);
            var allProducts = new List<TrendyolProduct>();
            int page = 0;
            int size = 200; // Max page size for Trendyol
            bool hasMore = true;

            while (hasMore)
            {
                var url = $"{_settings.BaseUrl}/{supplierId}/products?page={page}&size={size}";
                var response = await client.GetAsync(url);

                if (!response.IsSuccessStatusCode)
                {
                    var error = await response.Content.ReadAsStringAsync();
                    _logger.LogError($"Trendyol GetProducts failed: {response.StatusCode} - {error}");
                    throw new HttpRequestException($"Trendyol API error: {response.StatusCode}");
                }

                var json = await response.Content.ReadAsStringAsync();
                var result = JsonSerializer.Deserialize<TrendyolProductResponse>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (result?.Content != null && result.Content.Any())
                {
                    allProducts.AddRange(result.Content);
                    page++;
                    hasMore = page < result.TotalPages;
                }
                else
                {
                    hasMore = false;
                }
            }

            _logger.LogInformation($"Fetched {allProducts.Count} products from Trendyol");
            return allProducts;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching products from Trendyol");
            throw;
        }
    }

    public async Task<bool> UpdateStockAsync(string apiKey, string apiSecret, string supplierId, List<TrendyolStockItem> items)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret);
            var url = $"{_settings.BaseUrl}/{supplierId}/v2/products/price-and-inventory";

            var request = new TrendyolUpdateStockRequest
            {
                Items = items
            };

            var json = JsonSerializer.Serialize(request, new JsonSerializerOptions
            {
                PropertyNamingPolicy = JsonNamingPolicy.CamelCase
            });

            var content = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await client.PostAsync(url, content);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync();
                _logger.LogError($"Trendyol UpdateStock failed: {response.StatusCode} - {error}");
                return false;
            }

            _logger.LogInformation($"Updated stock for {items.Count} items on Trendyol");
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating stock on Trendyol");
            return false;
        }
    }

    // ============================================
    // ORDER MANAGEMENT - ESSENTIAL SERVICES ONLY
    // ============================================

    public async Task<TrendyolShipmentPackagesResponse> GetShipmentPackagesAsync(
        string apiKey,
        string apiSecret,
        string supplierId,
        TrendyolOrderFilterRequest filter)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret);

            // Build query string with filters
            var queryParams = new List<string>
            {
                $"page={filter.Page}",
                $"size={filter.Size}",
                "orderByField=PackageLastModifiedDate",
                "orderByDirection=DESC"
            };

            if (filter.StartDate.HasValue)
            {
                var timestamp = new DateTimeOffset(filter.StartDate.Value).ToUnixTimeMilliseconds();
                queryParams.Add($"startDate={timestamp}");
            }

            if (filter.EndDate.HasValue)
            {
                var timestamp = new DateTimeOffset(filter.EndDate.Value).ToUnixTimeMilliseconds();
                queryParams.Add($"endDate={timestamp}");
            }

            if (!string.IsNullOrEmpty(filter.Status))
                queryParams.Add($"status={filter.Status}");

            if (!string.IsNullOrEmpty(filter.OrderNumber))
                queryParams.Add($"orderNumber={filter.OrderNumber}");

            var url = $"{_settings.OrderBaseUrl}/{supplierId}/orders?{string.Join("&", queryParams)}";
            var response = await client.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync();
                _logger.LogError($"Trendyol GetShipmentPackages failed: {response.StatusCode} - {error}");
                return new TrendyolShipmentPackagesResponse();
            }

            var json = await response.Content.ReadAsStringAsync();
            var result = JsonSerializer.Deserialize<TrendyolShipmentPackagesResponse>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            _logger.LogInformation($"Fetched {result?.Content?.Count ?? 0} shipment packages from Trendyol");
            return result ?? new TrendyolShipmentPackagesResponse();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching shipment packages from Trendyol");
            throw;
        }
    }

    public async Task<TrendyolUpdatePackageResponse> UpdatePackageStatusAsync(
        string apiKey,
        string apiSecret,
        string supplierId,
        long packageId,
        TrendyolUpdatePackageRequest request)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret);
            var url = $"{_settings.OrderBaseUrl}/{supplierId}/shipment-packages/{packageId}";

            var json = JsonSerializer.Serialize(request, new JsonSerializerOptions
            {
                PropertyNamingPolicy = JsonNamingPolicy.CamelCase
            });

            var content = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await client.PutAsync(url, content);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync();
                _logger.LogError($"Trendyol UpdatePackageStatus failed: {response.StatusCode} - {error}");
                return new TrendyolUpdatePackageResponse
                {
                    Success = false,
                    Message = $"Failed to update package status: {error}"
                };
            }

            _logger.LogInformation($"Updated package {packageId} to status {request.Status}");
            return new TrendyolUpdatePackageResponse
            {
                Success = true,
                Message = $"Package status updated to {request.Status}"
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating package status on Trendyol");
            return new TrendyolUpdatePackageResponse
            {
                Success = false,
                Message = ex.Message
            };
        }
    }
}
