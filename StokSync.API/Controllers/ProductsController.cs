using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using StokSync.Core.Interfaces;
using StokSync.API.DTOs;
using StokSync.API.Filters;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[RequireActiveSubscription]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public ProductsController(IProductService productService)
    {
        _productService = productService;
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
        var products = await _productService.GetAllProductsAsync(userId);

        var response = products.Select(p => new ProductResponse
        {
            Id = p.Id,
            MasterSKU = p.MasterSKU,
            Name = p.Name,
            MasterStock = p.MasterStock,
            SafetyStock = p.SafetyStock,
            CreatedAt = p.CreatedAt,
            UpdatedAt = p.UpdatedAt,
            Mappings = p.ProductMappings.Select(pm => new ProductMappingResponse
            {
                Id = pm.Id,
                PlatformConnectionId = pm.PlatformConnectionId,
                PlatformType = pm.PlatformConnection.PlatformType.ToString(),
                PlatformProductId = pm.PlatformProductId,
                PlatformBarcode = pm.PlatformBarcode,
                CurrentStockOnPlatform = pm.CurrentStockOnPlatform,
                LastSyncedAt = pm.LastSyncedAt
            }).ToList()
        }).ToList();

        return Ok(response);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var userId = GetUserId();
        var product = await _productService.GetProductByIdAsync(id, userId);

        if (product == null)
        {
            return NotFound(new { error = "Product not found" });
        }

        var response = new ProductResponse
        {
            Id = product.Id,
            MasterSKU = product.MasterSKU,
            Name = product.Name,
            MasterStock = product.MasterStock,
            SafetyStock = product.SafetyStock,
            CreatedAt = product.CreatedAt,
            UpdatedAt = product.UpdatedAt,
            Mappings = product.ProductMappings.Select(pm => new ProductMappingResponse
            {
                Id = pm.Id,
                PlatformConnectionId = pm.PlatformConnectionId,
                PlatformType = pm.PlatformConnection.PlatformType.ToString(),
                PlatformProductId = pm.PlatformProductId,
                PlatformBarcode = pm.PlatformBarcode,
                CurrentStockOnPlatform = pm.CurrentStockOnPlatform,
                LastSyncedAt = pm.LastSyncedAt
            }).ToList()
        };

        return Ok(response);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateProductRequest request)
    {
        var userId = GetUserId();

        try
        {
            var product = await _productService.CreateProductAsync(
                userId,
                request.MasterSKU,
                request.Name,
                request.MasterStock,
                request.SafetyStock
            );

            var response = new ProductResponse
            {
                Id = product.Id,
                MasterSKU = product.MasterSKU,
                Name = product.Name,
                MasterStock = product.MasterStock,
                SafetyStock = product.SafetyStock,
                CreatedAt = product.CreatedAt,
                UpdatedAt = product.UpdatedAt,
                Mappings = new List<ProductMappingResponse>()
            };

            return CreatedAtAction(nameof(GetById), new { id = product.Id }, response);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateProductRequest request)
    {
        var userId = GetUserId();

        var product = await _productService.UpdateProductAsync(
            id,
            userId,
            request.Name,
            request.MasterStock,
            request.SafetyStock
        );

        if (product == null)
        {
            return NotFound(new { error = "Product not found" });
        }

        // AUTO-SYNC: Push updated stock to all connected platforms
        var syncSuccess = await _productService.SyncProductStockAsync(id, userId);

        var response = new ProductResponse
        {
            Id = product.Id,
            MasterSKU = product.MasterSKU,
            Name = product.Name,
            MasterStock = product.MasterStock,
            SafetyStock = product.SafetyStock,
            CreatedAt = product.CreatedAt,
            UpdatedAt = product.UpdatedAt,
            Mappings = new List<ProductMappingResponse>(),
            SyncedToPlatforms = syncSuccess
        };

        return Ok(response);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var userId = GetUserId();
        var success = await _productService.DeleteProductAsync(id, userId);

        if (!success)
        {
            return NotFound(new { error = "Product not found" });
        }

        return Ok(new { message = "Product deleted successfully" });
    }

    [HttpPost("{id}/mappings")]
    public async Task<IActionResult> AddMapping(int id, [FromBody] AddProductMappingRequest request)
    {
        var userId = GetUserId();

        try
        {
            var mapping = await _productService.AddProductMappingAsync(
                id,
                userId,
                request.PlatformConnectionId,
                request.PlatformProductId,
                request.PlatformBarcode
            );

            if (mapping == null)
            {
                return BadRequest(new { error = "Failed to create mapping" });
            }

            var response = new ProductMappingResponse
            {
                Id = mapping.Id,
                PlatformConnectionId = mapping.PlatformConnectionId,
                PlatformType = mapping.PlatformConnection.PlatformType.ToString(),
                PlatformProductId = mapping.PlatformProductId,
                PlatformBarcode = mapping.PlatformBarcode,
                CurrentStockOnPlatform = mapping.CurrentStockOnPlatform,
                LastSyncedAt = mapping.LastSyncedAt
            };

            return Ok(response);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("{id}/sync")]
    public async Task<IActionResult> SyncStock(int id)
    {
        var userId = GetUserId();
        var success = await _productService.SyncProductStockAsync(id, userId);

        return Ok(new
        {
            message = success
                ? "Stock synchronized successfully to all platforms"
                : "Stock sync completed with some failures. Check sync logs for details.",
            allPlatformsSucceeded = success
        });
    }
}
