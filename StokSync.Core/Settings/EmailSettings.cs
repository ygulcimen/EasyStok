namespace StokSync.Core.Settings;

public class EmailSettings
{
    public string ResendApiKey { get; set; } = string.Empty;
    public string FromEmail { get; set; } = "noreply@easystok.com.tr";
    public string FromName { get; set; } = "EasyStok";
}
