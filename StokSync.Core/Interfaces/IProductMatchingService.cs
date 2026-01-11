namespace StokSync.Core.Interfaces;

public interface IProductMatchingService
{
    /// <summary>
    /// Match incoming products from a platform with existing products
    /// </summary>
    Task<ProductMatchingResult> MatchProductsAsync(
        int userId,
        List<IncomingProduct> incomingProducts);

    /// <summary>
    /// Confirm a manual match between incoming and existing product
    /// </summary>
    Task<bool> ConfirmMatchAsync(
        int userId,
        int existingProductId,
        IncomingProduct incomingProduct,
        int platformConnectionId);

    /// <summary>
    /// Create a new product from incoming product
    /// </summary>
    Task<int> CreateProductFromIncomingAsync(
        int userId,
        IncomingProduct incomingProduct,
        int platformConnectionId,
        bool usePlatformStockAsMaster = true);
}

public class ProductMatchingResult
{
    public List<ProductMatch> AutoMatched { get; set; } = new();
    public List<ProductMatch> NeedsReview { get; set; } = new();
    public List<IncomingProduct> NewProducts { get; set; } = new();
}

public class ProductMatch
{
    public int ExistingProductId { get; set; }
    public string ExistingProductName { get; set; } = string.Empty;
    public string ExistingProductSKU { get; set; } = string.Empty;
    public string? ExistingProductBarcode { get; set; }
    public int ExistingMasterStock { get; set; }

    public IncomingProduct IncomingProduct { get; set; } = null!;

    public MatchType MatchType { get; set; }
    public double MatchConfidence { get; set; }
}

public class IncomingProduct
{
    public string PlatformProductId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? SKU { get; set; }
    public string? Barcode { get; set; }
    public int Stock { get; set; }
    public decimal? Price { get; set; }
}

public enum MatchType
{
    Barcode,    // Exact barcode match
    SKU,        // Exact SKU match
    FuzzyName,  // Fuzzy name match
    None        // No match
}
