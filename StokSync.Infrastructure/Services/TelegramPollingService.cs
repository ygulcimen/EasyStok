using System.Net.Http.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using StokSync.Core.DTOs;
using StokSync.Core.Interfaces;

namespace StokSync.Infrastructure.Services;

/// <summary>
/// Background service that polls Telegram for updates (for local development)
/// Use webhooks in production instead
/// </summary>
public class TelegramPollingService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<TelegramPollingService> _logger;

    private readonly string _botToken;
    private readonly string _apiUrl;
    private long _lastUpdateId = 0;
    private readonly bool _enabled;

    public TelegramPollingService(
        IServiceProvider serviceProvider,
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<TelegramPollingService> logger)
    {
        _serviceProvider = serviceProvider;
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;

        _botToken = _configuration["Telegram:BotToken"] ?? "";
        _apiUrl = $"https://api.telegram.org/bot{_botToken}";

        // Enable polling only if token is configured and UsePolling is true
        _enabled = !string.IsNullOrEmpty(_botToken) &&
                   _configuration.GetValue<bool>("Telegram:UsePolling", true);
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!_enabled)
        {
            _logger.LogInformation("Telegram polling is disabled");
            return;
        }

        _logger.LogInformation("Telegram polling service starting...");

        // Delete any existing webhook to enable polling
        await DeleteWebhookAsync();

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await PollUpdatesAsync(stoppingToken);
            }
            catch (OperationCanceledException)
            {
                // Normal shutdown
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error polling Telegram updates");
                await Task.Delay(5000, stoppingToken); // Wait before retry
            }
        }

        _logger.LogInformation("Telegram polling service stopped");
    }

    private async Task DeleteWebhookAsync()
    {
        try
        {
            var client = _httpClientFactory.CreateClient();
            var response = await client.PostAsync($"{_apiUrl}/deleteWebhook", null);

            if (response.IsSuccessStatusCode)
            {
                _logger.LogInformation("Telegram webhook deleted, polling mode enabled");
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to delete webhook");
        }
    }

    private async Task PollUpdatesAsync(CancellationToken stoppingToken)
    {
        var client = _httpClientFactory.CreateClient();

        // Long polling - wait up to 30 seconds for new updates
        var url = $"{_apiUrl}/getUpdates?offset={_lastUpdateId + 1}&timeout=30";

        try
        {
            var response = await client.GetAsync(url, stoppingToken);

            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync(stoppingToken);
                _logger.LogWarning("Failed to get Telegram updates: {Error}", error);
                await Task.Delay(5000, stoppingToken);
                return;
            }

            var result = await response.Content.ReadFromJsonAsync<TelegramGetUpdatesResponse>(
                cancellationToken: stoppingToken);

            if (result?.Ok == true && result.Result != null)
            {
                foreach (var update in result.Result)
                {
                    _lastUpdateId = update.UpdateId;

                    _logger.LogInformation("Processing Telegram update {UpdateId}", update.UpdateId);

                    // Process each update in a new scope
                    using var scope = _serviceProvider.CreateScope();
                    var botService = scope.ServiceProvider.GetRequiredService<ITelegramBotService>();

                    await botService.ProcessUpdateAsync(update);
                }
            }
        }
        catch (TaskCanceledException)
        {
            // Normal timeout or cancellation
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "HTTP error polling Telegram");
            await Task.Delay(5000, stoppingToken);
        }
    }
}

/// <summary>
/// Response from Telegram getUpdates API
/// </summary>
public class TelegramGetUpdatesResponse
{
    public bool Ok { get; set; }
    public List<TelegramUpdate>? Result { get; set; }
}
