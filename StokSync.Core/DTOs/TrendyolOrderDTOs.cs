using System.Text.Json.Serialization;

namespace StokSync.Core.DTOs;

// ============================================
// SHIPMENT PACKAGES DTOs
// ============================================

public class TrendyolShipmentPackage
{
    public long Id { get; set; } // shipmentPackageId
    public string OrderNumber { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? ShipmentPackageStatus { get; set; }

    // Dates are Unix timestamps in milliseconds
    public long OrderDate { get; set; }
    public long? OriginShipmentDate { get; set; }
    public long? LastModifiedDate { get; set; }

    // Cargo information
    public long? CargoTrackingNumber { get; set; }
    public string? CargoTrackingLink { get; set; }
    public string? CargoSenderNumber { get; set; }
    public string? CargoProviderName { get; set; }

    // Customer information
    public string CustomerFirstName { get; set; } = string.Empty;
    public string CustomerLastName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public long CustomerId { get; set; }
    public string? IdentityNumber { get; set; }

    // Addresses
    public TrendyolShipmentAddressDetailed? ShipmentAddress { get; set; }
    public TrendyolInvoiceAddress? InvoiceAddress { get; set; }

    // Line items
    public List<TrendyolShipmentPackageLine> Lines { get; set; } = new();

    // Pricing
    public decimal GrossAmount { get; set; }
    public decimal TotalDiscount { get; set; }
    public decimal? TotalTyDiscount { get; set; }
    public decimal TotalPrice { get; set; }
    public string CurrencyCode { get; set; } = "TRY";

    // Additional fields
    public bool? Commercial { get; set; }
    public bool? Micro { get; set; }
    public bool? FastDelivery { get; set; }
    public string? FastDeliveryType { get; set; }
    public string? DeliveryType { get; set; }
    public string? DeliveryAddressType { get; set; }
    public bool? GiftBoxRequested { get; set; }
    public string? InvoiceLink { get; set; }
    public string? CreatedBy { get; set; }

    [JsonPropertyName("3pByTrendyol")]
    public bool? ThreePByTrendyol { get; set; }
}

public class TrendyolShipmentPackageLine
{
    [JsonPropertyName("id")]
    public long LineId { get; set; } // orderLineId

    public string ProductName { get; set; } = string.Empty;
    public string Barcode { get; set; } = string.Empty;
    public string? Sku { get; set; }
    public string MerchantSku { get; set; } = string.Empty;
    public long? ProductCode { get; set; }
    public long? MerchantId { get; set; }

    public int Quantity { get; set; }
    public decimal Price { get; set; }
    public decimal Amount { get; set; }
    public decimal Discount { get; set; }
    public decimal? TyDiscount { get; set; }
    public decimal? VatBaseAmount { get; set; }

    public string CurrencyCode { get; set; } = "TRY";
    public string? ProductColor { get; set; }
    public string? ProductSize { get; set; }
    public string? ProductOrigin { get; set; }
    public string? OrderLineItemStatusName { get; set; }

    public long? SalesCampaignId { get; set; }
    public long? ProductCategoryId { get; set; }
}

public class TrendyolShipmentAddressDetailed
{
    public long Id { get; set; }
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string District { get; set; } = string.Empty;
    public string Neighborhood { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
}

public class TrendyolInvoiceAddress
{
    public long Id { get; set; }
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string District { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? TaxNumber { get; set; }
    public string? TaxOffice { get; set; }
}

public class TrendyolShipmentPackagesResponse
{
    public int Page { get; set; }
    public int Size { get; set; }
    public int TotalElements { get; set; }
    public int TotalPages { get; set; }
    public List<TrendyolShipmentPackage> Content { get; set; } = new();
}

// ============================================
// UPDATE SHIPPING INFO DTOs
// ============================================

public class TrendyolUpdateShippingRequest
{
    public long ShipmentPackageId { get; set; }
    public string CargoTrackingNumber { get; set; } = string.Empty;
    public string CargoTrackingLink { get; set; } = string.Empty;
    public int CargoProviderId { get; set; } // Trendyol cargo provider ID
    public DateTime? ShippingDate { get; set; }
}

public class TrendyolUpdateShippingResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
}

// ============================================
// SPLIT SHIPMENT PACKAGE DTOs
// ============================================

public class TrendyolSplitShipmentRequest
{
    public long ShipmentPackageId { get; set; }
    public List<TrendyolSplitShipmentLine> SplitLines { get; set; } = new();
}

public class TrendyolSplitShipmentLine
{
    public long LineId { get; set; }
    public int Quantity { get; set; }
}

public class TrendyolSplitShipmentResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public long? NewShipmentPackageId { get; set; }
}

// ============================================
// RETURNED ORDERS DTOs
// ============================================

public class TrendyolReturnedOrder
{
    public long ClaimId { get; set; }
    public string OrderNumber { get; set; } = string.Empty; // Changed from long to string
    public long PackageNumber { get; set; }
    public long LineId { get; set; }
    public string Barcode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string ReturnReason { get; set; } = string.Empty;
    public string ReturnReasonDetail { get; set; } = string.Empty;
    public string ClaimStatus { get; set; } = string.Empty; // "Created", "Approved", "Rejected", "Completed"
    public DateTime ClaimDate { get; set; }
    public DateTime? ApprovedDate { get; set; }
    public decimal RefundAmount { get; set; }
    public string CustomerFirstName { get; set; } = string.Empty;
    public string CustomerLastName { get; set; } = string.Empty;
    public string ReturnType { get; set; } = string.Empty; // "Return", "Cancellation", "Refund"
}

public class TrendyolReturnedOrdersResponse
{
    public int Page { get; set; }
    public int Size { get; set; }
    public int TotalElements { get; set; }
    public int TotalPages { get; set; }
    public List<TrendyolReturnedOrder> Content { get; set; } = new();
}

// ============================================
// CARGO PROVIDERS (for tracking updates)
// ============================================

public class TrendyolCargoProvider
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public bool IsActive { get; set; }
}

// ============================================
// PAGING & FILTERING
// ============================================

public class TrendyolOrderFilterRequest
{
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? Status { get; set; } // "Created", "AwaitingApproval", "Approved", "Shipped", "Delivered"
    public string? OrderNumber { get; set; }
    public int Page { get; set; } = 0;
    public int Size { get; set; } = 50; // Default page size
}

public class TrendyolReturnedOrderFilterRequest
{
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? ClaimStatus { get; set; } // "Created", "Approved", "Rejected", "Completed"
    public string? OrderNumber { get; set; } // Changed from long? to string?
    public int Page { get; set; } = 0;
    public int Size { get; set; } = 50;
}

// ============================================
// UPDATE PACKAGE STATUS (Notify Packages)
// ============================================

public class TrendyolUpdatePackageRequest
{
    public List<TrendyolPackageLine> Lines { get; set; } = new();
    public Dictionary<string, string> Params { get; set; } = new();
    public string Status { get; set; } = string.Empty; // "Picking" or "Invoiced"
}

public class TrendyolPackageLine
{
    public long LineId { get; set; }
    public int Quantity { get; set; }
}

public class TrendyolUpdatePackageResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
}
