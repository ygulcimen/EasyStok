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
        client.Timeout = TimeSpan.FromSeconds(30); // 30 second timeout per request

        // Debug logging for credentials (mask sensitive parts)
        var maskedApiKey = apiKey.Length > 8 ? apiKey.Substring(0, 4) + "****" + apiKey.Substring(apiKey.Length - 4) : "****";
        var maskedApiSecret = apiSecret.Length > 8 ? apiSecret.Substring(0, 4) + "****" + apiSecret.Substring(apiSecret.Length - 4) : "****";
        _logger.LogInformation($"Creating Trendyol client - ApiKey: {maskedApiKey}, ApiSecret: {maskedApiSecret}, SupplierId: {supplierId}");

        var authValue = Convert.ToBase64String(Encoding.ASCII.GetBytes($"{apiKey}:{apiSecret}"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", authValue);
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        client.DefaultRequestHeaders.Add("User-Agent", $"{supplierId} - SelfIntegration");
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
        var allProducts = new List<TrendyolProductDto>();
        int size = 200; // Trendyol max page size is 200
        int maxPages = 50; // Safety limit: max 50 pages = 10,000 products

        _logger.LogInformation($"Starting to fetch products from Trendyol for supplier {supplierId}");

        try
        {
            // First request to get total pages count
            var client = CreateClient(apiKey, apiSecret, supplierId);
            // Fetch all products (no filter by approval status - get everything)
            var firstPageUrl = $"{BaseUrl}/integration/product/sellers/{supplierId}/products?page=0&size={size}";

            _logger.LogInformation($"Fetching first page from URL: {firstPageUrl}");
            var firstResponse = await client.GetAsync(firstPageUrl);

            var firstContent = await firstResponse.Content.ReadAsStringAsync();
            _logger.LogInformation($"Trendyol API Response Status: {firstResponse.StatusCode}");
            _logger.LogInformation($"Trendyol API Response (first 500 chars): {firstContent.Substring(0, Math.Min(500, firstContent.Length))}");

            if (!firstResponse.IsSuccessStatusCode)
            {
                _logger.LogError($"Failed to get products from Trendyol. Status: {firstResponse.StatusCode}, Response: {firstContent}");
                return allProducts;
            }

            var firstResult = JsonSerializer.Deserialize<TrendyolProductsResponse>(firstContent, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            _logger.LogInformation($"Deserialized result - Content null: {firstResult?.Content == null}, Content count: {firstResult?.Content?.Count ?? 0}, TotalElements: {firstResult?.TotalElements ?? 0}");

            if (firstResult?.Content == null || firstResult.Content.Count == 0)
            {
                _logger.LogWarning($"No products found in Trendyol response. Raw response length: {firstContent.Length}");
                return allProducts;
            }

            allProducts.AddRange(firstResult.Content);
            _logger.LogInformation($"Fetched page 0: {firstResult.Content.Count} products. Total: {firstResult.TotalElements}, Pages: {firstResult.TotalPages}");

            int totalPages = Math.Min(firstResult.TotalPages, maxPages);

            // If there are more pages, fetch them in parallel
            if (totalPages > 1)
            {
                _logger.LogInformation($"Fetching remaining {totalPages - 1} pages in parallel...");

                var pageTasks = new List<Task<List<TrendyolProductDto>>>();

                for (int page = 1; page < totalPages; page++)
                {
                    int currentPage = page; // Capture for closure
                    pageTasks.Add(FetchPageAsync(apiKey, apiSecret, supplierId, currentPage, size));
                }

                var results = await Task.WhenAll(pageTasks);

                foreach (var pageProducts in results)
                {
                    allProducts.AddRange(pageProducts);
                }
            }

            _logger.LogInformation($"Completed fetching {allProducts.Count} products from Trendyol (parallel fetch)");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"Error fetching products from Trendyol. Returning {allProducts.Count} products fetched so far.");
        }

        return allProducts;
    }

    private async Task<List<TrendyolProductDto>> FetchPageAsync(string apiKey, string apiSecret, string supplierId, int page, int size)
    {
        try
        {
            var client = CreateClient(apiKey, apiSecret, supplierId);
            var url = $"{BaseUrl}/integration/product/sellers/{supplierId}/products?page={page}&size={size}";

            _logger.LogInformation($"Fetching page {page} from Trendyol...");
            var response = await client.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning($"Failed to fetch page {page}. Status: {response.StatusCode}");
                return new List<TrendyolProductDto>();
            }

            var content = await response.Content.ReadAsStringAsync();
            var result = JsonSerializer.Deserialize<TrendyolProductsResponse>(content, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            var products = result?.Content ?? new List<TrendyolProductDto>();
            _logger.LogInformation($"Fetched page {page}: {products.Count} products");
            return products;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"Error fetching page {page}");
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
        public int Page { get; set; }
        public int Size { get; set; }
    }

    private class TrendyolOrdersResponse
    {
        public List<TrendyolOrderDto>? Content { get; set; }
        public int TotalElements { get; set; }
        public int TotalPages { get; set; }
    }
}
