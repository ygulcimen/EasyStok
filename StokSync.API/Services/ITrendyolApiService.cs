using StokSync.Core.DTOs;

namespace StokSync.API.Services;

public interface ITrendyolApiService
{
    // Product operations
    Task<List<TrendyolProductDto>> GetProductsAsync(string apiKey, string apiSecret, string supplierId);
    Task<bool> UpdateProductStockAsync(string apiKey, string apiSecret, string supplierId, string barcode, int quantity);

    // Order operations
    Task<List<TrendyolOrderDto>> GetOrdersAsync(string apiKey, string apiSecret, string supplierId, DateTime? startDate = null, DateTime? endDate = null);
    Task<TrendyolOrderDto?> GetOrderDetailsAsync(string apiKey, string apiSecret, string supplierId, string orderNumber);

    // Test connection
    Task<bool> TestConnectionAsync(string apiKey, string apiSecret, string supplierId);
}

// DTOs for Trendyol API responses
public class TrendyolProductDto
{
    public string Id { get; set; } = string.Empty;
    public long ProductCode { get; set; }
    public string Barcode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string ProductMainId { get; set; } = string.Empty;
    public int BrandId { get; set; }
    public string Brand { get; set; } = string.Empty;
    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string StockCode { get; set; } = string.Empty;
    public decimal ListPrice { get; set; }
    public decimal SalePrice { get; set; }
    public int VatRate { get; set; }
    public string CurrencyType { get; set; } = string.Empty;
    public bool Locked { get; set; }
    public bool Approved { get; set; }
    public bool Archived { get; set; }
    public bool HasActiveCampaign { get; set; }
}

public class TrendyolOrderDto
{
    public string OrderNumber { get; set; } = string.Empty;
    public decimal GrossAmount { get; set; }
    public decimal TotalDiscount { get; set; }
    public decimal TotalTyDiscount { get; set; }
    public string? TaxNumber { get; set; }
    public string CustomerFirstName { get; set; } = string.Empty;
    public string CustomerLastName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public long CustomerId { get; set; }
    public long OrderDate { get; set; }
    public string CargoTrackingNumber { get; set; } = string.Empty;
    public string CargoProviderName { get; set; } = string.Empty;
    public string ShipmentPackageStatus { get; set; } = string.Empty;
    public List<TrendyolOrderLineDto> Lines { get; set; } = new();
    public TrendyolAddressDto? InvoiceAddress { get; set; }
}

public class TrendyolOrderLineDto
{
    public string ProductName { get; set; } = string.Empty;
    public string Barcode { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal Price { get; set; }
    public decimal Discount { get; set; }
    public string CurrencyCode { get; set; } = string.Empty;
    public string ProductSize { get; set; } = string.Empty;
    public string ProductColor { get; set; } = string.Empty;
    public string MerchantSku { get; set; } = string.Empty;
    public string OrderLineItemStatusName { get; set; } = string.Empty;
}

public class TrendyolAddressDto
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string District { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
}
