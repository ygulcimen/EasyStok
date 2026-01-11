using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StokSync.Core.Interfaces;
using StokSync.Core.DTOs;
using StokSync.Core.Enums;
using StokSync.API.DTOs;
using StokSync.API.Filters;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[RequireActiveSubscription]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;
    private readonly ITrendyolService _trendyolService;
    private readonly IPlatformService _platformService;

    public OrdersController(
        IOrderService orderService,
        ITrendyolService trendyolService,
        IPlatformService platformService)
    {
        _orderService = orderService;
        _trendyolService = trendyolService;
        _platformService = platformService;
    }

    private int GetUserId()
    {
        var userIdClaim = User.FindFirst("UserId")?.Value;
        return int.Parse(userIdClaim!);
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null,
        [FromQuery] string? search = null)
    {
        var userId = GetUserId();
        var (orders, totalCount) = await _orderService.GetOrdersAsync(userId, page, pageSize, status, search);
        var (totalRevenue, monthlySales, todayOrdersCount, pendingOrdersCount) = await _orderService.GetOrderStatsAsync(userId);

        Console.WriteLine($"DEBUG: Found {orders.Count} orders (page {page}, total {totalCount}) for user {userId}");

        var response = orders.Select(o => new OrderResponse
        {
            Id = o.Id,
            PlatformOrderId = o.PlatformOrderId,
            OrderNumber = o.OrderNumber,
            PlatformConnectionId = o.PlatformConnectionId,
            PlatformType = o.PlatformConnection.PlatformType.ToString(),
            OrderDate = o.OrderDate,
            Status = o.Status.ToString(),
            InternalStatus = o.InternalStatus.ToString(),
            ProcessedAt = o.ProcessedAt,
            ProcessedItemCount = o.ProcessedItemCount,
            ProcessingError = o.ProcessingError,
            TotalAmount = o.TotalAmount,
            CustomerName = o.CustomerName,
            CustomerEmail = o.CustomerEmail,
            CustomerPhone = o.CustomerPhone,
            CustomerAddress = o.CustomerAddress,
            ShippingAddress = o.CustomerAddress,
            Notes = o.Notes,
            CreatedAt = o.CreatedAt,
            Items = o.OrderItems.Select(oi => new OrderItemResponse
            {
                Id = oi.Id,
                ProductName = oi.ProductName,
                SKU = oi.SKU,
                Quantity = oi.Quantity,
                UnitPrice = oi.UnitPrice,
                TotalPrice = oi.TotalPrice
            }).ToList()
        }).ToList();

        return Ok(new
        {
            data = response,
            page,
            pageSize,
            totalCount,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize),
            totalRevenue,
            monthlySales,
            todayOrdersCount,
            pendingOrdersCount
        });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var userId = GetUserId();
        var order = await _orderService.GetOrderByIdAsync(id, userId);

        if (order == null)
        {
            return NotFound(new { error = "Order not found" });
        }

        var response = new OrderResponse
        {
            Id = order.Id,
            PlatformOrderId = order.PlatformOrderId,
            OrderNumber = order.OrderNumber,
            PlatformConnectionId = order.PlatformConnectionId,
            PlatformType = order.PlatformConnection.PlatformType.ToString(),
            OrderDate = order.OrderDate,
            Status = order.Status.ToString(),
            InternalStatus = order.InternalStatus.ToString(),
            ProcessedAt = order.ProcessedAt,
            ProcessedItemCount = order.ProcessedItemCount,
            ProcessingError = order.ProcessingError,
            TotalAmount = order.TotalAmount,
            CustomerName = order.CustomerName,
            CustomerEmail = order.CustomerEmail,
            CustomerPhone = order.CustomerPhone,
            CustomerAddress = order.CustomerAddress,
            ShippingAddress = order.CustomerAddress,
            Notes = order.Notes,
            CreatedAt = order.CreatedAt,
            Items = order.OrderItems.Select(oi => new OrderItemResponse
            {
                Id = oi.Id,
                ProductName = oi.ProductName,
                SKU = oi.SKU,
                Quantity = oi.Quantity,
                UnitPrice = oi.UnitPrice,
                TotalPrice = oi.TotalPrice
            }).ToList()
        };

        return Ok(response);
    }

    [HttpPost("sync")]
    public async Task<IActionResult> SyncOrders([FromBody] SyncOrdersRequest? request = null)
    {
        var userId = GetUserId();

        var syncedCount = await _orderService.SyncOrdersFromAllPlatformsAsync(
            userId,
            request?.StartDate,
            request?.EndDate,
            request?.SkipStockProcessing ?? false
        );

        var statusNote = request?.SkipStockProcessing == true
            ? " (marked as Skipped - stock will not be affected)"
            : " (will be processed for stock deduction)";

        return Ok(new
        {
            message = $"Successfully synced {syncedCount} new orders from all platforms{statusNote}",
            syncedCount = syncedCount,
            skipStockProcessing = request?.SkipStockProcessing ?? false
        });
    }

    [HttpPost("sync/{platformConnectionId}")]
    public async Task<IActionResult> SyncOrdersFromPlatform(int platformConnectionId, [FromBody] SyncOrdersRequest? request = null)
    {
        var userId = GetUserId();

        var syncedCount = await _orderService.SyncOrdersFromPlatformAsync(
            userId,
            platformConnectionId,
            request?.StartDate,
            request?.EndDate,
            request?.SkipStockProcessing ?? false
        );

        var statusNote = request?.SkipStockProcessing == true
            ? " (marked as Skipped - stock will not be affected)"
            : " (will be processed for stock deduction)";

        return Ok(new
        {
            message = $"Successfully synced {syncedCount} new orders from the platform{statusNote}",
            syncedCount = syncedCount,
            skipStockProcessing = request?.SkipStockProcessing ?? false
        });
    }

    // ============================================
    // TRENDYOL ORDER INTEGRATION - ESSENTIAL SERVICES
    // ============================================

    [HttpGet("trendyol/shipment-packages")]
    public async Task<IActionResult> GetShipmentPackages(
        [FromQuery] int platformConnectionId,
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null,
        [FromQuery] string? status = null,
        [FromQuery] string? orderNumber = null,
        [FromQuery] int page = 0,
        [FromQuery] int size = 50)
    {
        var userId = GetUserId();
        var connection = await _platformService.GetConnectionByIdAsync(platformConnectionId, userId);

        if (connection == null || connection.PlatformType != PlatformType.Trendyol)
        {
            return NotFound(new { error = "Trendyol connection not found" });
        }

        try
        {
            var credentials = await _platformService.GetDecryptedCredentialsAsync(connection);

            var filter = new TrendyolOrderFilterRequest
            {
                StartDate = startDate,
                EndDate = endDate,
                Status = status,
                OrderNumber = orderNumber,
                Page = page,
                Size = size
            };

            var result = await _trendyolService.GetShipmentPackagesAsync(
                credentials["ApiKey"],
                credentials["ApiSecret"],
                credentials["SupplierId"],
                filter
            );

            return Ok(result);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = "Failed to fetch shipment packages", details = ex.Message });
        }
    }

    [HttpPut("trendyol/shipment-packages/{packageId}/status")]
    public async Task<IActionResult> UpdatePackageStatus(
        long packageId,
        [FromQuery] int platformConnectionId,
        [FromBody] TrendyolUpdatePackageRequest request)
    {
        var userId = GetUserId();
        var connection = await _platformService.GetConnectionByIdAsync(platformConnectionId, userId);

        if (connection == null || connection.PlatformType != PlatformType.Trendyol)
        {
            return NotFound(new { error = "Trendyol connection not found" });
        }

        try
        {
            var credentials = await _platformService.GetDecryptedCredentialsAsync(connection);

            var result = await _trendyolService.UpdatePackageStatusAsync(
                credentials["ApiKey"],
                credentials["ApiSecret"],
                credentials["SupplierId"],
                packageId,
                request
            );

            if (!result.Success)
            {
                return BadRequest(new { error = result.Message });
            }

            return Ok(result);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = "Failed to update package status", details = ex.Message });
        }
    }

    // DEBUG ENDPOINT - Remove after testing
    [HttpGet("debug/all-orders")]
    public async Task<IActionResult> GetAllOrdersDebug()
    {
        var allOrders = await _orderService.GetAllOrdersDebugAsync();

        var stats = allOrders
            .GroupBy(o => o.UserId)
            .Select(g => new { UserId = g.Key, OrderCount = g.Count() })
            .ToList();

        return Ok(new
        {
            totalOrders = allOrders.Count,
            ordersByUser = stats,
            orders = allOrders.Select(o => new
            {
                o.Id,
                o.UserId,
                o.OrderNumber,
                o.PlatformOrderId,
                o.OrderDate,
                o.Status
            })
        });
    }
}
