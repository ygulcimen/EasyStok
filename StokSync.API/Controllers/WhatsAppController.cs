using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using StokSync.Core.DTOs;
using StokSync.Core.Interfaces;
using StokSync.Infrastructure.Services;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WhatsAppController : ControllerBase
{
    private readonly IWhatsAppService _whatsAppService;
    private readonly IWhatsAppSessionService _sessionService;
    private readonly IWhatsAppBotService _botService;
    private readonly IFuzzyCommandParser _fuzzyParser;
    private readonly IConfiguration _configuration;
    private readonly ILogger<WhatsAppController> _logger;

    public WhatsAppController(
        IWhatsAppService whatsAppService,
        IWhatsAppSessionService sessionService,
        IWhatsAppBotService botService,
        IFuzzyCommandParser fuzzyParser,
        IConfiguration configuration,
        ILogger<WhatsAppController> logger)
    {
        _whatsAppService = whatsAppService;
        _sessionService = sessionService;
        _botService = botService;
        _fuzzyParser = fuzzyParser;
        _configuration = configuration;
        _logger = logger;
    }

    /// <summary>
    /// WhatsApp Webhook Verification (GET request from Meta)
    /// </summary>
    [HttpGet("webhook")]
    public IActionResult VerifyWebhook(
        [FromQuery(Name = "hub.mode")] string? mode,
        [FromQuery(Name = "hub.verify_token")] string? token,
        [FromQuery(Name = "hub.challenge")] string? challenge)
    {
        var verifyToken = _configuration["WhatsApp:VerifyToken"];

        if (mode == "subscribe" && token == verifyToken)
        {
            _logger.LogInformation("WhatsApp webhook verified successfully");
            return Ok(challenge);
        }

        _logger.LogWarning("WhatsApp webhook verification failed. Mode: {Mode}, Token match: {Match}",
            mode, token == verifyToken);
        return Forbid();
    }

    /// <summary>
    /// WhatsApp Webhook Handler (POST request for incoming messages)
    /// Now uses interactive bot flow with buttons and lists
    /// </summary>
    [HttpPost("webhook")]
    public async Task<IActionResult> HandleWebhook([FromBody] WhatsAppWebhookPayload payload)
    {
        // Always return 200 OK immediately to acknowledge receipt
        // Process messages asynchronously

        if (payload?.Entry == null)
        {
            return Ok();
        }

        foreach (var entry in payload.Entry)
        {
            foreach (var change in entry.Changes)
            {
                if (change.Value?.Messages == null)
                    continue;

                foreach (var message in change.Value.Messages)
                {
                    await ProcessMessageAsync(message);
                }
            }
        }

        return Ok();
    }

    private async Task ProcessMessageAsync(WhatsAppMessage message)
    {
        try
        {
            var phoneNumber = message.From;

            _logger.LogInformation("Received WhatsApp message from {From}, type: {Type}",
                phoneNumber, message.Type);

            // Process all message types through the bot service
            // Bot service handles: text, interactive (button_reply, list_reply)
            await _botService.ProcessMessageAsync(phoneNumber, message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing WhatsApp message from {From}", message.From);

            try
            {
                await _whatsAppService.SendMessageAsync(message.From,
                    "Bir hata olustu. Lutfen tekrar deneyin.");
                await _botService.SendMainMenuAsync(message.From);
            }
            catch
            {
                // Ignore errors when sending error message
            }
        }
    }

    /// <summary>
    /// Test endpoint to simulate WhatsApp message (for development)
    /// Now with fuzzy parsing support
    /// </summary>
    [HttpPost("test")]
    public async Task<IActionResult> TestMessage([FromBody] TestMessageRequest request)
    {
        if (!HttpContext.Request.Host.Host.Contains("localhost"))
        {
            return NotFound();
        }

        // Use fuzzy parser
        var command = _fuzzyParser.Parse(request.Message);

        if (!command.IsValid)
        {
            return Ok(new
            {
                parsed = new
                {
                    isValid = false,
                    rawMessage = request.Message,
                    error = command.ErrorMessage
                },
                help = _whatsAppService.GetHelpMessage()
            });
        }

        string response;

        switch (command.CommandType)
        {
            case "yardim":
                response = _whatsAppService.GetHelpMessage();
                break;

            case "stoklar":
                var lowStockProducts = await _whatsAppService.GetLowStockProductsAsync(request.UserId);
                response = _whatsAppService.FormatLowStockResponse(lowStockProducts);
                break;

            case "stok":
                if (command.StockChange.HasValue)
                {
                    var updateResult = await _whatsAppService.UpdateStockAsync(
                        request.UserId,
                        command.ProductCode!,
                        command.StockChange.Value);
                    response = _whatsAppService.FormatStockUpdateResponse(updateResult);
                }
                else
                {
                    var queryResult = await _whatsAppService.QueryStockAsync(
                        request.UserId,
                        command.ProductCode!);
                    response = _whatsAppService.FormatStockResponse(queryResult);
                }
                break;

            default:
                response = _whatsAppService.GetHelpMessage();
                break;
        }

        return Ok(new
        {
            parsed = new
            {
                isValid = command.IsValid,
                rawMessage = request.Message,
                commandType = command.CommandType,
                productCode = command.ProductCode,
                stockChange = command.StockChange
            },
            response
        });
    }

    /// <summary>
    /// Test the fuzzy parser without executing commands
    /// </summary>
    [HttpPost("test/parse")]
    public IActionResult TestParse([FromBody] TestParseRequest request)
    {
        if (!HttpContext.Request.Host.Host.Contains("localhost"))
        {
            return NotFound();
        }

        var results = request.Messages.Select(message =>
        {
            var command = _fuzzyParser.Parse(message);
            return new
            {
                input = message,
                isValid = command.IsValid,
                commandType = command.CommandType,
                productCode = command.ProductCode,
                stockChange = command.StockChange,
                error = command.ErrorMessage
            };
        }).ToList();

        return Ok(new { results });
    }
}

public class TestMessageRequest
{
    public int UserId { get; set; }
    public string Message { get; set; } = string.Empty;
}

public class TestParseRequest
{
    public List<string> Messages { get; set; } = new();
}
