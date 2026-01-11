namespace StokSync.Core.DTOs;

// ========== PRODUCT/LISTING DTOs ==========

// XML Response for GET /listings/merchantid/{merchantId}
public class HepsiburadaProductListResponse
{
    public List<HepsiburadaProduct> Listings { get; set; } = new();
    public int TotalCount { get; set; }
}

public class HepsiburadaProduct
{
    public string HepsiburadaSku { get; set; } = string.Empty;
    public string MerchantSku { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int AvailableStock { get; set; }
    public decimal Price { get; set; }
    public int DispatchTime { get; set; }
    public string CargoCompany1 { get; set; } = string.Empty;
    public bool IsSalable { get; set; }
}

// ========== STOCK UPDATE DTOs ==========

// Request for POST /listings/merchantid/{merchantId}/stock-uploads (XML)
// Hepsiburada requires Price and DispatchTime even for stock-only updates
public class HepsiburadaStockUpdateItem
{
    public string HepsiburadaSku { get; set; } = string.Empty;
    public string MerchantSku { get; set; } = string.Empty;
    public int AvailableStock { get; set; }
    public decimal Price { get; set; } = 0; // Required - use comma format in XML (Turkish locale)
    public int DispatchTime { get; set; } = 3; // Required - default 3 days
}

// Response from stock-uploads
public class HepsiburadaStockUploadResponse
{
    public string Id { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int Processed { get; set; }
    public int Total { get; set; }
    public List<HepsiburadaStockUploadError>? Errors { get; set; }
}

public class HepsiburadaStockUploadError
{
    public string HepsiburadaSku { get; set; } = string.Empty;
    public string MerchantSku { get; set; } = string.Empty;
    public List<string> Errors { get; set; } = new();
}

// Legacy - keep for backward compatibility
public class HepsiburadaUpdateStockRequest
{
    public string MerchantSku { get; set; } = string.Empty;
    public int AvailableStock { get; set; }
}

// ========== ORDER DTOs ==========

// JSON Response for GET /orders/merchantid/{merchantId}
public class HepsiburadaOrdersResponse
{
    public int TotalCount { get; set; }
    public int Limit { get; set; }
    public int Offset { get; set; }
    public int PageCount { get; set; }
    public List<HepsiburadaOrderItem> Items { get; set; } = new();
}

// Each item in orders response (line item level, not order level)
// Based on "Ödemesi Tamamlanmış Siparişleri Listeleme" response
public class HepsiburadaOrderItem
{
    public string Id { get; set; } = string.Empty; // LineItem unique ID
    public string Sku { get; set; } = string.Empty; // HepsiburadaSku (HBSKU)
    public string MerchantSku { get; set; } = string.Empty; // Satıcı stok kodu (merchantSKU in API)
    public string Name { get; set; } = string.Empty; // Ürün ismi (product name)
    public string OrderId { get; set; } = string.Empty; // Order unique ID
    public string OrderNumber { get; set; } = string.Empty; // Sipariş numarası
    public DateTime OrderDate { get; set; } // Sipariş tarihi
    public DateTime? DueDate { get; set; } // Kargoya verilmesi gereken son tarih
    public DateTime? LastStatusUpdateDate { get; set; } // Son işlem tarihi
    public int Quantity { get; set; } // Adet sayısı
    public string MerchantId { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty; // Open, Unpacked, Packaged, etc.
    public string? PackageNumber { get; set; } // Paket numarası
    public string? ProductBarcode { get; set; } // SKU'nun EAN barcode bilgisi
    public HepsiburadaPrice? TotalPrice { get; set; } // Toplam tutar
    public HepsiburadaPrice? UnitPrice { get; set; } // Birim fiyat
    public decimal Vat { get; set; } // KDV tutarı
    public decimal VatRate { get; set; } // KDV oranı
    public string CustomerName { get; set; } = string.Empty;
    public HepsiburadaShippingAddress? ShippingAddress { get; set; }
    public HepsiburadaInvoice? Invoice { get; set; } // Fatura bilgileri
    public HepsiburadaCargoCompany? CargoCompanyModel { get; set; }
    public string? CargoCompany { get; set; } // Kargo firması ismi
    public int DispatchTime { get; set; } // Kargoya verilme süresi (gün)
    public HepsiburadaPrice? Commission { get; set; } // Komisyon
    public string? CommissionType { get; set; }
    public int PaymentTermInDays { get; set; } // Ödeme yapılacak gün
    public string? DeliveryType { get; set; } // StandardDelivery, BT (Bugün Teslimat), YT (Yarın Teslimat)
    public int DeliveryOptionId { get; set; } // 1: Standard, 2: BT, 4: YT
    public bool CanCreatePackage { get; set; }
    public bool IsCancellable { get; set; }
    public string? SapNumber { get; set; } // Kalem sıra bilgisi
    public string? CreationReason { get; set; } // OrderCreated, OrderLineTransferred, etc.
}

// Fatura bilgileri
public class HepsiburadaInvoice
{
    public string? TurkishIdentityNumber { get; set; } // TC Kimlik No
    public string? TaxNumber { get; set; } // Vergi numarası
    public string? TaxOffice { get; set; } // Vergi dairesi
    public HepsiburadaInvoiceAddress? Address { get; set; }
}

public class HepsiburadaInvoiceAddress
{
    public string? AddressId { get; set; }
    public string Address { get; set; } = string.Empty;
    public string? Name { get; set; }
    public string? Email { get; set; }
    public string? CountryCode { get; set; }
    public string? PhoneNumber { get; set; }
    public string? AlternatePhoneNumber { get; set; }
    public string? District { get; set; }
    public string? City { get; set; }
    public string? Town { get; set; }
}

// Kargo firması bilgileri
public class HepsiburadaCargoCompany
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? ShortName { get; set; }
    public string? LogoUrl { get; set; }
    public string? TrackingUrl { get; set; }
}

public class HepsiburadaPrice
{
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "TRY";
}

public class HepsiburadaShippingAddress
{
    public string Name { get; set; } = string.Empty;
    public string AddressDetail { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string Town { get; set; } = string.Empty;
    public string District { get; set; } = string.Empty;
}

// Cancelled orders response
public class HepsiburadaCancelledOrdersResponse
{
    public int TotalCount { get; set; }
    public int Limit { get; set; }
    public int Offset { get; set; }
    public List<HepsiburadaCancelledOrderItem> Items { get; set; } = new();
}

public class HepsiburadaCancelledOrderItem
{
    public string OrderNumber { get; set; } = string.Empty;
    public string LineItemId { get; set; } = string.Empty;
    public DateTime CancelDate { get; set; }
    public string CancelledBy { get; set; } = string.Empty;
    public string CancelReasonCode { get; set; } = string.Empty;
    public string MerchantId { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string Sku { get; set; } = string.Empty;
    public string MerchantSku { get; set; } = string.Empty;
}

// ========== SIMPLIFIED ORDER MODEL (for internal use) ==========
// This is what we convert API response to for easier processing
public class HepsiburadaOrder
{
    public string OrderNumber { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public HepsiburadaCustomer Customer { get; set; } = new();
    public List<HepsiburadaOrderLineItem> Items { get; set; } = new();
}

public class HepsiburadaCustomer
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
}

public class HepsiburadaOrderLineItem
{
    public string LineItemId { get; set; } = string.Empty;
    public string HepsiburadaSku { get; set; } = string.Empty;
    public string MerchantSku { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal Price { get; set; }
}

// ========== CATALOG API DTOs ==========
// Response from GET /product/api/products/all-products-of-merchant/{merchantId}

public class HepsiburadaCatalogResponse
{
    public bool Success { get; set; }
    public int Code { get; set; }
    public int Version { get; set; }
    public string? Message { get; set; }
    public int TotalElements { get; set; }
    public int TotalPages { get; set; }
    public int Number { get; set; }
    public int NumberOfElements { get; set; }
    public bool First { get; set; }
    public bool Last { get; set; }
    public List<HepsiburadaCatalogProduct> Data { get; set; } = new();
}

public class HepsiburadaCatalogProduct
{
    public string HbSku { get; set; } = string.Empty;
    public string MerchantSku { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string? Brand { get; set; }
    public string? Barcode { get; set; }
    public string? Image1 { get; set; }
    public string? Image2 { get; set; }
    public string? Image3 { get; set; }
    public string? Image4 { get; set; }
    public string? Image5 { get; set; }
    public int? CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public Dictionary<string, string>? Attributes { get; set; }
}
