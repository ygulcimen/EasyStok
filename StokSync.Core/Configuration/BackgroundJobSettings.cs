namespace StokSync.Core.Configuration;

public class BackgroundJobSettings
{
    public string StockSyncCron { get; set; } = "*/15 * * * *";
    public string OrderSyncCron { get; set; } = "*/30 * * * *";
}
