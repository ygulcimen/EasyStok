using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace StokSync.API.Services;

public class TrendyolApiService : ITrendyolApiService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<TrendyolApiService> _logger;
    private const string BaseUrl = "https://apigw.trendyol.com";

    public TrendyolApiService(IHttpClientFactory httpClientFactory, ILogger<TrendyolApiService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    private HttpClient CreateClient(string apiKey, string apiSecret, string supplierId)
    {
        var client = _httpClientFactory.CreateClient();
        var authValue = Convert.ToBase64String(Encoding.ASCII.GetBytes($"{apiKey}:{apiSecret}"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", authValue);
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        client.DefaultRequestHeaders.Add("User-Agent", $"StokSync - {supplierId}");
        return client;
    }

    public async Task<bool> TestConnectionAsync(string apiKey, string apiSecret, string supplierId)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret, supplierId);
            var response = await client.GetAsync($"{BaseUrl}/integration/product/sellers/{supplierId}/products?page=0&size=1");
            return response.IsSuccessStatusCode;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error testing Trendyol connection");
            return false;
        }
    }

    public async Task<List<TrendyolProductDto>> GetProductsAsync(string apiKey, string apiSecret, string supplierId)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret, supplierId);

            // Trendyol uses pagination, we'll fetch first page for now
            // Removed &approved=true to fetch all products including unapproved ones
            var url = $"{BaseUrl}/integration/product/sellers/{supplierId}/products?page=0&size=50";
            var response = await client.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError($"Failed to get products from Trendyol. Status: {response.StatusCode}, Response: {errorContent}");
                return new List<TrendyolProductDto>();
            }

            var content = await response.Content.ReadAsStringAsync();
            var result = JsonSerializer.Deserialize<TrendyolProductsResponse>(content, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            return result?.Content ?? new List<TrendyolProductDto>();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching products from Trendyol");
            return new List<TrendyolProductDto>();
        }
    }

    public async Task<bool> UpdateProductStockAsync(string apiKey, string apiSecret, string supplierId, string barcode, int quantity)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret, supplierId);

            var updateRequest = new
            {
                items = new[]
                {
                    new
                    {
                        barcode = barcode,
                        quantity = quantity
                    }
                }
            };

            var json = JsonSerializer.Serialize(updateRequest);
            var content = new StringContent(json, Encoding.UTF8, "application/json");

            var url = $"{BaseUrl}/integration/inventory/sellers/{supplierId}/products/price-and-inventory";
            var response = await client.PostAsync(url, content);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError($"Failed to update stock on Trendyol. Status: {response.StatusCode}, Error: {errorContent}");
                return false;
            }

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating stock on Trendyol");
            return false;
        }
    }

    public async Task<List<TrendyolOrderDto>> GetOrdersAsync(string apiKey, string apiSecret, string supplierId, DateTime? startDate = null, DateTime? endDate = null)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret, supplierId);

            // Convert to Unix timestamp in milliseconds as per Trendyol API
            var start = startDate ?? DateTime.UtcNow.AddDays(-30);
            var end = endDate ?? DateTime.UtcNow;
            var startTimestamp = new DateTimeOffset(start).ToUnixTimeMilliseconds();
            var endTimestamp = new DateTimeOffset(end).ToUnixTimeMilliseconds();

            // Note: Orders endpoint may need verification - using legacy endpoint for now
            var url = $"{BaseUrl}/sapigw/suppliers/{supplierId}/orders?startDate={startTimestamp}&endDate={endTimestamp}&page=0&size=50&status=Created";
            var response = await client.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError($"Failed to get orders from Trendyol. Status: {response.StatusCode}");
                return new List<TrendyolOrderDto>();
            }

            var content = await response.Content.ReadAsStringAsync();
            var result = JsonSerializer.Deserialize<TrendyolOrdersResponse>(content, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            return result?.Content ?? new List<TrendyolOrderDto>();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching orders from Trendyol");
            return new List<TrendyolOrderDto>();
        }
    }

    public async Task<TrendyolOrderDto?> GetOrderDetailsAsync(string apiKey, string apiSecret, string supplierId, string orderNumber)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret,supplierId);

            // Note: Orders endpoint may need verification - using legacy endpoint for now
            var url = $"{BaseUrl}/sapigw/suppliers/{supplierId}/orders/{orderNumber}";
            var response = await client.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError($"Failed to get order details from Trendyol. Status: {response.StatusCode}");
                return null;
            }

            var content = await response.Content.ReadAsStringAsync();
            var order = JsonSerializer.Deserialize<TrendyolOrderDto>(content, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            return order;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"Error fetching order {orderNumber} from Trendyol");
            return null;
        }
    }

    // Response wrappers for Trendyol API
    private class TrendyolProductsResponse
    {
        public List<TrendyolProductDto>? Content { get; set; }
        public int TotalElements { get; set; }
        public int TotalPages { get; set; }
    }

    private class TrendyolOrdersResponse
    {
        public List<TrendyolOrderDto>? Content { get; set; }
        public int TotalElements { get; set; }
        public int TotalPages { get; set; }
    }
}
