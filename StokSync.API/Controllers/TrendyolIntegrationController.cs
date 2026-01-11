using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StokSync.API.Services;
using StokSync.Core.Interfaces;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.Infrastructure.Data;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TrendyolIntegrationController : ControllerBase
{
    private readonly ITrendyolApiService _trendyolApiService;
    private readonly IPlatformService _platformService;
    private readonly IProductService _productService;
    private readonly ApplicationDbContext _context;
    private readonly ILogger<TrendyolIntegrationController> _logger;

    public TrendyolIntegrationController(
        ITrendyolApiService trendyolApiService,
        IPlatformService platformService,
        IProductService productService,
        ApplicationDbContext context,
        ILogger<TrendyolIntegrationController> logger)
    {
        _trendyolApiService = trendyolApiService;
        _platformService = platformService;
        _productService = productService;
        _context = context;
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

            // Analyze product statuses
            var statusBreakdown = new
            {
                total = products.Count,
                approved = products.Count(p => p.Approved && !p.Archived),
                notApproved = products.Count(p => !p.Approved && !p.Archived),
                archived = products.Count(p => p.Archived),
                locked = products.Count(p => p.Locked),
                withStock = products.Count(p => p.Quantity > 0 && !p.Archived),
                zeroStock = products.Count(p => p.Quantity == 0 && !p.Archived)
            };

            return Ok(new { success = true, products, count = products.Count, statusBreakdown });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching products from Trendyol");
            return StatusCode(500, new { success = false, error = "Ürünler getirilirken hata oluştu" });
        }
    }

    /// <summary>
    /// Import products from Trendyol and create product mappings (batch optimized)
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

            // Filter products if selected barcodes provided
            var productsToImport = trendyolProducts;
            int skippedCount = 0;

            if (request.SelectedBarcodes != null && request.SelectedBarcodes.Count > 0)
            {
                var selectedSet = new HashSet<string>(request.SelectedBarcodes);
                productsToImport = trendyolProducts.Where(p => selectedSet.Contains(p.Barcode)).ToList();
                skippedCount = trendyolProducts.Count - productsToImport.Count;
            }

            // Get existing products for this user to check for Barcode matches
            var existingProducts = await _context.Products
                .Include(p => p.ProductMappings)
                .Where(p => p.UserId == userId)
                .ToListAsync();

            // Create lookup by barcode (case-insensitive) - Barcode is the universal identifier across platforms
            var barcodeToProduct = new Dictionary<string, Product>(StringComparer.OrdinalIgnoreCase);
            foreach (var product in existingProducts)
            {
                if (!string.IsNullOrEmpty(product.Barcode) && !barcodeToProduct.ContainsKey(product.Barcode))
                {
                    barcodeToProduct[product.Barcode] = product;
                }
            }

            var now = DateTime.UtcNow;
            int newProductsCount = 0;
            int mappingsCreatedCount = 0;
            var mappingsToCreate = new List<ProductMapping>();

            foreach (var trendyolProduct in productsToImport)
            {
                // Check if product already has mapping for this platform
                var existingMapping = await _context.ProductMappings
                    .FirstOrDefaultAsync(pm => pm.PlatformConnectionId == platformConnectionId &&
                                              (pm.PlatformProductId == trendyolProduct.Barcode ||
                                               pm.PlatformBarcode == trendyolProduct.Barcode));

                if (existingMapping != null)
                {
                    skippedCount++;
                    continue;
                }

                // Try to match to existing product by Barcode (case-insensitive)
                if (barcodeToProduct.TryGetValue(trendyolProduct.Barcode, out var existingProduct))
                {
                    // Update MasterStock to MAX of current and platform stock
                    if (trendyolProduct.Quantity > existingProduct.MasterStock)
                    {
                        existingProduct.MasterStock = trendyolProduct.Quantity;
                        existingProduct.UpdatedAt = now;
                    }

                    // Create mapping for existing product (merge)
                    var mapping = new ProductMapping
                    {
                        ProductId = existingProduct.Id,
                        PlatformConnectionId = platformConnectionId,
                        PlatformProductId = trendyolProduct.Barcode,
                        PlatformBarcode = trendyolProduct.Barcode,
                        AllocatedStock = trendyolProduct.Quantity,
                        CurrentStockOnPlatform = trendyolProduct.Quantity,
                        LastSyncedAt = now,
                        CreatedAt = now
                    };
                    mappingsToCreate.Add(mapping);
                    mappingsCreatedCount++;
                }
                else
                {
                    // Create new product
                    var newProduct = new Product
                    {
                        UserId = userId,
                        Name = trendyolProduct.Title,
                        Barcode = trendyolProduct.Barcode,
                        Sku = trendyolProduct.StockCode,
                        MasterSKU = trendyolProduct.Barcode,
                        MasterStock = trendyolProduct.Quantity,
                        SalePrice = trendyolProduct.SalePrice,
                        Source = "platform",
                        CreatedAt = now,
                        UpdatedAt = now
                    };

                    _context.Products.Add(newProduct);
                    await _context.SaveChangesAsync();

                    // Add to lookup for future matches in this batch
                    barcodeToProduct[trendyolProduct.Barcode] = newProduct;

                    // Create mapping for new product
                    var mapping = new ProductMapping
                    {
                        ProductId = newProduct.Id,
                        PlatformConnectionId = platformConnectionId,
                        PlatformProductId = trendyolProduct.Barcode,
                        PlatformBarcode = trendyolProduct.Barcode,
                        AllocatedStock = trendyolProduct.Quantity,
                        CurrentStockOnPlatform = trendyolProduct.Quantity,
                        LastSyncedAt = now,
                        CreatedAt = now
                    };
                    mappingsToCreate.Add(mapping);
                    newProductsCount++;
                    mappingsCreatedCount++;
                }
            }

            // Batch insert mappings
            if (mappingsToCreate.Any())
            {
                await _productService.CreateProductMappingsBatchAsync(mappingsToCreate);
            }

            return Ok(new
            {
                success = true,
                message = $"{newProductsCount} yeni ürün oluşturuldu, {mappingsCreatedCount} eşleşme yapıldı, {skippedCount} atlandı",
                imported = newProductsCount,
                newProducts = newProductsCount,
                mappingsCreated = mappingsCreatedCount,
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
    /// Remove platform mappings for this Trendyol connection (Products are kept as user's inventory)
    /// </summary>
    [HttpDelete("{platformConnectionId}/products")]
    public async Task<IActionResult> DeleteImportedProducts(int platformConnectionId)
    {
        try
        {
            var userId = GetUserId();
            var connection = await _platformService.GetConnectionByIdAsync(platformConnectionId, userId);

            if (connection == null || connection.PlatformType != PlatformType.Trendyol)
            {
                return NotFound(new { error = "Trendyol bağlantısı bulunamadı" });
            }

            // Remove only the mappings - Products are user's inventory and should NEVER be deleted
            var deletedMappings = await _productService.RemoveMappingsByPlatformConnectionAsync(userId, platformConnectionId);

            return Ok(new
            {
                success = true,
                message = $"{deletedMappings} platform eşleşmesi kaldırıldı. Ürünleriniz envanterinizde korundu.",
                deletedMappings = deletedMappings
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error removing Trendyol product mappings");
            return StatusCode(500, new { success = false, error = "Platform eşleşmeleri kaldırılırken hata oluştu" });
        }
    }

    /// <summary>
    /// Re-sync products from Trendyol - removes existing mappings and re-imports with merge logic
    /// </summary>
    [HttpPost("{platformConnectionId}/resync-products")]
    public async Task<IActionResult> ResyncProducts(int platformConnectionId)
    {
        try
        {
            var userId = GetUserId();
            var connection = await _platformService.GetConnectionByIdAsync(platformConnectionId, userId);

            if (connection == null || connection.PlatformType != PlatformType.Trendyol)
            {
                return NotFound(new { error = "Trendyol bağlantısı bulunamadı" });
            }

            // Step 1: Remove all existing mappings for this platform connection
            var removedMappings = await _productService.RemoveMappingsByPlatformConnectionAsync(userId, platformConnectionId);
            _logger.LogInformation($"Removed {removedMappings} existing mappings for platform connection {platformConnectionId}");

            // Step 2: Fetch fresh products from Trendyol
            var credentials = await _platformService.GetDecryptedCredentialsAsync(connection);
            var trendyolProducts = await _trendyolApiService.GetProductsAsync(
                credentials["ApiKey"],
                credentials["ApiSecret"],
                credentials["SupplierId"]
            );

            if (trendyolProducts.Count == 0)
            {
                return Ok(new
                {
                    success = true,
                    message = $"{removedMappings} eski eşleşme kaldırıldı. Trendyol'da ürün bulunamadı.",
                    removedMappings,
                    newProducts = 0,
                    mergedProducts = 0,
                    total = 0
                });
            }

            // Step 3: Get existing products for this user
            var existingProducts = await _context.Products
                .Where(p => p.UserId == userId)
                .ToListAsync();

            // Create lookup by barcode (case-insensitive)
            var barcodeToProduct = new Dictionary<string, Product>(StringComparer.OrdinalIgnoreCase);
            foreach (var product in existingProducts)
            {
                if (!string.IsNullOrEmpty(product.Barcode) && !barcodeToProduct.ContainsKey(product.Barcode))
                {
                    barcodeToProduct[product.Barcode] = product;
                }
            }

            var now = DateTime.UtcNow;
            int newProductsCount = 0;
            int mergedProductsCount = 0;
            var mappingsToCreate = new List<ProductMapping>();

            foreach (var trendyolProduct in trendyolProducts)
            {
                if (string.IsNullOrEmpty(trendyolProduct.Barcode))
                {
                    continue; // Skip products without barcode
                }

                // Try to match to existing product by Barcode
                if (barcodeToProduct.TryGetValue(trendyolProduct.Barcode, out var existingProduct))
                {
                    // Update stock if Trendyol has more
                    if (trendyolProduct.Quantity > existingProduct.MasterStock)
                    {
                        existingProduct.MasterStock = trendyolProduct.Quantity;
                        existingProduct.UpdatedAt = now;
                    }

                    // Update price if changed
                    if (trendyolProduct.SalePrice > 0 && existingProduct.SalePrice != trendyolProduct.SalePrice)
                    {
                        existingProduct.SalePrice = trendyolProduct.SalePrice;
                        existingProduct.UpdatedAt = now;
                    }

                    // Create mapping for existing product (merge)
                    mappingsToCreate.Add(new ProductMapping
                    {
                        ProductId = existingProduct.Id,
                        PlatformConnectionId = platformConnectionId,
                        PlatformProductId = trendyolProduct.Barcode,
                        PlatformBarcode = trendyolProduct.Barcode,
                        AllocatedStock = trendyolProduct.Quantity,
                        CurrentStockOnPlatform = trendyolProduct.Quantity,
                        LastSyncedAt = now,
                        CreatedAt = now
                    });
                    mergedProductsCount++;
                }
                else
                {
                    // Create new product
                    var newProduct = new Product
                    {
                        UserId = userId,
                        Name = trendyolProduct.Title,
                        Barcode = trendyolProduct.Barcode,
                        Sku = trendyolProduct.StockCode,
                        MasterSKU = trendyolProduct.Barcode,
                        MasterStock = trendyolProduct.Quantity,
                        SalePrice = trendyolProduct.SalePrice,
                        Source = "platform",
                        CreatedAt = now,
                        UpdatedAt = now
                    };

                    _context.Products.Add(newProduct);
                    await _context.SaveChangesAsync();

                    // Add to lookup for future matches
                    barcodeToProduct[trendyolProduct.Barcode] = newProduct;

                    // Create mapping
                    mappingsToCreate.Add(new ProductMapping
                    {
                        ProductId = newProduct.Id,
                        PlatformConnectionId = platformConnectionId,
                        PlatformProductId = trendyolProduct.Barcode,
                        PlatformBarcode = trendyolProduct.Barcode,
                        AllocatedStock = trendyolProduct.Quantity,
                        CurrentStockOnPlatform = trendyolProduct.Quantity,
                        LastSyncedAt = now,
                        CreatedAt = now
                    });
                    newProductsCount++;
                }
            }

            // Batch insert mappings
            if (mappingsToCreate.Any())
            {
                await _productService.CreateProductMappingsBatchAsync(mappingsToCreate);
            }

            await _context.SaveChangesAsync(); // Save any product updates

            return Ok(new
            {
                success = true,
                message = $"Tekrar senkronize edildi: {mergedProductsCount} ürün eşleştirildi, {newProductsCount} yeni ürün oluşturuldu",
                removedMappings,
                newProducts = newProductsCount,
                mergedProducts = mergedProductsCount,
                totalMappings = mappingsToCreate.Count,
                total = trendyolProducts.Count
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error re-syncing products from Trendyol");
            return StatusCode(500, new { success = false, error = "Ürünler tekrar senkronize edilirken hata oluştu" });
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
