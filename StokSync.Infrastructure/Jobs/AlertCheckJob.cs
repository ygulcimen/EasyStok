using Microsoft.Extensions.Logging;
using StokSync.Core.Interfaces;

namespace StokSync.Infrastructure.Jobs;

public class AlertCheckJob
{
    private readonly IAlertService _alertService;
    private readonly ILogger<AlertCheckJob> _logger;

    public AlertCheckJob(IAlertService alertService, ILogger<AlertCheckJob> logger)
    {
        _alertService = alertService;
        _logger = logger;
    }

    public async Task ExecuteAsync()
    {
        _logger.LogInformation("Starting alert check job at {Time}", DateTime.UtcNow);

        try
        {
            var alertCount = await _alertService.GenerateAlertsForAllUsersAsync();
            _logger.LogInformation("Alert check job completed. Generated {AlertCount} alerts", alertCount);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in alert check job");
            throw;
        }
    }
}
