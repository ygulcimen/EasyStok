namespace StokSync.Core.Enums;

public enum SubscriptionStatus
{
    Pending = 0,    // Waiting for payment
    Active = 1,
    Cancelled = 2,
    Expired = 3,
    Trial = 4
}
