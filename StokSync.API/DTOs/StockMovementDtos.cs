namespace StokSync.API.DTOs;

public class StockMovementResponse
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductSKU { get; set; } = string.Empty;
    public int PreviousStock { get; set; }
    public int NewStock { get; set; }
    public int Change { get; set; }
    public string Source { get; set; } = string.Empty;
    public string SourceDisplay { get; set; } = string.Empty;
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class StockMovementListResponse
{
    public List<StockMovementResponse> Movements { get; set; } = new();
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalCount { get; set; }
    public int TotalPages { get; set; }
    public StockMovementSummary Summary { get; set; } = new();
}

public class StockMovementSummary
{
    public int TotalMovements { get; set; }
    public int TotalAdded { get; set; }
    public int TotalRemoved { get; set; }
    public int WebMovements { get; set; }
    public int WhatsAppMovements { get; set; }
    public int SyncMovements { get; set; }
    public int OrderMovements { get; set; }
}
