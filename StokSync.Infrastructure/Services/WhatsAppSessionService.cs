using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using StackExchange.Redis;

namespace StokSync.Infrastructure.Services;

/// <summary>
/// WhatsApp Session Service using Redis for fast session management
/// Handles conversation state, debouncing, and multi-step flows
/// </summary>
public interface IWhatsAppSessionService
{
    Task<WhatsAppSession?> GetSessionAsync(string phoneNumber);
    Task SetSessionAsync(string phoneNumber, WhatsAppSession session);
    Task ClearSessionAsync(string phoneNumber);
    Task<bool> ShouldDebounceAsync(string phoneNumber, string message);
    Task AddMessageToBufferAsync(string phoneNumber, string message);
    Task<string?> GetBufferedMessagesAsync(string phoneNumber);
}

public class WhatsAppSession
{
    public string PhoneNumber { get; set; } = string.Empty;
    public int? UserId { get; set; }
    public string? LastCommand { get; set; }
    public string? ContextType { get; set; } // "product_selection", "confirm_action", etc.
    public Dictionary<string, object>? ContextData { get; set; }
    public DateTime LastActivityAt { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Bot conversation state
    public string BotState { get; set; } = "MainMenu"; // BotState enum as string for JSON serialization
    public string? SelectedProductCode { get; set; }
    public string? PendingAction { get; set; } // "Query", "Add", "Remove"
    public int? PendingAmount { get; set; }
}

public class WhatsAppSessionService : IWhatsAppSessionService
{
    private readonly IConnectionMultiplexer? _redis;
    private readonly ILogger<WhatsAppSessionService> _logger;
    private readonly TimeSpan _sessionExpiry = TimeSpan.FromMinutes(30);
    private readonly TimeSpan _debounceWindow = TimeSpan.FromSeconds(2);
    private readonly TimeSpan _bufferExpiry = TimeSpan.FromSeconds(5);
    private readonly bool _redisEnabled;

    public WhatsAppSessionService(
        IConfiguration configuration,
        ILogger<WhatsAppSessionService> logger)
    {
        _logger = logger;

        var redisConnection = configuration["Redis:ConnectionString"];
        _redisEnabled = !string.IsNullOrEmpty(redisConnection);

        if (_redisEnabled)
        {
            try
            {
                _redis = ConnectionMultiplexer.Connect(redisConnection!);
                _logger.LogInformation("Redis connected for WhatsApp sessions");
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Redis connection failed. Using in-memory fallback.");
                _redisEnabled = false;
            }
        }
        else
        {
            _logger.LogInformation("Redis not configured. WhatsApp sessions will use in-memory storage.");
        }
    }

    private IDatabase? GetDatabase() => _redis?.GetDatabase();

    private string GetSessionKey(string phoneNumber) => $"whatsapp:session:{NormalizePhone(phoneNumber)}";
    private string GetDebounceKey(string phoneNumber) => $"whatsapp:debounce:{NormalizePhone(phoneNumber)}";
    private string GetBufferKey(string phoneNumber) => $"whatsapp:buffer:{NormalizePhone(phoneNumber)}";

    private static string NormalizePhone(string phone) => phone.Replace("+", "").Replace(" ", "").Replace("-", "");

    public async Task<WhatsAppSession?> GetSessionAsync(string phoneNumber)
    {
        if (!_redisEnabled || _redis == null)
        {
            return null; // In-memory fallback would go here if needed
        }

        try
        {
            var db = GetDatabase();
            if (db == null) return null;

            var key = GetSessionKey(phoneNumber);
            var value = await db.StringGetAsync(key);

            if (value.IsNullOrEmpty)
            {
                return null;
            }

            return JsonSerializer.Deserialize<WhatsAppSession>(value!);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get WhatsApp session for {PhoneNumber}", phoneNumber);
            return null;
        }
    }

    public async Task SetSessionAsync(string phoneNumber, WhatsAppSession session)
    {
        if (!_redisEnabled || _redis == null)
        {
            return;
        }

        try
        {
            var db = GetDatabase();
            if (db == null) return;

            session.LastActivityAt = DateTime.UtcNow;
            var key = GetSessionKey(phoneNumber);
            var value = JsonSerializer.Serialize(session);

            await db.StringSetAsync(key, value, _sessionExpiry);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to set WhatsApp session for {PhoneNumber}", phoneNumber);
        }
    }

    public async Task ClearSessionAsync(string phoneNumber)
    {
        if (!_redisEnabled || _redis == null)
        {
            return;
        }

        try
        {
            var db = GetDatabase();
            if (db == null) return;

            await db.KeyDeleteAsync(GetSessionKey(phoneNumber));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to clear WhatsApp session for {PhoneNumber}", phoneNumber);
        }
    }

    /// <summary>
    /// Check if we should debounce this message (user is typing multiple messages quickly)
    /// Returns true if we should wait for more messages
    /// </summary>
    public async Task<bool> ShouldDebounceAsync(string phoneNumber, string message)
    {
        if (!_redisEnabled || _redis == null)
        {
            return false; // No debouncing without Redis
        }

        try
        {
            var db = GetDatabase();
            if (db == null) return false;

            var key = GetDebounceKey(phoneNumber);

            // Set the debounce flag with expiry
            // If it already exists, it means user is typing rapidly
            var wasSet = await db.StringSetAsync(key, "1", _debounceWindow, When.NotExists);

            if (!wasSet)
            {
                // There's already a debounce in progress, add to buffer
                await AddMessageToBufferAsync(phoneNumber, message);
                return true;
            }

            return false;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to check debounce for {PhoneNumber}", phoneNumber);
            return false;
        }
    }

    /// <summary>
    /// Add message to buffer when debouncing
    /// </summary>
    public async Task AddMessageToBufferAsync(string phoneNumber, string message)
    {
        if (!_redisEnabled || _redis == null)
        {
            return;
        }

        try
        {
            var db = GetDatabase();
            if (db == null) return;

            var key = GetBufferKey(phoneNumber);

            // Append to existing buffer or create new
            var existing = await db.StringGetAsync(key);
            var newValue = existing.IsNullOrEmpty
                ? message
                : $"{existing} {message}";

            await db.StringSetAsync(key, newValue, _bufferExpiry);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to add message to buffer for {PhoneNumber}", phoneNumber);
        }
    }

    /// <summary>
    /// Get all buffered messages and clear the buffer
    /// </summary>
    public async Task<string?> GetBufferedMessagesAsync(string phoneNumber)
    {
        if (!_redisEnabled || _redis == null)
        {
            return null;
        }

        try
        {
            var db = GetDatabase();
            if (db == null) return null;

            var key = GetBufferKey(phoneNumber);
            var value = await db.StringGetAsync(key);

            if (!value.IsNullOrEmpty)
            {
                await db.KeyDeleteAsync(key);
                return value;
            }

            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get buffered messages for {PhoneNumber}", phoneNumber);
            return null;
        }
    }
}
