using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Xml.Linq;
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

    private HttpClient CreateClient(string username, string password, string? userAgent = null)
    {
        _logger.LogInformation("CreateClient called - Username length: {ULen}, Password length: {PLen}, UserAgent: '{UA}'",
            username?.Length ?? 0, password?.Length ?? 0, userAgent ?? "(null)");

        var client = _httpClientFactory.CreateClient();

        // Hepsiburada uses Basic Authentication
        var credentials = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{username}:{password}"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", credentials);

        // User-Agent is required by Hepsiburada - use the developer username from credentials
        if (!string.IsNullOrWhiteSpace(userAgent))
        {
            _logger.LogInformation("Using User-Agent: '{UA}'", userAgent);
            client.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", userAgent);
        }
        else
        {
            _logger.LogWarning("No User-Agent provided for Hepsiburada API call - this may cause authentication failures");
        }

        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/xml"));
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

        return client;
    }

    public async Task<bool> TestConnectionAsync(string username, string password, string merchantId, string? userAgent = null)
    {
        try
        {
            var client = CreateClient(username, password, userAgent);
            var url = $"{_settings.BaseUrl}/listings/merchantid/{merchantId}?offset=0&limit=1";

            _logger.LogInformation("Testing Hepsiburada connection: {Url}", url);

            var response = await client.GetAsync(url);

            if (response.IsSuccessStatusCode)
            {
                _logger.LogInformation("Hepsiburada connection test successful for merchant {MerchantId}", merchantId);
                return true;
            }

            var error = await response.Content.ReadAsStringAsync();
            _logger.LogWarning("Hepsiburada connection test failed: {StatusCode} - {Error}", response.StatusCode, error);

            // Throw exception with detailed error message so controller can show it
            var statusCode = (int)response.StatusCode;
            if (statusCode == 401)
            {
                throw new HttpRequestException("Kimlik doğrulama başarısız. Kullanıcı adı veya şifre hatalı.");
            }
            else if (statusCode == 403)
            {
                throw new HttpRequestException("Erişim reddedildi. API erişim izninizi kontrol edin.");
            }
            else if (statusCode == 404)
            {
                throw new HttpRequestException($"Merchant ID '{merchantId}' bulunamadı. Lütfen Merchant ID'nizi kontrol edin.");
            }
            else
            {
                throw new HttpRequestException($"Hepsiburada API hatası: {response.StatusCode} - {error}");
            }
        }
        catch (HttpRequestException)
        {
            throw; // Re-throw our custom exceptions
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Hepsiburada connection test error");
            throw new HttpRequestException($"Bağlantı hatası: {ex.Message}");
        }
    }

    public async Task<List<HepsiburadaProduct>> GetProductsAsync(string username, string password, string merchantId, string? userAgent = null)
    {
        try
        {
            var client = CreateClient(username, password, userAgent);
            var allProducts = new List<HepsiburadaProduct>();
            int offset = 0;
            int limit = 100;
            bool hasMore = true;

            while (hasMore)
            {
                var url = $"{_settings.BaseUrl}/listings/merchantid/{merchantId}?offset={offset}&limit={limit}";
                _logger.LogDebug("Fetching Hepsiburada products: {Url}", url);

                var response = await client.GetAsync(url);

                if (!response.IsSuccessStatusCode)
                {
                    var error = await response.Content.ReadAsStringAsync();
                    _logger.LogError("Hepsiburada GetProducts failed: {StatusCode} - {Error}", response.StatusCode, error);

                    var statusCode = (int)response.StatusCode;
                    if (statusCode == 401)
                    {
                        throw new HttpRequestException("Kimlik doğrulama başarısız. Kullanıcı adı veya şifre hatalı.");
                    }
                    else if (statusCode == 403)
                    {
                        throw new HttpRequestException("Erişim reddedildi. API erişim izninizi kontrol edin.");
                    }
                    else if (statusCode == 404)
                    {
                        throw new HttpRequestException($"Merchant ID '{merchantId}' bulunamadı veya ürün yok.");
                    }
                    else
                    {
                        throw new HttpRequestException($"Hepsiburada API hatası ({response.StatusCode}): {error}");
                    }
                }

                var content = await response.Content.ReadAsStringAsync();
                var contentType = response.Content.Headers.ContentType?.MediaType ?? "";

                List<HepsiburadaProduct> products;
                int totalCount;

                // Handle both XML and JSON responses
                if (contentType.Contains("xml") || content.TrimStart().StartsWith("<"))
                {
                    (products, totalCount) = ParseProductsFromXml(content);
                }
                else
                {
                    (products, totalCount) = ParseProductsFromJson(content);
                }

                if (products.Any())
                {
                    allProducts.AddRange(products);
                    offset += limit;
                    hasMore = allProducts.Count < totalCount && products.Count == limit;
                }
                else
                {
                    hasMore = false;
                }

                // Rate limiting
                await Task.Delay(100);
            }

            _logger.LogInformation("Fetched {Count} products from Hepsiburada", allProducts.Count);
            return allProducts;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching products from Hepsiburada");
            throw;
        }
    }

    private (List<HepsiburadaProduct> products, int totalCount) ParseProductsFromXml(string xml)
    {
        var products = new List<HepsiburadaProduct>();
        int totalCount = 0;

        try
        {
            var doc = XDocument.Parse(xml);
            var root = doc.Root;

            if (root == null) return (products, totalCount);

            // Try to get total count from various possible elements
            var totalElement = root.Element("TotalCount") ?? root.Element("totalCount");
            if (totalElement != null)
            {
                int.TryParse(totalElement.Value, out totalCount);
            }

            // Find listings container
            var listingsElement = root.Element("Listings") ?? root.Element("listings") ?? root;

            // Parse each listing
            var listingElements = listingsElement.Elements("Listing").Concat(listingsElement.Elements("listing"));

            foreach (var listing in listingElements)
            {
                var product = new HepsiburadaProduct
                {
                    HepsiburadaSku = GetElementValue(listing, "HepsiburadaSku", "hepsiburadaSku"),
                    MerchantSku = GetElementValue(listing, "MerchantSku", "merchantSku"),
                    ProductName = GetElementValue(listing, "ProductName", "productName", "Name", "name"),
                    Price = ParseDecimal(GetElementValue(listing, "Price", "price")),
                    AvailableStock = ParseInt(GetElementValue(listing, "AvailableStock", "availableStock", "Stock", "stock")),
                    DispatchTime = ParseInt(GetElementValue(listing, "DispatchTime", "dispatchTime")),
                    CargoCompany1 = GetElementValue(listing, "CargoCompany1", "cargoCompany1"),
                    IsSalable = GetElementValue(listing, "IsSalable", "isSalable").ToLower() == "true"
                };

                if (!string.IsNullOrEmpty(product.HepsiburadaSku) || !string.IsNullOrEmpty(product.MerchantSku))
                {
                    products.Add(product);
                }
            }

            // If totalCount wasn't found, use products count
            if (totalCount == 0)
            {
                totalCount = products.Count;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error parsing Hepsiburada XML response");
        }

        return (products, totalCount);
    }

    private (List<HepsiburadaProduct> products, int totalCount) ParseProductsFromJson(string json)
    {
        var products = new List<HepsiburadaProduct>();
        int totalCount = 0;

        try
        {
            var result = JsonSerializer.Deserialize<HepsiburadaProductListResponse>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (result != null)
            {
                products = result.Listings ?? new List<HepsiburadaProduct>();
                totalCount = result.TotalCount;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error parsing Hepsiburada JSON response");
        }

        return (products, totalCount);
    }

    private string GetElementValue(XElement parent, params string[] possibleNames)
    {
        foreach (var name in possibleNames)
        {
            var element = parent.Element(name);
            if (element != null)
            {
                return element.Value;
            }
        }
        return string.Empty;
    }

    private int ParseInt(string value)
    {
        int.TryParse(value, out var result);
        return result;
    }

    private decimal ParseDecimal(string value)
    {
        decimal.TryParse(value, System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out var result);
        return result;
    }

    public async Task<bool> UpdateStockAsync(string username, string password, string merchantId, string hepsiburadaSku, string merchantSku, int availableStock, decimal price, int dispatchTime = 3, string? userAgent = null)
    {
        // Use XML batch endpoint with all required fields
        var items = new List<HepsiburadaStockUpdateItem>
        {
            new HepsiburadaStockUpdateItem
            {
                HepsiburadaSku = hepsiburadaSku,
                MerchantSku = merchantSku,
                AvailableStock = availableStock,
                Price = price,
                DispatchTime = dispatchTime
            }
        };

        var result = await UpdateStockBatchAsync(username, password, merchantId, items, userAgent);
        return result != null && result.Status?.ToLower() == "completed" && result.Processed > 0;
    }

    public async Task<HepsiburadaStockUploadResponse?> UpdateStockBatchAsync(string username, string password, string merchantId, List<HepsiburadaStockUpdateItem> items, string? userAgent = null)
    {
        if (items.Count == 0)
        {
            return new HepsiburadaStockUploadResponse { Status = "completed", Processed = 0, Total = 0 };
        }

        // Max 4000 items per request
        if (items.Count > 4000)
        {
            _logger.LogWarning("Hepsiburada stock update: truncating {Count} items to 4000", items.Count);
            items = items.Take(4000).ToList();
        }

        try
        {
            var url = $"{_settings.BaseUrl}/listings/merchantid/{merchantId}/stock-uploads";

            // Build JSON request body - Hepsiburada uses JSON not XML!
            var jsonItems = items.Select(item => new
            {
                HepsiburadaSku = item.HepsiburadaSku,
                MerchantSku = item.MerchantSku,
                Price = item.Price,
                AvailableStock = item.AvailableStock,
                DispatchTime = item.DispatchTime
            }).ToArray();

            var json = JsonSerializer.Serialize(jsonItems);

            // Log for debugging
            var logPath = Path.Combine(Path.GetTempPath(), "hepsiburada_stock_request.txt");
            File.WriteAllText(logPath, $"URL: {url}\n\nJSON:\n{json}");

            using var request = new HttpRequestMessage(HttpMethod.Post, url);

            // Set auth header
            var credentials = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{username}:{password}"));
            request.Headers.Authorization = new AuthenticationHeaderValue("Basic", credentials);

            // User-Agent is required by Hepsiburada
            if (!string.IsNullOrWhiteSpace(userAgent))
            {
                request.Headers.TryAddWithoutValidation("User-Agent", userAgent);
            }

            // Accept header - JSON
            request.Headers.Accept.Add(new System.Net.Http.Headers.MediaTypeWithQualityHeaderValue("application/json"));

            // JSON content
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            request.Content = content;

            // Use a fresh client without default headers to avoid duplicates
            var client = _httpClientFactory.CreateClient();
            var response = await client.SendAsync(request);

            var responseContent = await response.Content.ReadAsStringAsync();

            // Append response to log
            File.AppendAllText(logPath, $"\n\nResponse Status: {response.StatusCode}\nResponse:\n{responseContent}");

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("Hepsiburada UpdateStock failed: {StatusCode} - {Error}", response.StatusCode, responseContent);
                return null;
            }

            // Parse JSON response - returns {"id":"tracking-id"}
            var result = ParseStockUploadJsonResponse(responseContent);
            _logger.LogInformation("Hepsiburada stock update success: TrackingId={TrackingId}", result?.Id);

            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating stock on Hepsiburada");
            return null;
        }
    }

    private string BuildStockUpdateXml(List<HepsiburadaStockUpdateItem> items)
    {
        // Per official Hepsiburada docs: XML declaration + namespaces required
        // All fields mandatory: HepsiburadaSku, MerchantSku, Price (comma decimal), AvailableStock, DispatchTime
        // Use \n only (no \r\n Windows line endings) to avoid potential parsing issues
        var sb = new StringBuilder();
        sb.Append("<?xml version=\"1.0\" encoding=\"utf-8\"?>\n");
        sb.Append("<listings xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" xmlns:xsd=\"http://www.w3.org/2001/XMLSchema\">\n");

        foreach (var item in items)
        {
            // Price must use comma as decimal separator (Turkish format)
            var priceStr = item.Price.ToString("0.00", System.Globalization.CultureInfo.GetCultureInfo("tr-TR"));

            sb.Append("  <listing>\n");
            sb.Append($"    <HepsiburadaSku>{EscapeXml(item.HepsiburadaSku)}</HepsiburadaSku>\n");
            sb.Append($"    <MerchantSku>{EscapeXml(item.MerchantSku)}</MerchantSku>\n");
            sb.Append($"    <Price>{priceStr}</Price>\n");
            sb.Append($"    <AvailableStock>{item.AvailableStock}</AvailableStock>\n");
            sb.Append($"    <DispatchTime>{item.DispatchTime}</DispatchTime>\n");
            sb.Append("  </listing>\n");
        }

        sb.Append("</listings>");
        return sb.ToString();
    }

    private string EscapeXml(string value)
    {
        if (string.IsNullOrEmpty(value)) return string.Empty;
        return value
            .Replace("&", "&amp;")
            .Replace("<", "&lt;")
            .Replace(">", "&gt;")
            .Replace("\"", "&quot;")
            .Replace("'", "&apos;");
    }

    private HepsiburadaStockUploadResponse? ParseStockUploadResponse(string xml)
    {
        try
        {
            var doc = XDocument.Parse(xml);
            var root = doc.Root;

            if (root == null) return null;

            var response = new HepsiburadaStockUploadResponse
            {
                Id = GetElementValue(root, "Id", "id"),
                Status = GetElementValue(root, "Status", "status"),
                Processed = ParseInt(GetElementValue(root, "Processed", "processed")),
                Total = ParseInt(GetElementValue(root, "Total", "total"))
            };

            // Parse errors if any
            var errorsElement = root.Element("Errors") ?? root.Element("errors");
            if (errorsElement != null)
            {
                response.Errors = new List<HepsiburadaStockUploadError>();
                var errorElements = errorsElement.Elements("e").Concat(errorsElement.Elements("error"));

                foreach (var errorEl in errorElements)
                {
                    var error = new HepsiburadaStockUploadError
                    {
                        HepsiburadaSku = GetElementValue(errorEl, "HepsiburadaSku", "hepsiburadaSku"),
                        MerchantSku = GetElementValue(errorEl, "MerchantSku", "merchantSku"),
                        Errors = new List<string>()
                    };

                    var innerErrors = errorEl.Element("Errors") ?? errorEl.Element("errors");
                    if (innerErrors != null)
                    {
                        error.Errors = innerErrors.Elements("string").Select(e => e.Value).ToList();
                    }

                    response.Errors.Add(error);
                }
            }

            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error parsing Hepsiburada stock upload response");
            return null;
        }
    }

    private HepsiburadaStockUploadResponse? ParseStockUploadJsonResponse(string json)
    {
        try
        {
            // Response is {"id":"tracking-id"}
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;

            var response = new HepsiburadaStockUploadResponse
            {
                Id = root.TryGetProperty("id", out var idProp) ? idProp.GetString() : null,
                Status = "submitted" // JSON response doesn't include status, it's async
            };

            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error parsing Hepsiburada stock upload JSON response: {Json}", json);
            return null;
        }
    }

    public async Task<HepsiburadaStockUploadResponse?> GetStockUploadStatusAsync(string username, string password, string merchantId, string uploadId, string? userAgent = null)
    {
        try
        {
            var client = CreateClient(username, password, userAgent);
            var url = $"{_settings.BaseUrl}/listings/merchantid/{merchantId}/stock-uploads/{uploadId}";

            var response = await client.GetAsync(url);
            var content = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("Hepsiburada GetStockUploadStatus failed: {StatusCode} - {Error}", response.StatusCode, content);
                return null;
            }

            return ParseStockUploadResponse(content);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting stock upload status from Hepsiburada");
            return null;
        }
    }

    public async Task<List<HepsiburadaCatalogProduct>> GetProductsFromCatalogAsync(string username, string password, string merchantId, string? userAgent = null)
    {
        try
        {
            var client = CreateClient(username, password, userAgent);
            var allProducts = new List<HepsiburadaCatalogProduct>();
            int page = 0;
            int size = 100; // Max size per documentation
            bool hasMore = true;

            // Use Catalog API base URL (mpop.hepsiburada.com)
            var catalogBaseUrl = _settings.CatalogBaseUrl;
            if (string.IsNullOrEmpty(catalogBaseUrl))
            {
                // Fallback to production URL if not configured
                catalogBaseUrl = "https://mpop.hepsiburada.com";
            }

            while (hasMore)
            {
                var url = $"{catalogBaseUrl}/product/api/products/all-products-of-merchant/{merchantId}?page={page}&size={size}";
                _logger.LogDebug("Fetching Hepsiburada catalog products: {Url}", url);

                var response = await client.GetAsync(url);

                if (!response.IsSuccessStatusCode)
                {
                    var error = await response.Content.ReadAsStringAsync();
                    _logger.LogError("Hepsiburada GetProductsFromCatalog failed: {StatusCode} - {Error}", response.StatusCode, error);

                    var statusCode = (int)response.StatusCode;
                    if (statusCode == 401)
                    {
                        throw new HttpRequestException("Kimlik doğrulama başarısız. Kullanıcı adı veya şifre hatalı.");
                    }
                    else if (statusCode == 403)
                    {
                        throw new HttpRequestException("Erişim reddedildi. API erişim izninizi kontrol edin.");
                    }
                    else if (statusCode == 404)
                    {
                        throw new HttpRequestException($"Merchant ID '{merchantId}' bulunamadı veya katalog ürünü yok.");
                    }
                    else
                    {
                        throw new HttpRequestException($"Hepsiburada Catalog API hatası ({response.StatusCode}): {error}");
                    }
                }

                var content = await response.Content.ReadAsStringAsync();

                var result = JsonSerializer.Deserialize<HepsiburadaCatalogResponse>(content, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (result?.Data != null && result.Data.Any())
                {
                    allProducts.AddRange(result.Data);
                    page++;
                    hasMore = !result.Last && allProducts.Count < result.TotalElements;
                }
                else
                {
                    hasMore = false;
                }

                // Rate limiting
                await Task.Delay(100);
            }

            _logger.LogInformation("Fetched {Count} products from Hepsiburada Catalog API", allProducts.Count);
            return allProducts;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching products from Hepsiburada Catalog API");
            throw;
        }
    }

    public async Task<List<HepsiburadaOrder>> GetOrdersAsync(string username, string password, string merchantId, DateTime? beginDate = null, DateTime? endDate = null, string? userAgent = null)
    {
        try
        {
            var client = CreateClient(username, password, userAgent);
            var allOrders = new List<HepsiburadaOrder>();

            // Default to last 7 days if no dates provided (max 30 days per API limits)
            var start = beginDate ?? DateTime.UtcNow.AddDays(-7);
            var end = endDate ?? DateTime.UtcNow;

            // Format dates for API - Hepsiburada uses "yyyy-MM-dd HH:mm" format (with space, URL encoded as %20)
            var startDateStr = Uri.EscapeDataString(start.ToString("yyyy-MM-dd HH:mm"));
            var endDateStr = Uri.EscapeDataString(end.ToString("yyyy-MM-dd HH:mm"));

            int offset = 0;
            int limit = 100; // Hepsiburada allows up to 100 per page for orders
            bool hasMore = true;

            while (hasMore)
            {
                // Add beginDate and endDate to filter orders
                var url = $"{_settings.OrdersBaseUrl}/orders/merchantid/{merchantId}?offset={offset}&limit={limit}&beginDate={startDateStr}&endDate={endDateStr}";
                _logger.LogDebug("Fetching Hepsiburada orders: {Url}", url);

                var response = await client.GetAsync(url);
                var json = await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogError("Hepsiburada GetOrders failed: {StatusCode} - {Error}", response.StatusCode, json);
                    throw new HttpRequestException($"Hepsiburada API error: {response.StatusCode} - {json}");
                }

                var result = JsonSerializer.Deserialize<HepsiburadaOrdersResponse>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (result?.Items != null && result.Items.Any())
                {
                    // Group items by order number and convert to our order model
                    var orderGroups = result.Items.GroupBy(i => i.OrderNumber);

                    foreach (var group in orderGroups)
                    {
                        var firstItem = group.First();
                        var order = new HepsiburadaOrder
                        {
                            OrderNumber = group.Key,
                            OrderDate = firstItem.OrderDate,
                            Status = firstItem.Status,
                            TotalAmount = group.Sum(i => i.TotalPrice?.Amount ?? 0),
                            Customer = new HepsiburadaCustomer
                            {
                                Name = firstItem.CustomerName,
                                Address = firstItem.ShippingAddress != null
                                    ? $"{firstItem.ShippingAddress.AddressDetail}, {firstItem.ShippingAddress.District}, {firstItem.ShippingAddress.Town}, {firstItem.ShippingAddress.City}"
                                    : ""
                            },
                            Items = group.Select(i => new HepsiburadaOrderLineItem
                            {
                                LineItemId = i.Id,
                                HepsiburadaSku = i.Sku,
                                MerchantSku = i.MerchantSku,
                                ProductName = i.Name, // Product name from API
                                Quantity = i.Quantity,
                                Price = i.UnitPrice?.Amount ?? 0
                            }).ToList()
                        };

                        // Only add if not already in list
                        if (!allOrders.Any(o => o.OrderNumber == order.OrderNumber))
                        {
                            allOrders.Add(order);
                        }
                    }

                    offset += limit;
                    hasMore = result.Items.Count == limit && offset < result.TotalCount;
                }
                else
                {
                    hasMore = false;
                }

                // Rate limiting
                await Task.Delay(100);
            }

            _logger.LogInformation("Fetched {Count} orders from Hepsiburada", allOrders.Count);
            return allOrders;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching orders from Hepsiburada");
            throw;
        }
    }

    public async Task<List<HepsiburadaCancelledOrderItem>> GetCancelledOrdersAsync(string username, string password, string merchantId, DateTime? beginDate = null, DateTime? endDate = null, string? userAgent = null)
    {
        try
        {
            var client = CreateClient(username, password, userAgent);
            var allCancelled = new List<HepsiburadaCancelledOrderItem>();

            // Default to last 30 days (max 1 month per API docs)
            var start = beginDate ?? DateTime.UtcNow.AddDays(-30);
            var end = endDate ?? DateTime.UtcNow;

            // Format dates for API - Hepsiburada uses "yyyy-MM-dd HH:mm" format (with space, URL encoded)
            var startDateStr = Uri.EscapeDataString(start.ToString("yyyy-MM-dd HH:mm"));
            var endDateStr = Uri.EscapeDataString(end.ToString("yyyy-MM-dd HH:mm"));

            int offset = 0;
            int limit = 50; // Max 50 per API documentation for cancelled orders
            bool hasMore = true;

            while (hasMore)
            {
                // Using beginDate/endDate parameters (camelCase as per API docs)
                var url = $"{_settings.OrdersBaseUrl}/orders/merchantid/{merchantId}/cancelled?offset={offset}&limit={limit}&beginDate={startDateStr}&endDate={endDateStr}";

                var response = await client.GetAsync(url);

                if (!response.IsSuccessStatusCode)
                {
                    var error = await response.Content.ReadAsStringAsync();
                    _logger.LogError("Hepsiburada GetCancelledOrders failed: {StatusCode} - {Error}", response.StatusCode, error);
                    break;
                }

                var json = await response.Content.ReadAsStringAsync();
                var result = JsonSerializer.Deserialize<HepsiburadaCancelledOrdersResponse>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (result?.Items != null && result.Items.Any())
                {
                    allCancelled.AddRange(result.Items);
                    offset += limit;
                    hasMore = result.Items.Count == limit && offset < result.TotalCount;
                }
                else
                {
                    hasMore = false;
                }

                await Task.Delay(100);
            }

            _logger.LogInformation("Fetched {Count} cancelled orders from Hepsiburada", allCancelled.Count);
            return allCancelled;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching cancelled orders from Hepsiburada");
            return new List<HepsiburadaCancelledOrderItem>();
        }
    }
}
