namespace StokSync.Core.Configuration;

public class ExternalAPISettings
{
    public TrendyolSettings Trendyol { get; set; } = new();
    public HepsiburadaSettings Hepsiburada { get; set; } = new();
    public ParasutSettings Parasut { get; set; } = new();
}

public class TrendyolSettings
{
    public string BaseUrl { get; set; } = string.Empty;
    public string OrderBaseUrl { get; set; } = string.Empty;
}

public class HepsiburadaSettings
{
    public string BaseUrl { get; set; } = string.Empty;
    public string OrdersBaseUrl { get; set; } = string.Empty;
    public string CatalogBaseUrl { get; set; } = string.Empty;
}

public class ParasutSettings
{
    public string BaseUrl { get; set; } = string.Empty;
}
