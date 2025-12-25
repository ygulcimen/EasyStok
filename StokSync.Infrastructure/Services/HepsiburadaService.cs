using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using StokSync.Core.Configuration;
using StokSync.Core.DTOs;
using StokSync.Core.Interfaces;

namespace StokSync.Infrastructure.Services;

public class HepsiburadaService : IHepsiburadaService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<HepsiburadaService> _logger;
    private readonly HepsiburadaSettings _settings;

    public HepsiburadaService(
        IHttpClientFactory httpClientFactory,
        ILogger<HepsiburadaService> logger,
        IOptions<ExternalAPISettings> settings)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
        _settings = settings.Value.Hepsiburada;
    }

    private HttpClient CreateClient(string username, string password)
    {
        var client = _httpClientFactory.CreateClient();

        // Hepsiburada uses Basic Authentication
        var credentials = Convert.ToBase64String(Encoding.ASCII.GetBytes($"{username}:{password}"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", credentials);
        client.DefaultRequestHeaders.Add("User-Agent", "StokSync/1.0");

        return client;
    }

    public async Task<List<HepsiburadaProduct>> GetProductsAsync(string username, string password, string merchantId)
    {
        try
        {
            var client = CreateClient(username, password);
            var allProducts = new List<HepsiburadaProduct>();
            int offset = 0;
            int limit = 100;
            bool hasMore = true;

            while (hasMore)
            {
                var url = $"{_settings.BaseUrl}/listings/merchantid/{merchantId}?offset={offset}&limit={limit}";
                var response = await client.GetAsync(url);

                if (!response.IsSuccessStatusCode)
                {
                    var error = await response.Content.ReadAsStringAsync();
                    _logger.LogError($"Hepsiburada GetProducts failed: {response.StatusCode} - {error}");
                    throw new HttpRequestException($"Hepsiburada API error: {response.StatusCode}");
                }

                var json = await response.Content.ReadAsStringAsync();
                var result = JsonSerializer.Deserialize<HepsiburadaProductListResponse>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (result?.Listings != null && result.Listings.Any())
                {
                    allProducts.AddRange(result.Listings);
                    offset += limit;
                    hasMore = allProducts.Count < result.TotalCount;
                }
                else
                {
                    hasMore = false;
                }
            }

            _logger.LogInformation($"Fetched {allProducts.Count} products from Hepsiburada");
            return allProducts;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching products from Hepsiburada");
            throw;
        }
    }

    public async Task<bool> UpdateStockAsync(string username, string password, string merchantId, string merchantSku, int availableStock)
    {
        try
        {
            var client = CreateClient(username, password);
            var url = $"{_settings.BaseUrl}/product/api/products/update-stock";

            var request = new HepsiburadaUpdateStockRequest
            {
                MerchantSku = merchantSku,
                AvailableStock = availableStock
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
                _logger.LogError($"Hepsiburada UpdateStock failed: {response.StatusCode} - {error}");
                return false;
            }

            _logger.LogInformation($"Updated stock for {merchantSku} on Hepsiburada to {availableStock}");
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating stock on Hepsiburada");
            return false;
        }
    }

    public async Task<List<HepsiburadaOrder>> GetOrdersAsync(string username, string password, string merchantId, DateTime? beginDate = null, DateTime? endDate = null)
    {
        try
        {
            var client = CreateClient(username, password);
            var allOrders = new List<HepsiburadaOrder>();

            // Default to last 30 days if no dates provided
            var start = beginDate ?? DateTime.UtcNow.AddDays(-30);
            var end = endDate ?? DateTime.UtcNow;

            int offset = 0;
            int limit = 100;
            bool hasMore = true;

            while (hasMore)
            {
                var url = $"{_settings.OrdersBaseUrl}/orders/merchantid/{merchantId}?offset={offset}&limit={limit}&beginDate={start:yyyy-MM-dd}&endDate={end:yyyy-MM-dd}";
                var response = await client.GetAsync(url);

                if (!response.IsSuccessStatusCode)
                {
                    var error = await response.Content.ReadAsStringAsync();
                    _logger.LogError($"Hepsiburada GetOrders failed: {response.StatusCode} - {error}");
                    throw new HttpRequestException($"Hepsiburada API error: {response.StatusCode}");
                }

                var json = await response.Content.ReadAsStringAsync();
                var result = JsonSerializer.Deserialize<HepsiburadaOrdersResponse>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (result?.Orders != null && result.Orders.Any())
                {
                    allOrders.AddRange(result.Orders);
                    offset += limit;
                    hasMore = allOrders.Count < result.TotalCount;
                }
                else
                {
                    hasMore = false;
                }
            }

            _logger.LogInformation($"Fetched {allOrders.Count} orders from Hepsiburada");
            return allOrders;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching orders from Hepsiburada");
            throw;
        }
    }

    public async Task<bool> ApproveOrderAsync(string username, string password, string merchantId, string orderNumber)
    {
        try
        {
            var client = CreateClient(username, password);
            var url = $"{_settings.OrdersBaseUrl}/orders/{orderNumber}/approve";

            var response = await client.PostAsync(url, null);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync();
                _logger.LogError($"Hepsiburada ApproveOrder failed: {response.StatusCode} - {error}");
                return false;
            }

            _logger.LogInformation($"Approved order {orderNumber} on Hepsiburada");
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"Error approving order {orderNumber} on Hepsiburada");
            return false;
        }
    }
}
