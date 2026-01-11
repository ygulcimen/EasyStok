using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using StokSync.Core.Entities;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

public class ProductMatchingService : IProductMatchingService
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<ProductMatchingService> _logger;
    private const double FuzzyMatchThreshold = 0.75;

    public ProductMatchingService(
        ApplicationDbContext context,
        ILogger<ProductMatchingService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<ProductMatchingResult> MatchProductsAsync(
        int userId,
        List<IncomingProduct> incomingProducts)
    {
        var result = new ProductMatchingResult();

        // Get all existing products for this user
        var existingProducts = await _context.Products
            .Where(p => p.UserId == userId)
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.MasterSKU,
                p.Sku,
                p.Barcode,
                p.MasterStock
            })
            .ToListAsync();

        foreach (var incoming in incomingProducts)
        {
            ProductMatch? match = null;

            // Priority 1: Barcode match (strongest)
            if (!string.IsNullOrWhiteSpace(incoming.Barcode))
            {
                var barcodeMatch = existingProducts
                    .FirstOrDefault(p =>
                        !string.IsNullOrWhiteSpace(p.Barcode) &&
                        p.Barcode.Equals(incoming.Barcode, StringComparison.OrdinalIgnoreCase));

                if (barcodeMatch != null)
                {
                    match = new ProductMatch
                    {
                        ExistingProductId = barcodeMatch.Id,
                        ExistingProductName = barcodeMatch.Name,
                        ExistingProductSKU = barcodeMatch.MasterSKU,
                        ExistingProductBarcode = barcodeMatch.Barcode,
                        ExistingMasterStock = barcodeMatch.MasterStock,
                        IncomingProduct = incoming,
                        MatchType = Core.Interfaces.MatchType.Barcode,
                        MatchConfidence = 1.0
                    };
                    result.AutoMatched.Add(match);
                    continue;
                }
            }

            // Priority 2: SKU match
            if (!string.IsNullOrWhiteSpace(incoming.SKU))
            {
                var skuMatch = existingProducts
                    .FirstOrDefault(p =>
                        p.MasterSKU.Equals(incoming.SKU, StringComparison.OrdinalIgnoreCase) ||
                        (!string.IsNullOrWhiteSpace(p.Sku) && p.Sku.Equals(incoming.SKU, StringComparison.OrdinalIgnoreCase)));

                if (skuMatch != null)
                {
                    match = new ProductMatch
                    {
                        ExistingProductId = skuMatch.Id,
                        ExistingProductName = skuMatch.Name,
                        ExistingProductSKU = skuMatch.MasterSKU,
                        ExistingProductBarcode = skuMatch.Barcode,
                        ExistingMasterStock = skuMatch.MasterStock,
                        IncomingProduct = incoming,
                        MatchType = Core.Interfaces.MatchType.SKU,
                        MatchConfidence = 0.95
                    };
                    result.AutoMatched.Add(match);
                    continue;
                }
            }

            // Priority 3: Fuzzy name match
            var bestNameMatch = existingProducts
                .Select(p => new
                {
                    Product = p,
                    Similarity = CalculateSimilarity(incoming.Name, p.Name)
                })
                .Where(x => x.Similarity >= FuzzyMatchThreshold)
                .OrderByDescending(x => x.Similarity)
                .FirstOrDefault();

            if (bestNameMatch != null)
            {
                match = new ProductMatch
                {
                    ExistingProductId = bestNameMatch.Product.Id,
                    ExistingProductName = bestNameMatch.Product.Name,
                    ExistingProductSKU = bestNameMatch.Product.MasterSKU,
                    ExistingProductBarcode = bestNameMatch.Product.Barcode,
                    ExistingMasterStock = bestNameMatch.Product.MasterStock,
                    IncomingProduct = incoming,
                    MatchType = Core.Interfaces.MatchType.FuzzyName,
                    MatchConfidence = bestNameMatch.Similarity
                };
                result.NeedsReview.Add(match);
                continue;
            }

            // No match found - new product
            result.NewProducts.Add(incoming);
        }

        _logger.LogInformation(
            "Product matching complete: {AutoMatched} auto-matched, {NeedsReview} need review, {NewProducts} new",
            result.AutoMatched.Count, result.NeedsReview.Count, result.NewProducts.Count);

        return result;
    }

    public async Task<bool> ConfirmMatchAsync(
        int userId,
        int existingProductId,
        IncomingProduct incomingProduct,
        int platformConnectionId)
    {
        try
        {
            var product = await _context.Products
                .Include(p => p.ProductMappings)
                .FirstOrDefaultAsync(p => p.Id == existingProductId && p.UserId == userId);

            if (product == null)
                return false;

            // Check if mapping already exists
            var existingMapping = product.ProductMappings
                .FirstOrDefault(pm => pm.PlatformConnectionId == platformConnectionId);

            if (existingMapping != null)
            {
                // Update existing mapping
                existingMapping.PlatformProductId = incomingProduct.PlatformProductId;
                existingMapping.PlatformBarcode = incomingProduct.Barcode;
                existingMapping.AllocatedStock = incomingProduct.Stock;
                existingMapping.CurrentStockOnPlatform = incomingProduct.Stock;
            }
            else
            {
                // Create new mapping
                var mapping = new ProductMapping
                {
                    ProductId = existingProductId,
                    PlatformConnectionId = platformConnectionId,
                    PlatformProductId = incomingProduct.PlatformProductId,
                    PlatformBarcode = incomingProduct.Barcode,
                    AllocatedStock = incomingProduct.Stock,
                    CurrentStockOnPlatform = incomingProduct.Stock,
                    CreatedAt = DateTime.UtcNow
                };
                _context.ProductMappings.Add(mapping);
            }

            product.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            _logger.LogInformation(
                "Confirmed match: Product {ProductId} matched with platform product {PlatformProductId}",
                existingProductId, incomingProduct.PlatformProductId);

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error confirming match for product {ProductId}", existingProductId);
            return false;
        }
    }

    public async Task<int> CreateProductFromIncomingAsync(
        int userId,
        IncomingProduct incomingProduct,
        int platformConnectionId,
        bool usePlatformStockAsMaster = true)
    {
        try
        {
            // Generate MasterSKU if not provided
            var masterSku = incomingProduct.SKU ?? $"SKU-{Guid.NewGuid().ToString("N")[..8].ToUpper()}";

            // Check for SKU uniqueness
            var existingWithSku = await _context.Products
                .AnyAsync(p => p.UserId == userId && p.MasterSKU == masterSku);

            if (existingWithSku)
            {
                masterSku = $"{masterSku}-{DateTime.Now:HHmmss}";
            }

            var product = new Product
            {
                UserId = userId,
                MasterSKU = masterSku,
                Name = incomingProduct.Name,
                Barcode = incomingProduct.Barcode,
                Sku = incomingProduct.SKU,
                SalePrice = incomingProduct.Price,
                MasterStock = usePlatformStockAsMaster ? incomingProduct.Stock : 0,
                SafetyStock = 0,
                Source = "platform",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _context.Products.Add(product);
            await _context.SaveChangesAsync();

            // Create platform mapping
            var mapping = new ProductMapping
            {
                ProductId = product.Id,
                PlatformConnectionId = platformConnectionId,
                PlatformProductId = incomingProduct.PlatformProductId,
                PlatformBarcode = incomingProduct.Barcode,
                AllocatedStock = incomingProduct.Stock,
                CurrentStockOnPlatform = incomingProduct.Stock,
                CreatedAt = DateTime.UtcNow
            };

            _context.ProductMappings.Add(mapping);

            // Record stock movement if master stock is set
            if (usePlatformStockAsMaster && incomingProduct.Stock > 0)
            {
                var movement = new StockMovement
                {
                    ProductId = product.Id,
                    UserId = userId,
                    PreviousStock = 0,
                    NewStock = incomingProduct.Stock,
                    Change = incomingProduct.Stock,
                    Source = "platform-import",
                    Note = "Platform'dan içe aktarıldı",
                    CreatedAt = DateTime.UtcNow
                };
                _context.StockMovements.Add(movement);
            }

            await _context.SaveChangesAsync();

            _logger.LogInformation(
                "Created new product {ProductId} ({Name}) from platform import",
                product.Id, product.Name);

            return product.Id;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating product from incoming: {Name}", incomingProduct.Name);
            throw;
        }
    }

    /// <summary>
    /// Calculate Jaro-Winkler similarity between two strings
    /// </summary>
    private static double CalculateSimilarity(string s1, string s2)
    {
        if (string.IsNullOrEmpty(s1) || string.IsNullOrEmpty(s2))
            return 0;

        s1 = s1.ToLowerInvariant().Trim();
        s2 = s2.ToLowerInvariant().Trim();

        if (s1 == s2)
            return 1.0;

        // Simple Levenshtein-based similarity
        var distance = LevenshteinDistance(s1, s2);
        var maxLen = Math.Max(s1.Length, s2.Length);

        if (maxLen == 0)
            return 1.0;

        return 1.0 - ((double)distance / maxLen);
    }

    private static int LevenshteinDistance(string s1, string s2)
    {
        var n = s1.Length;
        var m = s2.Length;

        if (n == 0) return m;
        if (m == 0) return n;

        var d = new int[n + 1, m + 1];

        for (var i = 0; i <= n; i++)
            d[i, 0] = i;

        for (var j = 0; j <= m; j++)
            d[0, j] = j;

        for (var i = 1; i <= n; i++)
        {
            for (var j = 1; j <= m; j++)
            {
                var cost = (s2[j - 1] == s1[i - 1]) ? 0 : 1;
                d[i, j] = Math.Min(
                    Math.Min(d[i - 1, j] + 1, d[i, j - 1] + 1),
                    d[i - 1, j - 1] + cost);
            }
        }

        return d[n, m];
    }
}
