using StokSync.Core.Entities;

namespace StokSync.Core.Interfaces;

public interface IProductService
{
    Task<List<Product>> GetAllProductsAsync(int userId);
    Task<Product?> GetProductByIdAsync(int productId, int userId);
    Task<Product?> GetProductByBarcodeAsync(string barcode, int userId);
    Task<Product> CreateProductAsync(int userId, string masterSKU, string name, int masterStock, int safetyStock);
    Task<Product> CreateProductAsync(Product product);
    Task<Product?> UpdateProductAsync(int productId, int userId, string name, int masterStock, int safetyStock);
    Task<bool> DeleteProductAsync(int productId, int userId);
    Task<(int DeletedCount, int FailedCount, List<int> FailedIds)> BulkDeleteProductsAsync(List<int> productIds, int userId);
    Task<ProductMapping?> AddProductMappingAsync(int productId, int userId, int platformConnectionId, string platformProductId, string? platformBarcode);
    Task<ProductMapping?> GetProductMappingAsync(int productId, int platformConnectionId);
    Task<ProductMapping> CreateProductMappingAsync(ProductMapping mapping);
    Task<ProductMapping> UpdateProductMappingAsync(ProductMapping mapping);
    Task<List<Product>> GetProductsWithMappingsAsync(int userId, int? platformConnectionId = null);
    Task<bool> SyncProductStockAsync(int productId, int userId);

    // Batch operations for faster import
    Task<int> DeleteProductsByPlatformConnectionAsync(int userId, int platformConnectionId);
    Task<int> RemoveMappingsByPlatformConnectionAsync(int userId, int platformConnectionId);
    Task<List<Product>> CreateProductsBatchAsync(List<Product> products);
    Task CreateProductMappingsBatchAsync(List<ProductMapping> mappings);
}
