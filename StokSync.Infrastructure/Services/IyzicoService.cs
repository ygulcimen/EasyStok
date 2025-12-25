using Microsoft.Extensions.Options;
using Iyzipay;
using Iyzipay.Model;
using Iyzipay.Request;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.Core.Interfaces;
using StokSync.Core.Settings;

namespace StokSync.Infrastructure.Services;

public class IyzicoService : IPaymentService
{
    private readonly IyzicoSettings _settings;
    private readonly Iyzipay.Options _options;

    public IyzicoService(IOptions<IyzicoSettings> settings)
    {
        _settings = settings.Value;
        _options = new Iyzipay.Options
        {
            ApiKey = _settings.ApiKey,
            SecretKey = _settings.SecretKey,
            BaseUrl = _settings.BaseUrl
        };
    }

    public async Task<PaymentCheckoutResult> InitializeSubscriptionCheckoutAsync(
        User user,
        SubscriptionPlanType planType,
        string callbackUrl)
    {
        try
        {
            // Check if iyzico credentials are configured
            if (string.IsNullOrEmpty(_settings.ApiKey) ||
                _settings.ApiKey.Contains("YOUR_API_KEY") ||
                string.IsNullOrEmpty(_settings.SecretKey) ||
                _settings.SecretKey.Contains("YOUR_SECRET_KEY"))
            {
                Console.WriteLine("[Iyzico] API credentials not configured properly");
                return new PaymentCheckoutResult
                {
                    Success = false,
                    ErrorMessage = "Odeme sistemi yapilandirmasi eksik. Lutfen iyzico API bilgilerini appsettings.json dosyasina ekleyin."
                };
            }

            var planReferenceCode = GetPlanReferenceCode(planType);

            var request = new CreateCheckoutFormInitializeRequest
            {
                Locale = Locale.TR.ToString(),
                ConversationId = Guid.NewGuid().ToString(),
                Price = GetPlanPrice(planType).ToString("F2"),
                PaidPrice = GetPlanPrice(planType).ToString("F2"),
                Currency = Currency.TRY.ToString(),
                BasketId = $"SUB-{user.Id}-{DateTime.UtcNow.Ticks}",
                PaymentGroup = PaymentGroup.SUBSCRIPTION.ToString(),
                CallbackUrl = callbackUrl,
                EnabledInstallments = new List<int> { 1 }
            };

            // Default address for digital products
            var defaultAddress = !string.IsNullOrWhiteSpace(user.CompanyName)
                ? user.CompanyName
                : "Turkiye";

            // Buyer information
            request.Buyer = new Buyer
            {
                Id = user.Id.ToString(),
                Name = user.FirstName,
                Surname = user.LastName,
                Email = user.Email,
                IdentityNumber = "11111111111", // Required field - can be updated with real TC later
                RegistrationAddress = defaultAddress,
                City = "Istanbul",
                Country = "Turkey",
                Ip = "85.34.78.112" // Will be replaced with actual IP in controller
            };

            // Billing address
            request.BillingAddress = new Address
            {
                ContactName = $"{user.FirstName} {user.LastName}",
                City = "Istanbul",
                Country = "Turkey",
                Description = defaultAddress
            };

            // Shipping address (same as billing for digital products)
            request.ShippingAddress = new Address
            {
                ContactName = $"{user.FirstName} {user.LastName}",
                City = "Istanbul",
                Country = "Turkey",
                Description = defaultAddress
            };

            // Basket items
            var basketItems = new List<BasketItem>
            {
                new BasketItem
                {
                    Id = planReferenceCode,
                    Name = GetPlanName(planType),
                    Category1 = "Subscription",
                    Category2 = "SaaS",
                    ItemType = BasketItemType.VIRTUAL.ToString(),
                    Price = GetPlanPrice(planType).ToString("F2")
                }
            };
            request.BasketItems = basketItems;

            var checkoutFormInitialize = await Task.Run(() =>
                CheckoutFormInitialize.Create(request, _options));

            if (checkoutFormInitialize.Status == "success")
            {
                return new PaymentCheckoutResult
                {
                    Success = true,
                    CheckoutFormContent = checkoutFormInitialize.CheckoutFormContent,
                    Token = checkoutFormInitialize.Token,
                    TokenExpireTime = checkoutFormInitialize.TokenExpireTime.ToString()
                };
            }

            return new PaymentCheckoutResult
            {
                Success = false,
                ErrorMessage = checkoutFormInitialize.ErrorMessage ?? "Failed to initialize checkout"
            };
        }
        catch (Exception ex)
        {
            return new PaymentCheckoutResult
            {
                Success = false,
                ErrorMessage = ex.Message
            };
        }
    }

