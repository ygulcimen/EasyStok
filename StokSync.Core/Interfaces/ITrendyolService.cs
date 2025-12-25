using StokSync.Core.DTOs;

namespace StokSync.Core.Interfaces;

public interface ITrendyolService
{
    // Product Management
    Task<List<TrendyolProduct>> GetProductsAsync(string apiKey, string apiSecret, string supplierId);
    Task<bool> UpdateStockAsync(string apiKey, string apiSecret, string supplierId, List<TrendyolStockItem> items);

    // Order Management - Essential Services Only
    Task<TrendyolShipmentPackagesResponse> GetShipmentPackagesAsync(string apiKey, string apiSecret, string supplierId, TrendyolOrderFilterRequest filter);
    Task<TrendyolUpdatePackageResponse> UpdatePackageStatusAsync(string apiKey, string apiSecret, string supplierId, long packageId, TrendyolUpdatePackageRequest request);
}
