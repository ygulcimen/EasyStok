using StokSync.Core.DTOs;

namespace StokSync.Core.Interfaces;

public interface IHepsiburadaService
{
    // Product/Listing operations (Listing API - stock/price data, no product names)
    Task<List<HepsiburadaProduct>> GetProductsAsync(string username, string password, string merchantId, string? userAgent = null);

    // Catalog API - product details with names, brand, images (only for catalog-uploaded products)
    Task<List<HepsiburadaCatalogProduct>> GetProductsFromCatalogAsync(string username, string password, string merchantId, string? userAgent = null);

    // Stock operations
    Task<bool> UpdateStockAsync(string username, string password, string merchantId, string hepsiburadaSku, string merchantSku, int availableStock, decimal price, int dispatchTime = 3, string? userAgent = null);
    Task<HepsiburadaStockUploadResponse?> UpdateStockBatchAsync(string username, string password, string merchantId, List<HepsiburadaStockUpdateItem> items, string? userAgent = null);
    Task<HepsiburadaStockUploadResponse?> GetStockUploadStatusAsync(string username, string password, string merchantId, string uploadId, string? userAgent = null);

    // Order operations
    Task<List<HepsiburadaOrder>> GetOrdersAsync(string username, string password, string merchantId, DateTime? beginDate = null, DateTime? endDate = null, string? userAgent = null);
    Task<List<HepsiburadaCancelledOrderItem>> GetCancelledOrdersAsync(string username, string password, string merchantId, DateTime? beginDate = null, DateTime? endDate = null, string? userAgent = null);

    // Connection test
    Task<bool> TestConnectionAsync(string username, string password, string merchantId, string? userAgent = null);
}