    public async Task<PaymentResult> RetrieveCheckoutResultAsync(string token)
    {
        try
        {
            var request = new RetrieveCheckoutFormRequest
            {
                Locale = Locale.TR.ToString(),
                ConversationId = Guid.NewGuid().ToString(),
                Token = token
            };

            var checkoutForm = await Task.Run(() =>
                CheckoutForm.Retrieve(request, _options));

            if (checkoutForm.Status == "success" && checkoutForm.PaymentStatus == "SUCCESS")
            {
                // Extract user ID from basket ID (format: SUB-{userId}-{ticks})
                int? userId = null;
                if (!string.IsNullOrEmpty(checkoutForm.BasketId))
                {
                    var parts = checkoutForm.BasketId.Split('-');
                    if (parts.Length >= 2 && int.TryParse(parts[1], out var parsedUserId))
                    {
                        userId = parsedUserId;
                    }
                }

                return new PaymentResult
                {
                    Success = true,
                    PaymentId = checkoutForm.PaymentId,
                    BasketId = checkoutForm.BasketId,
                    UserId = userId,
                    Status = checkoutForm.PaymentStatus
                };
            }

            return new PaymentResult
            {
                Success = false,
                Status = checkoutForm.PaymentStatus,
                ErrorMessage = checkoutForm.ErrorMessage ?? "Payment not successful"
            };
        }
        catch (Exception ex)
        {
            return new PaymentResult
            {
                Success = false,
                ErrorMessage = ex.Message
            };
        }
    }

    public async Task<bool> CancelSubscriptionAsync(string subscriptionReferenceCode)
    {
        // For subscription cancellation, we'll need to implement
        // the cancel API call when subscription management is needed
        // For now, we'll handle cancellation through database status update
        await Task.CompletedTask;
        return true;
    }

    public async Task<bool> UpgradeSubscriptionAsync(string subscriptionReferenceCode, SubscriptionPlanType newPlanType)
    {
        // For subscription upgrade, initiate a new payment for the difference
        // This will be implemented when upgrade flow is needed
        await Task.CompletedTask;
        return true;
    }

    public async Task<IyzicoSubscriptionInfo?> GetSubscriptionInfoAsync(string subscriptionReferenceCode)
    {
        // Retrieve subscription details from iyzico
        // For MVP, subscription info is managed in our database
        await Task.CompletedTask;
        return null;
    }

    private string GetPlanReferenceCode(SubscriptionPlanType planType)
    {
        return planType switch
        {
            SubscriptionPlanType.Temel => _settings.TemelPlanReferenceCode,
            SubscriptionPlanType.Pro => _settings.ProPlanReferenceCode,
            _ => _settings.TemelPlanReferenceCode
        };
    }

    private decimal GetPlanPrice(SubscriptionPlanType planType)
    {
        return planType switch
        {
            SubscriptionPlanType.Temel => 149m,
            SubscriptionPlanType.Pro => 399m,
            _ => 149m
        };
    }

    private string GetPlanName(SubscriptionPlanType planType)
    {
        return planType switch
        {
            SubscriptionPlanType.Temel => "EasyStok Temel Plan - Aylik Abonelik",
            SubscriptionPlanType.Pro => "EasyStok Pro Plan - Aylik Abonelik",
            _ => "EasyStok Temel Plan - Aylik Abonelik"
        };
    }
}
