using StokSync.Core.Entities;

namespace StokSync.Core.DTOs;

public class AlertDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public AlertType AlertType { get; set; }
    public string AlertTypeText { get; set; } = string.Empty;
    public AlertSeverity Severity { get; set; }
    public string SeverityText { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public int CurrentStock { get; set; }
    public int SafetyStock { get; set; }
    public int? DaysUntilStockout { get; set; }
    public decimal? AvgDailySales { get; set; }
    public bool IsRead { get; set; }
    public bool IsDismissed { get; set; }
    public DateTime CreatedAt { get; set; }
    public string TimeAgo { get; set; } = string.Empty;
}

public class AlertSummaryDto
{
    public int TotalAlerts { get; set; }
    public int UnreadAlerts { get; set; }
    public int CriticalCount { get; set; }
    public int WarningCount { get; set; }
    public int InfoCount { get; set; }
}

public class AlertListResponseDto
{
    public List<AlertDto> Alerts { get; set; } = new();
    public AlertSummaryDto Summary { get; set; } = new();
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalCount { get; set; }
    public int TotalPages { get; set; }
}

public class MarkAlertReadRequest
{
    public List<int> AlertIds { get; set; } = new();
}

public class DismissAlertRequest
{
    public List<int> AlertIds { get; set; } = new();
}

public class ProductAnalytics
{
    public int ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int CurrentStock { get; set; }
    public int SafetyStock { get; set; }
    public decimal AvgDailySales { get; set; }
    public int? DaysUntilStockout { get; set; }
    public int TotalSoldLast30Days { get; set; }
    public bool NeedsAttention { get; set; }
}
