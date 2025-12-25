namespace StokSync.Core.Enums;

public enum SyncType
{
    Scheduled = 1,  // Auto sync via Hangfire
    Manual = 2,      // User clicked sync button
    Webhook = 3      // Platform webhook triggered sync
}
