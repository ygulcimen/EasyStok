using Microsoft.AspNetCore.Mvc;
using StokSync.Core.DTOs;
using StokSync.Core.Interfaces;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TelegramController : ControllerBase
{
    private readonly ITelegramBotService _botService;
    private readonly ILogger<TelegramController> _logger;

    public TelegramController(
        ITelegramBotService botService,
        ILogger<TelegramController> logger)
    {
        _botService = botService;
        _logger = logger;
    }

    /// <summary>
    /// Telegram Webhook Handler
    /// Receives updates from Telegram Bot API
    /// </summary>
    [HttpPost("webhook")]
    public async Task<IActionResult> HandleWebhook([FromBody] TelegramUpdate update)
    {
        // Always return 200 OK immediately to acknowledge receipt
        // Process message asynchronously

        if (update == null)
        {
            return Ok();
        }

        _logger.LogInformation("Received Telegram update {UpdateId}", update.UpdateId);

        try
        {
            await _botService.ProcessUpdateAsync(update);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing Telegram update {UpdateId}", update.UpdateId);
        }

        return Ok();
    }

    /// <summary>
    /// Test endpoint to verify webhook is working
    /// </summary>
    [HttpGet("webhook")]
    public IActionResult WebhookInfo()
    {
        return Ok(new { status = "Telegram webhook is active", timestamp = DateTime.UtcNow });
    }

    /// <summary>
    /// Test endpoint to parse commands (for development)
    /// </summary>
    [HttpPost("test/parse")]
    public IActionResult TestParse([FromBody] TestParseRequest request, [FromServices] ITelegramCommandParser parser)
    {
        if (!HttpContext.Request.Host.Host.Contains("localhost"))
        {
            return NotFound();
        }

        var results = request.Messages.Select(message =>
        {
            var command = parser.Parse(message);
            return new
            {
                input = message,
                isValid = command.IsValid,
                commandType = command.CommandType,
                productCode = command.ProductCode,
                amount = command.Amount,
                error = command.ErrorMessage
            };
        }).ToList();

        return Ok(new { results });
    }
}

public class TestParseRequest
{
    public List<string> Messages { get; set; } = new();
}
