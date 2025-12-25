using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StokSync.API.DTOs;
using StokSync.Infrastructure.Data;
using System.Security.Claims;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class StockMovementController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<StockMovementController> _logger;

    public StockMovementController(ApplicationDbContext context, ILogger<StockMovementController> logger)
    {
        _context = context;
        _logger = logger;
    }

    private int GetUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.Parse(userIdClaim!);
    }

    [HttpGet]
    public async Task<ActionResult<StockMovementListResponse>> GetMovements(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? source = null,
        [FromQuery] int? productId = null,
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null)
    {
        try
        {
            var userId = GetUserId();

            var query = _context.StockMovements
                .Include(m => m.Product)
                .Where(m => m.Product.UserId == userId);

            // Apply filters
            if (!string.IsNullOrEmpty(source))
            {
                query = query.Where(m => m.Source == source);
            }

            if (productId.HasValue)
            {
                query = query.Where(m => m.ProductId == productId.Value);
            }

            if (startDate.HasValue)
            {
                query = query.Where(m => m.CreatedAt >= startDate.Value);
            }

            if (endDate.HasValue)
            {
                query = query.Where(m => m.CreatedAt <= endDate.Value);
            }

            var totalCount = await query.CountAsync();
            var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

            var movements = await query
                .OrderByDescending(m => m.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(m => new StockMovementResponse
                {
                    Id = m.Id,
                    ProductId = m.ProductId,
                    ProductName = m.Product.Name,
                    ProductSKU = m.Product.MasterSKU,
                    PreviousStock = m.PreviousStock,
                    NewStock = m.NewStock,
                    Change = m.Change,
                    Source = m.Source,
                    SourceDisplay = GetSourceDisplay(m.Source),
                    Note = m.Note,
                    CreatedAt = m.CreatedAt
                })
                .ToListAsync();

            // Get summary for all movements (not just current page)
            var allMovementsQuery = _context.StockMovements
                .Include(m => m.Product)
                .Where(m => m.Product.UserId == userId);

            var summary = new StockMovementSummary
            {
                TotalMovements = await allMovementsQuery.CountAsync(),
                TotalAdded = await allMovementsQuery.Where(m => m.Change > 0).SumAsync(m => m.Change),
                TotalRemoved = await allMovementsQuery.Where(m => m.Change < 0).SumAsync(m => Math.Abs(m.Change)),
                WebMovements = await allMovementsQuery.CountAsync(m => m.Source == "web"),
                WhatsAppMovements = await allMovementsQuery.CountAsync(m => m.Source == "whatsapp"),
                SyncMovements = await allMovementsQuery.CountAsync(m => m.Source == "sync"),
                OrderMovements = await allMovementsQuery.CountAsync(m => m.Source == "order")
            };

            return Ok(new StockMovementListResponse
            {
                Movements = movements,
                Page = page,
                PageSize = pageSize,
                TotalCount = totalCount,
                TotalPages = totalPages,
                Summary = summary
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting stock movements");
            return StatusCode(500, new { message = "An error occurred while getting stock movements" });
        }
    }

    [HttpGet("product/{productId}")]
    public async Task<ActionResult<List<StockMovementResponse>>> GetProductMovements(int productId)
    {
        try
        {
            var userId = GetUserId();

            // Verify product belongs to user
            var product = await _context.Products
                .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

            if (product == null)
            {
                return NotFound(new { message = "Product not found" });
            }

            var movements = await _context.StockMovements
                .Where(m => m.ProductId == productId)
                .OrderByDescending(m => m.CreatedAt)
                .Take(50) // Last 50 movements for a product
                .Select(m => new StockMovementResponse
                {
                    Id = m.Id,
                    ProductId = m.ProductId,
                    ProductName = product.Name,
                    ProductSKU = product.MasterSKU,
                    PreviousStock = m.PreviousStock,
                    NewStock = m.NewStock,
                    Change = m.Change,
                    Source = m.Source,
                    SourceDisplay = GetSourceDisplay(m.Source),
                    Note = m.Note,
                    CreatedAt = m.CreatedAt
                })
                .ToListAsync();

            return Ok(movements);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting product stock movements");
            return StatusCode(500, new { message = "An error occurred while getting product stock movements" });
        }
    }

    [HttpGet("summary")]
    public async Task<ActionResult<StockMovementSummary>> GetSummary()
    {
        try
        {
            var userId = GetUserId();

            var query = _context.StockMovements
                .Include(m => m.Product)
                .Where(m => m.Product.UserId == userId);

            var summary = new StockMovementSummary
            {
                TotalMovements = await query.CountAsync(),
                TotalAdded = await query.Where(m => m.Change > 0).SumAsync(m => m.Change),
                TotalRemoved = await query.Where(m => m.Change < 0).SumAsync(m => Math.Abs(m.Change)),
                WebMovements = await query.CountAsync(m => m.Source == "web"),
                WhatsAppMovements = await query.CountAsync(m => m.Source == "whatsapp"),
                SyncMovements = await query.CountAsync(m => m.Source == "sync"),
                OrderMovements = await query.CountAsync(m => m.Source == "order")
            };

            return Ok(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting stock movement summary");
            return StatusCode(500, new { message = "An error occurred while getting summary" });
        }
    }

    private static string GetSourceDisplay(string source)
    {
        return source switch
        {
            "web" => "Web Panel",
            "whatsapp" => "WhatsApp",
            "sync" => "Platform Senkron",
            "order" => "Siparis",
            "manual" => "Manuel",
            _ => source
        };
    }
}
