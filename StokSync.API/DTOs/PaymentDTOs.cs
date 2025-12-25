namespace StokSync.API.DTOs;

public class InitializeCheckoutRequest
{
    public string PlanType { get; set; } = string.Empty; // temel, pro, isletme
}

public class InitializeCheckoutResponse
{
    public bool Success { get; set; }
    public string? CheckoutFormContent { get; set; }
    public string? Token { get; set; }
    public string? ErrorMessage { get; set; }
}

public class PaymentCallbackRequest
{
    public string Token { get; set; } = string.Empty;
}

public class PaymentCallbackResponse
{
    public bool Success { get; set; }
    public string? Status { get; set; }
    public string? Message { get; set; }
    public string? RedirectUrl { get; set; }
}

public class SubscriptionStatusResponse
{
    public bool Active { get; set; }
    public string? PlanType { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? Status { get; set; }
}
