using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StokSync.API.Services;
using StokSync.Core.Interfaces;
using StokSync.Core.Entities;
using StokSync.Core.Enums;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TrendyolIntegrationController : ControllerBase
{
    private readonly ITrendyolApiService _trendyolApiService;
    private readonly IPlatformService _platformService;
    private readonly IProductService _productService;
    private readonly ILogger<TrendyolIntegrationController> _logger;

    public TrendyolIntegrationController(
        ITrendyolApiService trendyolApiService,
        IPlatformService platformService,
        IProductService productService,
        ILogger<TrendyolIntegrationController> logger)
    {
        _trendyolApiService = trendyolApiService;
        _platformService = platformService;
        _productService = productService;
        _logger = logger;
    }

    private int GetUserId()
    {
        var userIdClaim = User.FindFirst("UserId")?.Value;
        return int.Parse(userIdClaim!);
    }

    /// <summary>
    /// Test connection to Trendyol API with provided credentials
    /// </summary>
    [HttpPost("test-connection")]
    public async Task<IActionResult> TestConnection([FromBody] TestTrendyolConnectionRequest request)
    {
        try
        {
            var isConnected = await _trendyolApiService.TestConnectionAsync(
                request.ApiKey,
                request.ApiSecret,
                request.SupplierId
            );

            if (isConnected)
            {
                return Ok(new { success = true, message = "Trendyol bağlantısı başarılı!" });
            }

            return BadRequest(new { success = false, error = "Trendyol'a bağlanılamadı. Lütfen bilgilerinizi kontrol edin." });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error testing Trendyol connection");
            return StatusCode(500, new { success = false, error = "Bir hata oluştu." });
        }
    }

    /// <summary>
    /// Fetch products from Trendyol
    /// </summary>
    [HttpGet("{platformConnectionId}/products")]
    public async Task<IActionResult> FetchProducts(int platformConnectionId)
    {
        try
        {
            var userId = GetUserId();
            var connection = await _platformService.GetConnectionByIdAsync(platformConnectionId, userId);

            if (connection == null || connection.PlatformType != PlatformType.Trendyol)
            {
                return NotFound(new { error = "Trendyol bağlantısı bulunamadı" });
            }

            var credentials = await _platformService.GetDecryptedCredentialsAsync(connection);
            var products = await _trendyolApiService.GetProductsAsync(
                credentials["ApiKey"],
                credentials["ApiSecret"],
                credentials["SupplierId"]
            );

            return Ok(new { success = true, products, count = products.Count });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching products from Trendyol");
            return StatusCode(500, new { success = false, error = "Ürünler getirilirken hata oluştu" });
        }
    }

    /// <summary>
    /// Import products from Trendyol and create product mappings
    /// </summary>
    [HttpPost("{platformConnectionId}/import-products")]
    public async Task<IActionResult> ImportProducts(int platformConnectionId, [FromBody] ImportProductsRequest request)
    {
        try
        {
            var userId = GetUserId();
            var connection = await _platformService.GetConnectionByIdAsync(platformConnectionId, userId);

            if (connection == null || connection.PlatformType != PlatformType.Trendyol)
            {
                return NotFound(new { error = "Trendyol bağlantısı bulunamadı" });
            }

            var credentials = await _platformService.GetDecryptedCredentialsAsync(connection);
            var trendyolProducts = await _trendyolApiService.GetProductsAsync(
                credentials["ApiKey"],
                credentials["ApiSecret"],
                credentials["SupplierId"]
            );

            int importedCount = 0;
            int skippedCount = 0;
            int mappedCount = 0;

            foreach (var trendyolProduct in trendyolProducts)
            {
                // Check if user wants to import only selected products
                if (request.SelectedBarcodes != null && request.SelectedBarcodes.Count > 0)
                {
                    if (!request.SelectedBarcodes.Contains(trendyolProduct.Barcode))
                    {
                        skippedCount++;
                        continue;
                    }
                }

                // Check if product already exists in our system
                var existingProduct = await _productService.GetProductByBarcodeAsync(trendyolProduct.Barcode, userId);

                if (existingProduct == null)
                {
                    // Create new product
                    var newProduct = new Product
                    {
                        UserId = userId,
                        Name = trendyolProduct.Title,
                        Barcode = trendyolProduct.Barcode,
                        Sku = trendyolProduct.StockCode,
                        MasterSKU = trendyolProduct.StockCode, // Set MasterSKU to avoid unique constraint violation
                        MasterStock = trendyolProduct.Quantity,
                        SalePrice = trendyolProduct.SalePrice,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };

                    existingProduct = await _productService.CreateProductAsync(newProduct);
                    importedCount++;
                }

                // Create or update product mapping
                var mapping = await _productService.GetProductMappingAsync(existingProduct.Id, platformConnectionId);

                if (mapping == null)
                {
                    mapping = new ProductMapping
                    {
                        ProductId = existingProduct.Id,
                        PlatformConnectionId = platformConnectionId,
                        PlatformProductId = trendyolProduct.Barcode,
                        PlatformBarcode = trendyolProduct.Barcode,
                        CurrentStockOnPlatform = trendyolProduct.Quantity,
                        LastSyncedAt = DateTime.UtcNow,
                        CreatedAt = DateTime.UtcNow
                    };

                    await _productService.CreateProductMappingAsync(mapping);
                    mappedCount++;
                }
                else
                {
                    // Update existing mapping
                    mapping.CurrentStockOnPlatform = trendyolProduct.Quantity;
                    mapping.LastSyncedAt = DateTime.UtcNow;
                    await _productService.UpdateProductMappingAsync(mapping);
                    mappedCount++;
                }
            }

            return Ok(new
            {
                success = true,
                message = $"{importedCount} yeni ürün içe aktarıldı, {mappedCount} ürün eşleştirildi",
                imported = importedCount,
                mapped = mappedCount,
                skipped = skippedCount,
                total = trendyolProducts.Count
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error importing products from Trendyol");
            return StatusCode(500, new { success = false, error = "Ürünler içe aktarılırken hata oluştu" });
        }
    }

    /// <summary>
    /// Sync stock from StokSync to Trendyol
    /// </summary>
    [HttpPost("{platformConnectionId}/sync-stock")]
    public async Task<IActionResult> SyncStock(int platformConnectionId, [FromBody] SyncStockRequest? request = null)
    {
        try
        {
            var userId = GetUserId();
            var connection = await _platformService.GetConnectionByIdAsync(platformConnectionId, userId);

            if (connection == null || connection.PlatformType != PlatformType.Trendyol)
            {
                return NotFound(new { error = "Trendyol bağlantısı bulunamadı" });
            }

            var credentials = await _platformService.GetDecryptedCredentialsAsync(connection);

            // Get all products with mappings for this platform
            var products = await _productService.GetProductsWithMappingsAsync(userId, platformConnectionId);

            int successCount = 0;
            int failedCount = 0;
            var errors = new List<string>();

            foreach (var product in products)
            {
                // Filter by selected product IDs if provided
                if (request?.ProductIds != null && request.ProductIds.Count > 0)
                {
                    if (!request.ProductIds.Contains(product.Id))
                    {
                        continue;
                    }
                }

                var mapping = product.ProductMappings.FirstOrDefault(m => m.PlatformConnectionId == platformConnectionId);
                if (mapping == null) continue;

                // Calculate stock to send (MasterStock - SafetyStock if needed)
                var stockToSend = product.MasterStock;

                var success = await _trendyolApiService.UpdateProductStockAsync(
                    credentials["ApiKey"],
                    credentials["ApiSecret"],
                    credentials["SupplierId"],
                    mapping.PlatformBarcode,
                    stockToSend
                );

                if (success)
                {
                    // Update mapping
                    mapping.CurrentStockOnPlatform = stockToSend;
                    mapping.LastSyncedAt = DateTime.UtcNow;
                    await _productService.UpdateProductMappingAsync(mapping);

                    successCount++;
                }
                else
                {
                    failedCount++;
                    errors.Add($"{product.Name} ({mapping.PlatformBarcode})");
                }
            }

            // Update connection last sync time
            await _platformService.UpdateLastSyncTimeAsync(platformConnectionId);

            return Ok(new
            {
                success = true,
                message = $"{successCount} ürün güncellendi, {failedCount} ürün başarısız",
                successCount,
                failedCount,
                errors
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error syncing stock to Trendyol");
            return StatusCode(500, new { success = false, error = "Stok senkronizasyonu sırasında hata oluştu" });
        }
    }

    /// <summary>
    /// Fetch orders from Trendyol
    /// </summary>
    [HttpGet("{platformConnectionId}/orders")]
    public async Task<IActionResult> FetchOrders(int platformConnectionId, [FromQuery] DateTime? startDate = null, [FromQuery] DateTime? endDate = null)
    {
        try
        {
            var userId = GetUserId();
            var connection = await _platformService.GetConnectionByIdAsync(platformConnectionId, userId);

            if (connection == null || connection.PlatformType != PlatformType.Trendyol)
            {
                return NotFound(new { error = "Trendyol bağlantısı bulunamadı" });
            }

            var credentials = await _platformService.GetDecryptedCredentialsAsync(connection);
            var orders = await _trendyolApiService.GetOrdersAsync(
                credentials["ApiKey"],
                credentials["ApiSecret"],
                credentials["SupplierId"],
                startDate,
                endDate
            );

            return Ok(new { success = true, orders, count = orders.Count });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching orders from Trendyol");
            return StatusCode(500, new { success = false, error = "Siparişler getirilirken hata oluştu" });
        }
    }
}

// Request DTOs
public class TestTrendyolConnectionRequest
{
    public string ApiKey { get; set; } = string.Empty;
    public string ApiSecret { get; set; } = string.Empty;
    public string SupplierId { get; set; } = string.Empty;
}

public class ImportProductsRequest
{
    public List<string>? SelectedBarcodes { get; set; }
}

public class SyncStockRequest
{
    public List<int>? ProductIds { get; set; }
}
