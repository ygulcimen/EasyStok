using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StokSync.Core.DTOs;
using StokSync.Core.Entities;
using StokSync.Core.Interfaces;
using StokSync.API.Filters;
using System.Security.Claims;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[RequireActiveSubscription]
public class AlertsController : ControllerBase
{
    private readonly IAlertService _alertService;
    private readonly ILogger<AlertsController> _logger;

    public AlertsController(IAlertService alertService, ILogger<AlertsController> logger)
    {
        _alertService = alertService;
        _logger = logger;
    }

    private int GetUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.Parse(userIdClaim!);
    }

    /// <summary>
    /// Get all alerts for the current user
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<AlertListResponseDto>> GetAlerts(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] AlertSeverity? severity = null,
        [FromQuery] bool includeRead = false,
        [FromQuery] bool includeDismissed = false)
    {
        var userId = GetUserId();
        var result = await _alertService.GetAlertsAsync(userId, page, pageSize, severity, includeRead, includeDismissed);
        return Ok(result);
    }

    /// <summary>
    /// Get alert summary (counts by severity)
    /// </summary>
    [HttpGet("summary")]
    public async Task<ActionResult<AlertSummaryDto>> GetSummary()
    {
        var userId = GetUserId();
        var result = await _alertService.GetAlertSummaryAsync(userId);
        return Ok(result);
    }

    /// <summary>
    /// Get a specific alert by ID
    /// </summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<AlertDto>> GetAlert(int id)
    {
        var userId = GetUserId();
        var alert = await _alertService.GetAlertByIdAsync(userId, id);

        if (alert == null)
            return NotFound(new { message = "Alert not found" });

        return Ok(alert);
    }

    /// <summary>
    /// Mark alerts as read
    /// </summary>
    [HttpPost("read")]
    public async Task<ActionResult> MarkAsRead([FromBody] MarkAlertReadRequest request)
    {
        var userId = GetUserId();
        await _alertService.MarkAsReadAsync(userId, request.AlertIds);
        return Ok(new { message = "Alerts marked as read" });
    }

    /// <summary>
    /// Mark all alerts as read
    /// </summary>
    [HttpPost("read-all")]
    public async Task<ActionResult> MarkAllAsRead()
    {
        var userId = GetUserId();
        await _alertService.MarkAllAsReadAsync(userId);
        return Ok(new { message = "All alerts marked as read" });
    }

    /// <summary>
    /// Dismiss alerts
    /// </summary>
    [HttpPost("dismiss")]
    public async Task<ActionResult> DismissAlerts([FromBody] DismissAlertRequest request)
    {
        var userId = GetUserId();
        await _alertService.DismissAlertsAsync(userId, request.AlertIds);
        return Ok(new { message = "Alerts dismissed" });
    }

    /// <summary>
    /// Generate alerts for the current user (manual trigger)
    /// </summary>
    [HttpPost("generate")]
    public async Task<ActionResult> GenerateAlerts()
    {
        var userId = GetUserId();
        var count = await _alertService.GenerateAlertsForUserAsync(userId);
        return Ok(new { message = $"{count} alerts generated", count });
    }

    /// <summary>
    /// Get product analytics with sales predictions
    /// </summary>
    [HttpGet("analytics")]
    public async Task<ActionResult<List<ProductAnalytics>>> GetProductAnalytics()
    {
        var userId = GetUserId();
        var analytics = await _alertService.GetProductAnalyticsAsync(userId);
        return Ok(analytics);
    }
}
