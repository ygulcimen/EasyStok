using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StokSync.Core.DTOs;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;
using StokSync.API.Filters;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[RequireActiveSubscription]
public class HepsiburadaIntegrationController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IHepsiburadaService _hepsiburadaService;
    private readonly IProductService _productService;
    private readonly IDataProtector _dataProtector;
    private readonly ILogger<HepsiburadaIntegrationController> _logger;

    public HepsiburadaIntegrationController(
        ApplicationDbContext context,
        IHepsiburadaService hepsiburadaService,
        IProductService productService,
        IDataProtectionProvider dataProtectionProvider,
        ILogger<HepsiburadaIntegrationController> logger)
    {
        _context = context;
        _hepsiburadaService = hepsiburadaService;
        _productService = productService;
        _dataProtector = dataProtectionProvider.CreateProtector("PlatformCredentials");
        _logger = logger;
    }

    private int GetUserId()
    {
        var userIdClaim = User.FindFirst("UserId")?.Value;
        return int.Parse(userIdClaim!);
    }

    private (string username, string password, string merchantId, string userAgent)? GetCredentials(PlatformConnection platform)
    {
        try
        {
            _logger.LogInformation("Decrypting credentials for platform {PlatformId}, AccessToken length: {Length}",
                platform.Id, platform.AccessToken?.Length ?? 0);

            // Try new delimiter first (:::), fall back to old (|) for backward compatibility
            string[] credParts;
            if (platform.AccessToken?.Contains(":::") == true)
            {
                credParts = platform.AccessToken.Split(new[] { ":::" }, StringSplitOptions.None);
                _logger.LogInformation("Using ::: delimiter, found {Count} parts", credParts.Length);
            }
            else
            {
                credParts = platform.AccessToken?.Split('|') ?? Array.Empty<string>();
                _logger.LogInformation("Using | delimiter, found {Count} parts", credParts.Length);
            }

            // Support both 2-part (old: username|password) and 3-part (new: username:::password:::userAgent) formats
            if (credParts.Length < 2)
            {
                _logger.LogWarning("Invalid credential format - expected at least 2 parts, got {Count}", credParts.Length);
                return null;
            }

            var username = _dataProtector.Unprotect(credParts[0]);
            var password = _dataProtector.Unprotect(credParts[1]);
            var merchantId = _dataProtector.Unprotect(platform.RefreshToken ?? "");

            // UserAgent is optional (3rd part), default to empty string for old format
            var userAgent = credParts.Length >= 3 ? _dataProtector.Unprotect(credParts[2]) : "";

            _logger.LogInformation("Successfully decrypted credentials. Username length: {ULen}, Password length: {PLen}, MerchantId length: {MLen}, UserAgent: {UA}",
                username.Length, password.Length, merchantId.Length, userAgent);

            return (username, password, merchantId, userAgent);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to decrypt Hepsiburada credentials");
            return null;
        }
    }

    /// <summary>
    /// Test Hepsiburada connection with credentials
    /// </summary>
    [HttpPost("test-connection")]
    public async Task<IActionResult> TestConnection([FromBody] HepsiburadaTestConnectionRequest request)
    {
        try
        {
            var success = await _hepsiburadaService.TestConnectionAsync(
                request.Username,
                request.Password,
                request.MerchantId,
                request.UserAgent);

            if (success)
            {
                return Ok(new { success = true, message = "Bağlantı başarılı!" });
            }

            return BadRequest(new { success = false, error = "Bağlantı başarısız. Lütfen bilgilerinizi kontrol edin." });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Hepsiburada connection test failed");
            return BadRequest(new { success = false, error = ex.Message });
        }
    }

    /// <summary>
    /// Get products from Hepsiburada (preview before import)
    /// Merges data from Listing API (stock/price) and Catalog API (product names)
    /// </summary>
    [HttpGet("{platformConnectionId}/products")]
    public async Task<IActionResult> GetProducts(int platformConnectionId)
    {
        var userId = GetUserId();

        var platform = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == platformConnectionId &&
                                       pc.UserId == userId &&
                                       pc.PlatformType == PlatformType.Hepsiburada &&
                                       pc.IsActive);

        if (platform == null)
        {
            return NotFound(new { error = "Hepsiburada bağlantısı bulunamadı" });
        }

        var credentials = GetCredentials(platform);
        if (credentials == null)
        {
            return BadRequest(new { error = "Kimlik bilgileri çözümlenemedi" });
        }

        try
        {
            // Get products from Listing API (stock/price data)
            var listingProducts = await _hepsiburadaService.GetProductsAsync(
                credentials.Value.username,
                credentials.Value.password,
                credentials.Value.merchantId,
                credentials.Value.userAgent);

            // Try to get product names from Catalog API
            // Note: Catalog API only returns products uploaded via catalog integration
            Dictionary<string, HepsiburadaCatalogProduct> catalogLookup = new();
            try
            {
                var catalogProducts = await _hepsiburadaService.GetProductsFromCatalogAsync(
                    credentials.Value.username,
                    credentials.Value.password,
                    credentials.Value.merchantId,
                    credentials.Value.userAgent);

                // Build lookup by HbSku and MerchantSku
                foreach (var cp in catalogProducts)
                {
                    if (!string.IsNullOrEmpty(cp.HbSku))
                        catalogLookup[cp.HbSku] = cp;
                    if (!string.IsNullOrEmpty(cp.MerchantSku))
                        catalogLookup[cp.MerchantSku] = cp;
                }

                _logger.LogInformation("Loaded {Count} products from Catalog API for name lookup", catalogProducts.Count);
            }
            catch (Exception ex)
            {
                // Catalog API might fail if no products were uploaded via catalog integration
                // This is OK - we'll use MerchantSku as fallback name
                _logger.LogWarning(ex, "Could not fetch Catalog API products - will use MerchantSku as product names");
            }

            // Merge data: Listing API for stock/price, Catalog API for names
            var mergedProducts = listingProducts.Select(p =>
            {
                string productName = p.MerchantSku; // Default fallback
                string? brand = null;
                string? barcode = null;
                string? image = null;

                // Try to find product name from Catalog API
                if (catalogLookup.TryGetValue(p.HepsiburadaSku, out var catalogProduct) ||
                    catalogLookup.TryGetValue(p.MerchantSku, out catalogProduct))
                {
                    if (!string.IsNullOrWhiteSpace(catalogProduct.ProductName))
                        productName = catalogProduct.ProductName;
                    brand = catalogProduct.Brand;
                    barcode = catalogProduct.Barcode;
                    image = catalogProduct.Image1;
                }

                return new
                {
                    hepsiburadaSku = p.HepsiburadaSku,
                    merchantSku = p.MerchantSku,
                    productName = productName,
                    brand = brand,
                    barcode = barcode,
                    image = image,
                    price = p.Price,
                    availableStock = p.AvailableStock,
                    isSalable = p.IsSalable
                };
            });

            return Ok(new
            {
                success = true,
                products = mergedProducts,
                count = listingProducts.Count,
                catalogProductsFound = catalogLookup.Count
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching Hepsiburada products");
            return BadRequest(new { success = false, error = ex.Message });
        }
    }

    /// <summary>
    /// Import products from Hepsiburada into EasyStok
    /// Merges data from Listing API (stock/price) and Catalog API (product names)
    /// </summary>
    [HttpPost("{platformConnectionId}/import-products")]
    public async Task<IActionResult> ImportProducts(int platformConnectionId, [FromBody] HepsiburadaImportRequest? request)
    {
        var userId = GetUserId();

        var platform = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == platformConnectionId &&
                                       pc.UserId == userId &&
                                       pc.PlatformType == PlatformType.Hepsiburada &&
                                       pc.IsActive);

        if (platform == null)
        {
            return NotFound(new { error = "Hepsiburada bağlantısı bulunamadı" });
        }

        var credentials = GetCredentials(platform);
        if (credentials == null)
        {
            return BadRequest(new { error = "Kimlik bilgileri çözümlenemedi" });
        }

        try
        {
            // Fetch products from Hepsiburada Listing API (stock/price)
            var hbProducts = await _hepsiburadaService.GetProductsAsync(
                credentials.Value.username,
                credentials.Value.password,
                credentials.Value.merchantId,
                credentials.Value.userAgent);

            // Try to get product names from Catalog API
            Dictionary<string, HepsiburadaCatalogProduct> catalogLookup = new();
            try
            {
                var catalogProducts = await _hepsiburadaService.GetProductsFromCatalogAsync(
                    credentials.Value.username,
                    credentials.Value.password,
                    credentials.Value.merchantId,
                    credentials.Value.userAgent);

                foreach (var cp in catalogProducts)
                {
                    if (!string.IsNullOrEmpty(cp.HbSku))
                        catalogLookup[cp.HbSku] = cp;
                    if (!string.IsNullOrEmpty(cp.MerchantSku))
                        catalogLookup[cp.MerchantSku] = cp;
                }

                _logger.LogInformation("Loaded {Count} products from Catalog API for import", catalogProducts.Count);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not fetch Catalog API products - will use MerchantSku as product names");
            }

            // Filter by selected SKUs if provided
            if (request?.SelectedMerchantSkus != null && request.SelectedMerchantSkus.Any())
            {
                hbProducts = hbProducts
                    .Where(p => request.SelectedMerchantSkus.Contains(p.MerchantSku))
                    .ToList();
            }

            // Get existing products for this user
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

            int newProductsCount = 0;
            int mappingsCreatedCount = 0;
            int skippedCount = 0;
            var now = DateTime.UtcNow;
            var mappingsToCreate = new List<ProductMapping>();

            foreach (var hbProduct in hbProducts)
            {
                // Check if product already has mapping for this platform
                var existingMapping = await _context.ProductMappings
                    .FirstOrDefaultAsync(pm => pm.PlatformConnectionId == platformConnectionId &&
                                              (pm.PlatformProductId == hbProduct.HepsiburadaSku ||
                                               pm.PlatformBarcode == hbProduct.MerchantSku));

                if (existingMapping != null)
                {
                    skippedCount++;
                    continue;
                }

                // Get product name from Catalog API or fallback to MerchantSku
                string productName = hbProduct.MerchantSku;
                string? barcode = hbProduct.MerchantSku;

                if (catalogLookup.TryGetValue(hbProduct.HepsiburadaSku, out var catalogProduct) ||
                    catalogLookup.TryGetValue(hbProduct.MerchantSku, out catalogProduct))
                {
                    if (!string.IsNullOrWhiteSpace(catalogProduct.ProductName))
                        productName = catalogProduct.ProductName;
                    if (!string.IsNullOrWhiteSpace(catalogProduct.Barcode))
                        barcode = catalogProduct.Barcode;
                }

                // Try to match to existing product by Barcode (case-insensitive)
                // Barcode is the universal identifier that's the same across all platforms
                if (!string.IsNullOrEmpty(barcode) && barcodeToProduct.TryGetValue(barcode, out var product))
                {
                    // Update MasterStock to MAX of current and platform stock
                    if (hbProduct.AvailableStock > product.MasterStock)
                    {
                        product.MasterStock = hbProduct.AvailableStock;
                        product.UpdatedAt = now;
                    }

                    // Create mapping for existing product (merge)
                    var mapping = new ProductMapping
                    {
                        ProductId = product.Id,
                        PlatformConnectionId = platformConnectionId,
                        PlatformProductId = hbProduct.HepsiburadaSku,
                        PlatformBarcode = hbProduct.MerchantSku,
                        AllocatedStock = hbProduct.AvailableStock,
                        CurrentStockOnPlatform = hbProduct.AvailableStock,
                        LastSyncedAt = now,
                        CreatedAt = now
                    };
                    mappingsToCreate.Add(mapping);
                    mappingsCreatedCount++;
                }
                else
                {
                    // Create new product with name from Catalog API
                    var newProduct = new Product
                    {
                        UserId = userId,
                        Name = productName,
                        MasterSKU = hbProduct.MerchantSku,
                        Barcode = barcode,
                        MasterStock = hbProduct.AvailableStock,
                        SafetyStock = 0,
                        SalePrice = hbProduct.Price,
                        Source = "platform",
                        CreatedAt = now,
                        UpdatedAt = now
                    };

                    _context.Products.Add(newProduct);
                    await _context.SaveChangesAsync();

                    // Create mapping
                    var mapping = new ProductMapping
                    {
                        ProductId = newProduct.Id,
                        PlatformConnectionId = platformConnectionId,
                        PlatformProductId = hbProduct.HepsiburadaSku,
                        PlatformBarcode = hbProduct.MerchantSku,
                        AllocatedStock = hbProduct.AvailableStock,
                        CurrentStockOnPlatform = hbProduct.AvailableStock,
                        LastSyncedAt = now,
                        CreatedAt = now
                    };
                    mappingsToCreate.Add(mapping);

                    // Add to lookup for future matches in this batch
                    if (!string.IsNullOrEmpty(barcode))
                    {
                        barcodeToProduct[barcode] = newProduct;
                    }
                    newProductsCount++;
                    mappingsCreatedCount++;
                }
            }

            // Batch insert mappings
            if (mappingsToCreate.Any())
            {
                await _productService.CreateProductMappingsBatchAsync(mappingsToCreate);
            }

            // Update last sync time
            platform.LastSyncAt = now;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = $"{newProductsCount} yeni ürün oluşturuldu, {mappingsCreatedCount} eşleşme yapıldı, {skippedCount} atlandı",
                imported = newProductsCount, // For frontend compatibility
                newProducts = newProductsCount,
                mappingsCreated = mappingsCreatedCount,
                skipped = skippedCount,
                catalogProductsUsed = catalogLookup.Count
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error importing Hepsiburada products");
            return BadRequest(new { success = false, error = ex.Message });
        }
    }

    /// <summary>
    /// Remove platform mappings for this Hepsiburada connection (Products are kept as user's inventory)
    /// </summary>
    [HttpDelete("{platformConnectionId}/products")]
    public async Task<IActionResult> DeleteProducts(int platformConnectionId)
    {
        var userId = GetUserId();

        var platform = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == platformConnectionId &&
                                       pc.UserId == userId &&
                                       pc.PlatformType == PlatformType.Hepsiburada);

        if (platform == null)
        {
            return NotFound(new { error = "Hepsiburada bağlantısı bulunamadı" });
        }

        try
        {
            // Get all mappings for this platform
            var mappings = await _context.ProductMappings
                .Where(pm => pm.PlatformConnectionId == platformConnectionId)
                .ToListAsync();

            // Delete only the mappings - Products are user's inventory and should NEVER be deleted
            _context.ProductMappings.RemoveRange(mappings);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = $"{mappings.Count} platform eşleşmesi kaldırıldı. Ürünleriniz envanterinizde korundu.",
                deletedMappings = mappings.Count
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error removing Hepsiburada product mappings");
            return BadRequest(new { success = false, error = ex.Message });
        }
    }

    /// <summary>
    /// Re-sync products from Hepsiburada - removes existing mappings and re-imports with merge logic
    /// </summary>
    [HttpPost("{platformConnectionId}/resync-products")]
    public async Task<IActionResult> ResyncProducts(int platformConnectionId)
    {
        var userId = GetUserId();

        var platform = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == platformConnectionId &&
                                       pc.UserId == userId &&
                                       pc.PlatformType == PlatformType.Hepsiburada &&
                                       pc.IsActive);

        if (platform == null)
        {
            return NotFound(new { error = "Hepsiburada bağlantısı bulunamadı" });
        }

        var credentials = GetCredentials(platform);
        if (credentials == null)
        {
            return BadRequest(new { error = "Kimlik bilgileri çözümlenemedi" });
        }

        try
        {
            // Step 1: Remove all existing mappings for this platform connection
            var existingMappings = await _context.ProductMappings
                .Where(pm => pm.PlatformConnectionId == platformConnectionId)
                .ToListAsync();

            var removedMappings = existingMappings.Count;
            _context.ProductMappings.RemoveRange(existingMappings);
            await _context.SaveChangesAsync();

            _logger.LogInformation($"Removed {removedMappings} existing mappings for platform connection {platformConnectionId}");

            // Step 2: Fetch fresh products from Hepsiburada
            var hbProducts = await _hepsiburadaService.GetProductsAsync(
                credentials.Value.username,
                credentials.Value.password,
                credentials.Value.merchantId,
                credentials.Value.userAgent);

            if (hbProducts.Count == 0)
            {
                return Ok(new
                {
                    success = true,
                    message = $"{removedMappings} eski eşleşme kaldırıldı. Hepsiburada'da ürün bulunamadı.",
                    removedMappings,
                    newProducts = 0,
                    mergedProducts = 0,
                    total = 0
                });
            }

            // Try to get product names from Catalog API
            Dictionary<string, HepsiburadaCatalogProduct> catalogLookup = new();
            try
            {
                var catalogProducts = await _hepsiburadaService.GetProductsFromCatalogAsync(
                    credentials.Value.username,
                    credentials.Value.password,
                    credentials.Value.merchantId,
                    credentials.Value.userAgent);

                foreach (var cp in catalogProducts)
                {
                    if (!string.IsNullOrEmpty(cp.HbSku))
                        catalogLookup[cp.HbSku] = cp;
                    if (!string.IsNullOrEmpty(cp.MerchantSku))
                        catalogLookup[cp.MerchantSku] = cp;
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not fetch Catalog API products - will use MerchantSku as product names");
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

            foreach (var hbProduct in hbProducts)
            {
                // Get product info from Catalog API
                string productName = hbProduct.MerchantSku;
                string? barcode = hbProduct.MerchantSku;

                if (catalogLookup.TryGetValue(hbProduct.HepsiburadaSku, out var catalogProduct) ||
                    catalogLookup.TryGetValue(hbProduct.MerchantSku, out catalogProduct))
                {
                    if (!string.IsNullOrWhiteSpace(catalogProduct.ProductName))
                        productName = catalogProduct.ProductName;
                    if (!string.IsNullOrWhiteSpace(catalogProduct.Barcode))
                        barcode = catalogProduct.Barcode;
                }

                if (string.IsNullOrEmpty(barcode))
                {
                    continue; // Skip products without barcode
                }

                // Try to match to existing product by Barcode
                if (barcodeToProduct.TryGetValue(barcode, out var existingProduct))
                {
                    // Update stock if Hepsiburada has more
                    if (hbProduct.AvailableStock > existingProduct.MasterStock)
                    {
                        existingProduct.MasterStock = hbProduct.AvailableStock;
                        existingProduct.UpdatedAt = now;
                    }

                    // Update price if changed
                    if (hbProduct.Price > 0 && existingProduct.SalePrice != hbProduct.Price)
                    {
                        existingProduct.SalePrice = hbProduct.Price;
                        existingProduct.UpdatedAt = now;
                    }

                    // Create mapping for existing product (merge)
                    mappingsToCreate.Add(new ProductMapping
                    {
                        ProductId = existingProduct.Id,
                        PlatformConnectionId = platformConnectionId,
                        PlatformProductId = hbProduct.HepsiburadaSku,
                        PlatformBarcode = hbProduct.MerchantSku,
                        AllocatedStock = hbProduct.AvailableStock,
                        CurrentStockOnPlatform = hbProduct.AvailableStock,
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
                        Name = productName,
                        MasterSKU = hbProduct.MerchantSku,
                        Barcode = barcode,
                        MasterStock = hbProduct.AvailableStock,
                        SafetyStock = 0,
                        SalePrice = hbProduct.Price,
                        Source = "platform",
                        CreatedAt = now,
                        UpdatedAt = now
                    };

                    _context.Products.Add(newProduct);
                    await _context.SaveChangesAsync();

                    // Add to lookup for future matches
                    barcodeToProduct[barcode] = newProduct;

                    // Create mapping
                    mappingsToCreate.Add(new ProductMapping
                    {
                        ProductId = newProduct.Id,
                        PlatformConnectionId = platformConnectionId,
                        PlatformProductId = hbProduct.HepsiburadaSku,
                        PlatformBarcode = hbProduct.MerchantSku,
                        AllocatedStock = hbProduct.AvailableStock,
                        CurrentStockOnPlatform = hbProduct.AvailableStock,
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

            // Update last sync time
            platform.LastSyncAt = now;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = $"Tekrar senkronize edildi: {mergedProductsCount} ürün eşleştirildi, {newProductsCount} yeni ürün oluşturuldu",
                removedMappings,
                newProducts = newProductsCount,
                mergedProducts = mergedProductsCount,
                totalMappings = mappingsToCreate.Count,
                total = hbProducts.Count
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error re-syncing products from Hepsiburada");
            return StatusCode(500, new { success = false, error = "Ürünler tekrar senkronize edilirken hata oluştu" });
        }
    }

    /// <summary>
    /// Sync stock from EasyStok to Hepsiburada
    /// </summary>
    [HttpPost("{platformConnectionId}/sync-stock")]
    public async Task<IActionResult> SyncStock(int platformConnectionId, [FromBody] HepsiburadaSyncStockRequest? request)
    {
        var userId = GetUserId();

        var platform = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == platformConnectionId &&
                                       pc.UserId == userId &&
                                       pc.PlatformType == PlatformType.Hepsiburada &&
                                       pc.IsActive);

        if (platform == null)
        {
            return NotFound(new { error = "Hepsiburada bağlantısı bulunamadı" });
        }

        var credentials = GetCredentials(platform);
        if (credentials == null)
        {
            return BadRequest(new { error = "Kimlik bilgileri çözümlenemedi" });
        }

        try
        {
            // Get mappings to sync
            var mappingsQuery = _context.ProductMappings
                .Include(pm => pm.Product)
                .Where(pm => pm.PlatformConnectionId == platformConnectionId);

            if (request?.ProductIds != null && request.ProductIds.Any())
            {
                mappingsQuery = mappingsQuery.Where(pm => request.ProductIds.Contains(pm.ProductId));
            }

            var mappings = await mappingsQuery.ToListAsync();

            if (!mappings.Any())
            {
                return Ok(new { success = true, message = "Senkronize edilecek ürün yok", synced = 0 });
            }

            // Build stock update items with all required fields (Price, DispatchTime)
            var stockItems = mappings.Select(m => new HepsiburadaStockUpdateItem
            {
                HepsiburadaSku = m.PlatformProductId,
                MerchantSku = m.PlatformBarcode ?? m.PlatformProductId,
                AvailableStock = m.AllocatedStock,
                Price = m.Product.SalePrice ?? 0, // Get price from product
                DispatchTime = 3 // Default dispatch time
            }).ToList();

            // Send batch update to Hepsiburada
            var result = await _hepsiburadaService.UpdateStockBatchAsync(
                credentials.Value.username,
                credentials.Value.password,
                credentials.Value.merchantId,
                stockItems,
                credentials.Value.userAgent);

            if (result == null)
            {
                return BadRequest(new { success = false, error = "Hepsiburada stok güncelleme başarısız" });
            }

            // Update mappings
            var now = DateTime.UtcNow;
            foreach (var mapping in mappings)
            {
                mapping.CurrentStockOnPlatform = mapping.AllocatedStock;
                mapping.LastSyncedAt = now;
            }

            platform.LastSyncAt = now;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = $"{result.Processed}/{result.Total} ürün güncellendi",
                uploadId = result.Id,
                status = result.Status,
                processed = result.Processed,
                total = result.Total,
                errors = result.Errors?.Select(e => new { e.MerchantSku, e.Errors })
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error syncing stock to Hepsiburada");
            return BadRequest(new { success = false, error = ex.Message });
        }
    }

    /// <summary>
    /// Test stock update with a single product (for debugging)
    /// </summary>
    [HttpPost("{platformConnectionId}/test-stock-update")]
    public async Task<IActionResult> TestStockUpdate(int platformConnectionId, [FromBody] HepsiburadaTestStockRequest request)
    {
        var userId = GetUserId();

        var platform = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == platformConnectionId &&
                                       pc.UserId == userId &&
                                       pc.PlatformType == PlatformType.Hepsiburada &&
                                       pc.IsActive);

        if (platform == null)
        {
            return NotFound(new { error = "Hepsiburada bağlantısı bulunamadı" });
        }

        var credentials = GetCredentials(platform);
        if (credentials == null)
        {
            return BadRequest(new { error = "Kimlik bilgileri çözümlenemedi" });
        }

        try
        {
            var result = await _hepsiburadaService.UpdateStockAsync(
                credentials.Value.username,
                credentials.Value.password,
                credentials.Value.merchantId,
                request.HepsiburadaSku,
                request.MerchantSku,
                request.AvailableStock,
                request.Price,
                request.DispatchTime,
                credentials.Value.userAgent);

            // Read debug log file
            var logPath = Path.Combine(Path.GetTempPath(), "hepsiburada_stock_request.txt");
            var logContent = System.IO.File.Exists(logPath) ? System.IO.File.ReadAllText(logPath) : "Log file not found";

            return Ok(new
            {
                success = result,
                message = result ? "Stok güncelleme başarılı" : "Stok güncelleme başarısız",
                debugLog = logContent
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error testing stock update to Hepsiburada");
            return BadRequest(new { success = false, error = ex.Message });
        }
    }

    /// <summary>
    /// Get orders from Hepsiburada
    /// </summary>
    [HttpGet("{platformConnectionId}/orders")]
    public async Task<IActionResult> GetOrders(int platformConnectionId, [FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
    {
        var userId = GetUserId();

        var platform = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == platformConnectionId &&
                                       pc.UserId == userId &&
                                       pc.PlatformType == PlatformType.Hepsiburada &&
                                       pc.IsActive);

        if (platform == null)
        {
            return NotFound(new { error = "Hepsiburada bağlantısı bulunamadı" });
        }

        var credentials = GetCredentials(platform);
        if (credentials == null)
        {
            return BadRequest(new { error = "Kimlik bilgileri çözümlenemedi" });
        }

        try
        {
            var orders = await _hepsiburadaService.GetOrdersAsync(
                credentials.Value.username,
                credentials.Value.password,
                credentials.Value.merchantId,
                startDate,
                endDate,
                credentials.Value.userAgent);

            return Ok(new
            {
                success = true,
                orders = orders.Select(o => new
                {
                    orderNumber = o.OrderNumber,
                    orderDate = o.OrderDate,
                    status = o.Status,
                    totalAmount = o.TotalAmount,
                    customerName = o.Customer.Name,
                    items = o.Items.Select(i => new
                    {
                        merchantSku = i.MerchantSku,
                        quantity = i.Quantity,
                        price = i.Price
                    })
                }),
                count = orders.Count
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching Hepsiburada orders");
            return BadRequest(new { success = false, error = ex.Message });
        }
    }
}

// Request DTOs
public class HepsiburadaTestConnectionRequest
{
    [System.Text.Json.Serialization.JsonPropertyName("username")]
    public string Username { get; set; } = string.Empty;

    [System.Text.Json.Serialization.JsonPropertyName("password")]
    public string Password { get; set; } = string.Empty;

    [System.Text.Json.Serialization.JsonPropertyName("merchantId")]
    public string MerchantId { get; set; } = string.Empty;

    [System.Text.Json.Serialization.JsonPropertyName("userAgent")]
    public string UserAgent { get; set; } = string.Empty;
}

public class HepsiburadaImportRequest
{
    public List<string>? SelectedMerchantSkus { get; set; }
}

public class HepsiburadaSyncStockRequest
{
    public List<int>? ProductIds { get; set; }
}

public class HepsiburadaTestStockRequest
{
    public string HepsiburadaSku { get; set; } = string.Empty;
    public string MerchantSku { get; set; } = string.Empty;
    public int AvailableStock { get; set; }
    public decimal Price { get; set; } = 100; // Required by Hepsiburada
    public int DispatchTime { get; set; } = 3; // Required by Hepsiburada (default 3 days)
}
