namespace StokSync.API.DTOs;

public class CreateProductRequest
{
    public string MasterSKU { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int MasterStock { get; set; }
    public int SafetyStock { get; set; }
}

public class UpdateProductRequest
{
    public string Name { get; set; } = string.Empty;
    public int MasterStock { get; set; }
    public int SafetyStock { get; set; }
}

public class ProductResponse
{
    public int Id { get; set; }
    public string MasterSKU { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int MasterStock { get; set; }
    public int SafetyStock { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<ProductMappingResponse> Mappings { get; set; } = new();
    public bool SyncedToPlatforms { get; set; }
}

public class ProductMappingResponse
{
    public int Id { get; set; }
    public int PlatformConnectionId { get; set; }
    public string PlatformType { get; set; } = string.Empty;
    public string PlatformProductId { get; set; } = string.Empty;
    public string? PlatformBarcode { get; set; }
    public int CurrentStockOnPlatform { get; set; }
    public DateTime? LastSyncedAt { get; set; }
}

public class AddProductMappingRequest
{
    public int PlatformConnectionId { get; set; }
    public string PlatformProductId { get; set; } = string.Empty;
    public string? PlatformBarcode { get; set; }
}
