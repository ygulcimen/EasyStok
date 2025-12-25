namespace StokSync.Core.Settings;

public class IyzicoSettings
{
    public string ApiKey { get; set; } = string.Empty;
    public string SecretKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://sandbox-api.iyzipay.com"; // Default to sandbox

    // Pricing Plan Reference Codes (created in iyzico dashboard)
    public string TemelPlanReferenceCode { get; set; } = string.Empty;
    public string ProPlanReferenceCode { get; set; } = string.Empty;
    public string IsletmePlanReferenceCode { get; set; } = string.Empty;

    // Callback URLs
    public string CallbackUrl { get; set; } = string.Empty;
}
