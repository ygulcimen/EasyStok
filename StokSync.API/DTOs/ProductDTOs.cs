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
    public int AllocatedStock { get; set; }
    public int CurrentStockOnPlatform { get; set; }
    public DateTime? LastSyncedAt { get; set; }
}

public class AddProductMappingRequest
{
    public int PlatformConnectionId { get; set; }
    public string PlatformProductId { get; set; } = string.Empty;
    public string? PlatformBarcode { get; set; }
}

public class UpdatePlatformStockRequest
{
    public int PlatformConnectionId { get; set; }
    public int AllocatedStock { get; set; }
}

public class UpdateMasterStockRequest
{
    public int MasterStock { get; set; }
    public bool CapPlatformStocks { get; set; } = true;
}

public class BulkUpdateStockRequest
{
    public int MasterStock { get; set; }
    public List<PlatformStockUpdate> PlatformStocks { get; set; } = new();
}

public class PlatformStockUpdate
{
    public int PlatformConnectionId { get; set; }
    public int AllocatedStock { get; set; }
}

// Excel Import/Export DTOs
public class ExcelProductRow
{
    public string Barcode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? SKU { get; set; }
    public int MasterStock { get; set; }
    public int SafetyStock { get; set; }
    public decimal? SalePrice { get; set; }
}

public class ExcelImportPreviewResponse
{
    public List<ExcelImportPreviewRow> Rows { get; set; } = new();
    public int NewCount { get; set; }
    public int UpdateCount { get; set; }
    public int ErrorCount { get; set; }
    public List<string> Errors { get; set; } = new();
}

public class ExcelImportPreviewRow
{
    public int RowNumber { get; set; }
    public string Barcode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? SKU { get; set; }
    public int MasterStock { get; set; }
    public int SafetyStock { get; set; }
    public decimal? SalePrice { get; set; }
    public string Action { get; set; } = string.Empty; // "new", "update", "error"
    public string? ErrorMessage { get; set; }
    public int? ExistingProductId { get; set; }
    public int? CurrentMasterStock { get; set; }
}

public class ExcelImportApplyRequest
{
    public List<ExcelImportApplyRow> Rows { get; set; } = new();
}

public class ExcelImportApplyRow
{
    public string Barcode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? SKU { get; set; }
    public int MasterStock { get; set; }
    public int SafetyStock { get; set; }
    public decimal? SalePrice { get; set; }
}

public class ExcelImportResult
{
    public int Created { get; set; }
    public int Updated { get; set; }
    public int Failed { get; set; }
    public List<string> Errors { get; set; } = new();
}

public class BulkDeleteRequest
{
    public List<int> ProductIds { get; set; } = new();
}

public class BulkDeleteResult
{
    public int DeletedCount { get; set; }
    public int FailedCount { get; set; }
    public List<int> FailedIds { get; set; } = new();
}
