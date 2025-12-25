namespace StokSync.Core.DTOs;

// Hepsiburada API Response Models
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
}

// Hepsiburada Stock Update Request
public class HepsiburadaUpdateStockRequest
{
    public string MerchantSku { get; set; } = string.Empty;
    public int AvailableStock { get; set; }
}

// Hepsiburada Orders Response
public class HepsiburadaOrdersResponse
{
    public List<HepsiburadaOrder> Orders { get; set; } = new();
    public int TotalCount { get; set; }
}

public class HepsiburadaOrder
{
    public string OrderNumber { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public HepsiburadaCustomer Customer { get; set; } = new();
    public List<HepsiburadaOrderItem> Items { get; set; } = new();
}

public class HepsiburadaCustomer
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
}

public class HepsiburadaOrderItem
{
    public string MerchantSku { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal Price { get; set; }
}
