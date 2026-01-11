namespace StokSync.API.DTOs;

// Order Response for API
public class OrderResponse
{
    public int Id { get; set; }
    public string PlatformOrderId { get; set; } = string.Empty;
    public string OrderNumber { get; set; } = string.Empty;
    public int PlatformConnectionId { get; set; }
    public string PlatformType { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public string Status { get; set; } = string.Empty;

    // Internal processing status
    public string InternalStatus { get; set; } = string.Empty;
    public DateTime? ProcessedAt { get; set; }
    public int ProcessedItemCount { get; set; }
    public string? ProcessingError { get; set; }

    public decimal TotalAmount { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string? CustomerEmail { get; set; }
    public string? CustomerPhone { get; set; }
    public string? CustomerAddress { get; set; }
    public string? ShippingAddress { get; set; }
    public string? Notes { get; set; }
    public List<OrderItemResponse> Items { get; set; } = new();
    public DateTime CreatedAt { get; set; }
}

public class OrderItemResponse
{
    public int Id { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string? SKU { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal TotalPrice { get; set; }
}

// Sync Orders Request
public class SyncOrdersRequest
{
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }

    /// <summary>
    /// If true, fetched orders will be marked as 'Skipped' and won't trigger stock deduction.
    /// Use this for historical/testing fetches where stock is already synced from platform import.
    /// </summary>
    public bool SkipStockProcessing { get; set; } = false;
}

// ============================================
// ADVANCED ORDER INTEGRATION REQUEST DTOs
// ============================================

// Update Shipping Information Request
public class UpdateShippingInfoRequest
{
    public int PlatformConnectionId { get; set; }
    public string CargoTrackingNumber { get; set; } = string.Empty;
    public string CargoTrackingLink { get; set; } = string.Empty;
    public int CargoProviderId { get; set; }
    public DateTime? ShippingDate { get; set; }
}

// Split Shipment Package Request
public class SplitShipmentRequest
{
    public int PlatformConnectionId { get; set; }
    public List<SplitShipmentLineRequest> SplitLines { get; set; } = new();
}

public class SplitShipmentLineRequest
{
    public long LineId { get; set; }
    public int Quantity { get; set; }
}
