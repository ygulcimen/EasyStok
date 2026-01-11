using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StokSync.Core.Interfaces;
using StokSync.API.DTOs;
using StokSync.API.Filters;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[RequireActiveSubscription]
public class PlatformsController : ControllerBase
{
    private readonly IPlatformService _platformService;

    public PlatformsController(IPlatformService platformService)
    {
        _platformService = platformService;
    }

    private int GetUserId()
    {
        var userIdClaim = User.FindFirst("UserId")?.Value;
        return int.Parse(userIdClaim!);
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var userId = GetUserId();
        var connections = await _platformService.GetAllConnectionsAsync(userId);

        // Only return active connections
        var response = connections
            .Where(c => c.IsActive)
            .Select(c => new PlatformConnectionResponse
            {
                Id = c.Id,
                PlatformType = c.PlatformType.ToString(),
                IsActive = c.IsActive,
                LastSyncAt = c.LastSyncAt,
                LastOrderFetchAt = c.LastOrderFetchAt,
                CreatedAt = c.CreatedAt
            }).ToList();

        return Ok(response);
    }

    [HttpPost("trendyol/connect")]
    public async Task<IActionResult> ConnectTrendyol([FromBody] ConnectTrendyolRequest request)
    {
        var userId = GetUserId();

        try
        {
            var connection = await _platformService.ConnectTrendyolAsync(
                userId,
                request.ApiKey,
                request.ApiSecret,
                request.SupplierId
            );

            if (connection == null)
            {
                return BadRequest(new { error = "Failed to connect to Trendyol" });
            }

            var response = new PlatformConnectionResponse
            {
                Id = connection.Id,
                PlatformType = connection.PlatformType.ToString(),
                IsActive = connection.IsActive,
                LastSyncAt = connection.LastSyncAt,
                LastOrderFetchAt = connection.LastOrderFetchAt,
                CreatedAt = connection.CreatedAt
            };

            return Ok(response);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("hepsiburada/connect")]
    public async Task<IActionResult> ConnectHepsiburada([FromBody] ConnectHepsiburadaRequest request)
    {
        var userId = GetUserId();

        try
        {
            var connection = await _platformService.ConnectHepsiburadaAsync(
                userId,
                request.Username,
                request.Password,
                request.MerchantId,
                request.UserAgent
            );

            if (connection == null)
            {
                return BadRequest(new { error = "Failed to connect to Hepsiburada" });
            }

            var response = new PlatformConnectionResponse
            {
                Id = connection.Id,
                PlatformType = connection.PlatformType.ToString(),
                IsActive = connection.IsActive,
                LastSyncAt = connection.LastSyncAt,
                LastOrderFetchAt = connection.LastOrderFetchAt,
                CreatedAt = connection.CreatedAt
            };

            return Ok(response);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Disconnect(int id)
    {
        var userId = GetUserId();
        var success = await _platformService.DisconnectPlatformAsync(id, userId);

        if (!success)
        {
            return NotFound(new { error = "Platform connection not found" });
        }

        return Ok(new { message = "Platform disconnected successfully" });
    }

    [HttpPost("{id}/test")]
    public async Task<IActionResult> TestConnection(int id)
    {
        var userId = GetUserId();
        var success = await _platformService.TestConnectionAsync(id, userId);

        if (!success)
        {
            return BadRequest(new { error = "Connection test failed" });
        }

        return Ok(new { message = "Connection is active (actual API test coming in Week 2)" });
    }
}
