namespace StokSync.Core.DTOs;

// Trendyol API Response Models
public class TrendyolProductResponse
{
    public List<TrendyolProduct> Content { get; set; } = new();
    public int Page { get; set; }
    public int Size { get; set; }
    public int TotalElements { get; set; }
    public int TotalPages { get; set; }
}

public class TrendyolProduct
{
    public string Barcode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal SalePrice { get; set; }
    public decimal ListPrice { get; set; }
    public string StockCode { get; set; } = string.Empty;
}

// Trendyol Stock Update Request
public class TrendyolUpdateStockRequest
{
    public List<TrendyolStockItem> Items { get; set; } = new();
}

public class TrendyolStockItem
{
    public string Barcode { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal? SalePrice { get; set; }
    public decimal? ListPrice { get; set; }
}

// Trendyol Orders Response
public class TrendyolOrdersResponse
{
    public List<TrendyolOrder> Content { get; set; } = new();
    public int Page { get; set; }
    public int Size { get; set; }
    public int TotalElements { get; set; }
}

public class TrendyolOrder
{
    public long OrderNumber { get; set; }
    public string GrossAmount { get; set; } = string.Empty;
    public string TotalPrice { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public string CustomerFirstName { get; set; } = string.Empty;
    public string CustomerLastName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public TrendyolShipmentAddress ShipmentAddress { get; set; } = new();
    public List<TrendyolOrderLine> Lines { get; set; } = new();
}

public class TrendyolShipmentAddress
{
    public string FullName { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string District { get; set; } = string.Empty;
}

public class TrendyolOrderLine
{
    public string Barcode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal Price { get; set; }
    public decimal Amount { get; set; }
}
