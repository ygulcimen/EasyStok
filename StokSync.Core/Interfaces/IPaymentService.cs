using StokSync.Core.Entities;
using StokSync.Core.Enums;

namespace StokSync.Core.Interfaces;

public interface IPaymentService
{
    /// <summary>
    /// Initialize a subscription checkout form for a user
    /// </summary>
    Task<PaymentCheckoutResult> InitializeSubscriptionCheckoutAsync(
        User user,
        SubscriptionPlanType planType,
        string callbackUrl);

    /// <summary>
    /// Retrieve the result of a checkout form submission
    /// </summary>
    Task<PaymentResult> RetrieveCheckoutResultAsync(string token);

    /// <summary>
    /// Cancel a subscription
    /// </summary>
    Task<bool> CancelSubscriptionAsync(string subscriptionReferenceCode);

    /// <summary>
    /// Upgrade/change subscription plan
    /// </summary>
    Task<bool> UpgradeSubscriptionAsync(string subscriptionReferenceCode, SubscriptionPlanType newPlanType);

    /// <summary>
    /// Get subscription details from iyzico
    /// </summary>
    Task<IyzicoSubscriptionInfo?> GetSubscriptionInfoAsync(string subscriptionReferenceCode);
}

public class PaymentCheckoutResult
{
    public bool Success { get; set; }
    public string? CheckoutFormContent { get; set; }
    public string? Token { get; set; }
    public string? TokenExpireTime { get; set; }
    public string? ErrorMessage { get; set; }
}

public class PaymentResult
{
    public bool Success { get; set; }
    public string? SubscriptionReferenceCode { get; set; }
    public string? CustomerReferenceCode { get; set; }
    public string? PaymentId { get; set; }
    public string? BasketId { get; set; }
    public int? UserId { get; set; }
    public string? Status { get; set; }
    public string? ErrorMessage { get; set; }
}

public class IyzicoSubscriptionInfo
{
    public string ReferenceCode { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string PlanReferenceCode { get; set; } = string.Empty;
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
}
