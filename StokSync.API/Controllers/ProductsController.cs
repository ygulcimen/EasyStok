using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.Text;
using System.Globalization;
using StokSync.Core.Interfaces;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.API.DTOs;
using StokSync.API.Filters;
using ClosedXML.Excel;

namespace StokSync.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[RequireActiveSubscription]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;
    private readonly IOrderProcessingService _orderProcessingService;

    public ProductsController(
        IProductService productService,
        IOrderProcessingService orderProcessingService)
    {
        _productService = productService;
        _orderProcessingService = orderProcessingService;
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
                AllocatedStock = pm.AllocatedStock,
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
                AllocatedStock = pm.AllocatedStock,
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

        try
        {
            var success = await _productService.DeleteProductAsync(id, userId);

            if (!success)
            {
                return NotFound(new { error = "Product not found" });
            }

            return Ok(new { message = "Product deleted successfully" });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error deleting product {id}: {ex.Message}");
            return StatusCode(500, new { error = "Failed to delete product", details = ex.Message });
        }
    }

    [HttpPost("bulk-delete")]
    public async Task<IActionResult> BulkDelete([FromBody] BulkDeleteRequest request)
    {
        var userId = GetUserId();

        try
        {
            var result = await _productService.BulkDeleteProductsAsync(request.ProductIds, userId);

            return Ok(new
            {
                message = $"{result.DeletedCount} products deleted successfully",
                deletedCount = result.DeletedCount,
                failedCount = result.FailedCount,
                failedIds = result.FailedIds
            });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error bulk deleting products: {ex.Message}");
            return StatusCode(500, new { error = "Failed to delete products", details = ex.Message });
        }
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
                AllocatedStock = mapping.AllocatedStock,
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

    /// <summary>
    /// Update master stock for a product
    /// </summary>
    [HttpPut("{id}/master-stock")]
    public async Task<IActionResult> UpdateMasterStock(int id, [FromBody] UpdateMasterStockRequest request)
    {
        var userId = GetUserId();

        var success = await _orderProcessingService.UpdateMasterStockAsync(
            userId,
            id,
            request.MasterStock,
            request.CapPlatformStocks);

        if (!success)
        {
            return NotFound(new { error = "Product not found" });
        }

        var product = await _productService.GetProductByIdAsync(id, userId);
        if (product == null)
        {
            return NotFound(new { error = "Product not found" });
        }

        return Ok(new
        {
            success = true,
            masterStock = product.MasterStock,
            message = request.CapPlatformStocks
                ? "Ana stok güncellendi, platform stokları kontrol edildi"
                : "Ana stok güncellendi"
        });
    }

    /// <summary>
    /// Update platform stock for a specific platform mapping
    /// </summary>
    [HttpPut("{id}/platform-stock")]
    public async Task<IActionResult> UpdatePlatformStock(int id, [FromBody] UpdatePlatformStockRequest request)
    {
        var userId = GetUserId();

        var product = await _productService.GetProductByIdAsync(id, userId);
        if (product == null)
        {
            return NotFound(new { error = "Product not found" });
        }

        // Validate: platform stock cannot exceed master stock
        if (request.AllocatedStock > product.MasterStock)
        {
            return BadRequest(new
            {
                error = "Platform stoğu ana stoktan büyük olamaz",
                maxAllowed = product.MasterStock
            });
        }

        var success = await _orderProcessingService.UpdatePlatformStockAsync(
            userId,
            id,
            request.PlatformConnectionId,
            request.AllocatedStock);

        if (!success)
        {
            return BadRequest(new { error = "Platform stoğu güncellenemedi" });
        }

        return Ok(new
        {
            success = true,
            allocatedStock = request.AllocatedStock,
            message = "Platform stoğu güncellendi ve senkronize edildi"
        });
    }

    /// <summary>
    /// Bulk update master stock and all platform stocks
    /// </summary>
    [HttpPut("{id}/bulk-stock")]
    public async Task<IActionResult> BulkUpdateStock(int id, [FromBody] BulkUpdateStockRequest request)
    {
        var userId = GetUserId();

        // Validate all platform stocks don't exceed master stock
        foreach (var platformStock in request.PlatformStocks)
        {
            if (platformStock.AllocatedStock > request.MasterStock)
            {
                return BadRequest(new
                {
                    error = $"Platform stoğu ({platformStock.AllocatedStock}) ana stoktan ({request.MasterStock}) büyük olamaz"
                });
            }
        }

        // Update master stock first
        var masterSuccess = await _orderProcessingService.UpdateMasterStockAsync(
            userId,
            id,
            request.MasterStock,
            capPlatformStocks: false); // Don't auto-cap, we'll set exact values

        if (!masterSuccess)
        {
            return NotFound(new { error = "Product not found" });
        }

        // Update each platform stock
        var results = new List<object>();
        foreach (var platformStock in request.PlatformStocks)
        {
            var success = await _orderProcessingService.UpdatePlatformStockAsync(
                userId,
                id,
                platformStock.PlatformConnectionId,
                platformStock.AllocatedStock);

            results.Add(new
            {
                platformConnectionId = platformStock.PlatformConnectionId,
                allocatedStock = platformStock.AllocatedStock,
                synced = success
            });
        }

        return Ok(new
        {
            success = true,
            masterStock = request.MasterStock,
            platformResults = results,
            message = "Stoklar güncellendi"
        });
    }

    // ==================== EXCEL EXPORT/IMPORT ====================

    /// <summary>
    /// Export all products to Excel (.xlsx)
    /// </summary>
    [HttpGet("export/excel")]
    public async Task<IActionResult> ExportToExcel()
    {
        var userId = GetUserId();
        var products = await _productService.GetProductsWithMappingsAsync(userId);

        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Ürünler");

        // Headers
        worksheet.Cell(1, 1).Value = "Barkod*";
        worksheet.Cell(1, 2).Value = "Ürün Adı*";
        worksheet.Cell(1, 3).Value = "SKU";
        worksheet.Cell(1, 4).Value = "Master Stok*";
        worksheet.Cell(1, 5).Value = "Güvenlik Stok";
        worksheet.Cell(1, 6).Value = "Satış Fiyatı";
        worksheet.Cell(1, 7).Value = "Trendyol Stok";
        worksheet.Cell(1, 8).Value = "Hepsiburada Stok";

        // Style headers
        var headerRange = worksheet.Range(1, 1, 1, 8);
        headerRange.Style.Font.Bold = true;
        headerRange.Style.Fill.BackgroundColor = XLColor.LightGray;

        // Data rows
        int row = 2;
        foreach (var product in products)
        {
            worksheet.Cell(row, 1).Value = product.Barcode ?? "";
            worksheet.Cell(row, 2).Value = product.Name;
            worksheet.Cell(row, 3).Value = product.MasterSKU ?? "";
            worksheet.Cell(row, 4).Value = product.MasterStock;
            worksheet.Cell(row, 5).Value = product.SafetyStock;
            worksheet.Cell(row, 6).Value = product.SalePrice;

            // Platform stocks (read-only for reference)
            var trendyolMapping = product.ProductMappings
                .FirstOrDefault(m => m.PlatformConnection?.PlatformType == PlatformType.Trendyol);
            var hbMapping = product.ProductMappings
                .FirstOrDefault(m => m.PlatformConnection?.PlatformType == PlatformType.Hepsiburada);

            worksheet.Cell(row, 7).Value = trendyolMapping?.CurrentStockOnPlatform ?? 0;
            worksheet.Cell(row, 8).Value = hbMapping?.CurrentStockOnPlatform ?? 0;

            row++;
        }

        // Auto-fit columns
        worksheet.Columns().AdjustToContents();

        // Add note about required fields
        worksheet.Cell(row + 2, 1).Value = "* = Zorunlu alan";
        worksheet.Cell(row + 3, 1).Value = "Not: Trendyol ve Hepsiburada stokları sadece referans içindir, import edilmez.";

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        stream.Position = 0;

        var fileName = $"urunler_{DateTime.Now:yyyyMMdd_HHmmss}.xlsx";
        return File(stream.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName);
    }

    /// <summary>
    /// Export all products to CSV
    /// </summary>
    [HttpGet("export/csv")]
    public async Task<IActionResult> ExportToCsv()
    {
        var userId = GetUserId();
        var products = await _productService.GetProductsWithMappingsAsync(userId);

        var sb = new StringBuilder();

        // Header
        sb.AppendLine("Barkod,Ürün Adı,SKU,Master Stok,Güvenlik Stok,Satış Fiyatı");

        // Data rows
        foreach (var product in products)
        {
            var barcode = EscapeCsvField(product.Barcode ?? "");
            var name = EscapeCsvField(product.Name);
            var sku = EscapeCsvField(product.MasterSKU ?? "");
            var masterStock = product.MasterStock;
            var safetyStock = product.SafetyStock;
            var salePrice = (product.SalePrice ?? 0m).ToString(CultureInfo.InvariantCulture);

            sb.AppendLine($"{barcode},{name},{sku},{masterStock},{safetyStock},{salePrice}");
        }

        var bytes = Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(sb.ToString())).ToArray();
        var fileName = $"urunler_{DateTime.Now:yyyyMMdd_HHmmss}.csv";
        return File(bytes, "text/csv; charset=utf-8", fileName);
    }

    /// <summary>
    /// Download Excel template for import
    /// </summary>
    [HttpGet("export/template")]
    public IActionResult DownloadTemplate()
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Ürünler");

        // Headers
        worksheet.Cell(1, 1).Value = "Barkod*";
        worksheet.Cell(1, 2).Value = "Ürün Adı*";
        worksheet.Cell(1, 3).Value = "SKU";
        worksheet.Cell(1, 4).Value = "Master Stok*";
        worksheet.Cell(1, 5).Value = "Güvenlik Stok";
        worksheet.Cell(1, 6).Value = "Satış Fiyatı";

        // Style headers
        var headerRange = worksheet.Range(1, 1, 1, 6);
        headerRange.Style.Font.Bold = true;
        headerRange.Style.Fill.BackgroundColor = XLColor.LightGray;

        // Example rows
        worksheet.Cell(2, 1).Value = "8680001234567";
        worksheet.Cell(2, 2).Value = "Örnek Ürün 1";
        worksheet.Cell(2, 3).Value = "SKU-001";
        worksheet.Cell(2, 4).Value = 50;
        worksheet.Cell(2, 5).Value = 5;
        worksheet.Cell(2, 6).Value = 149.90;

        worksheet.Cell(3, 1).Value = "8680009876543";
        worksheet.Cell(3, 2).Value = "Örnek Ürün 2";
        worksheet.Cell(3, 3).Value = "SKU-002";
        worksheet.Cell(3, 4).Value = 30;
        worksheet.Cell(3, 5).Value = 3;
        worksheet.Cell(3, 6).Value = 99.90;

        // Auto-fit columns
        worksheet.Columns().AdjustToContents();

        // Instructions
        worksheet.Cell(5, 1).Value = "* = Zorunlu alan";
        worksheet.Cell(6, 1).Value = "Barkod: Ürünü tanımlayan benzersiz kod (zorunlu)";
        worksheet.Cell(7, 1).Value = "Ürün Adı: Ürünün adı (zorunlu)";
        worksheet.Cell(8, 1).Value = "SKU: Stok kodu (opsiyonel)";
        worksheet.Cell(9, 1).Value = "Master Stok: Depodaki toplam stok (zorunlu)";
        worksheet.Cell(10, 1).Value = "Güvenlik Stok: Minimum stok uyarı seviyesi (varsayılan: 0)";
        worksheet.Cell(11, 1).Value = "Satış Fiyatı: Ürün satış fiyatı (opsiyonel)";

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        stream.Position = 0;

        return File(stream.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "urun_sablonu.xlsx");
    }

    /// <summary>
    /// Preview Excel import (parse and validate, don't apply)
    /// </summary>
    [HttpPost("import/preview")]
    public async Task<IActionResult> PreviewImport(IFormFile file)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { error = "Dosya seçilmedi" });
        }

        var userId = GetUserId();
        var response = new ExcelImportPreviewResponse();

        try
        {
            // Get existing products for matching
            var existingProducts = await _productService.GetAllProductsAsync(userId);
            var barcodeToProduct = new Dictionary<string, Product>(StringComparer.OrdinalIgnoreCase);
            foreach (var p in existingProducts)
            {
                if (!string.IsNullOrEmpty(p.Barcode) && !barcodeToProduct.ContainsKey(p.Barcode))
                {
                    barcodeToProduct[p.Barcode] = p;
                }
            }

            using var stream = file.OpenReadStream();

            // Check file extension
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

            if (extension == ".xlsx" || extension == ".xls")
            {
                response = ParseExcelFile(stream, barcodeToProduct);
            }
            else if (extension == ".csv")
            {
                response = ParseCsvFile(stream, barcodeToProduct);
            }
            else
            {
                return BadRequest(new { error = "Desteklenmeyen dosya formatı. Excel (.xlsx) veya CSV (.csv) kullanın." });
            }

            return Ok(response);
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = $"Dosya işlenirken hata: {ex.Message}" });
        }
    }

    /// <summary>
    /// Apply Excel import (create/update products)
    /// </summary>
    [HttpPost("import/apply")]
    public async Task<IActionResult> ApplyImport([FromBody] ExcelImportApplyRequest request)
    {
        var userId = GetUserId();
        var result = new ExcelImportResult();

        // Get existing products for matching
        var existingProducts = await _productService.GetAllProductsAsync(userId);
        var barcodeToProduct = new Dictionary<string, Product>(StringComparer.OrdinalIgnoreCase);
        foreach (var p in existingProducts)
        {
            if (!string.IsNullOrEmpty(p.Barcode) && !barcodeToProduct.ContainsKey(p.Barcode))
            {
                barcodeToProduct[p.Barcode] = p;
            }
        }

        foreach (var row in request.Rows)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(row.Barcode))
                {
                    result.Failed++;
                    result.Errors.Add($"Barkod boş olamaz");
                    continue;
                }

                if (barcodeToProduct.TryGetValue(row.Barcode, out var existingProduct))
                {
                    // Update existing product
                    existingProduct.Name = row.Name;
                    existingProduct.MasterStock = row.MasterStock;
                    existingProduct.SafetyStock = row.SafetyStock;
                    if (row.SalePrice.HasValue)
                    {
                        existingProduct.SalePrice = row.SalePrice.Value;
                    }
                    if (!string.IsNullOrWhiteSpace(row.SKU))
                    {
                        existingProduct.MasterSKU = row.SKU;
                    }
                    existingProduct.UpdatedAt = DateTime.UtcNow;

                    await _productService.UpdateProductAsync(
                        existingProduct.Id, userId,
                        existingProduct.Name,
                        existingProduct.MasterStock,
                        existingProduct.SafetyStock);

                    result.Updated++;
                }
                else
                {
                    // Create new product
                    var newProduct = new Product
                    {
                        UserId = userId,
                        Barcode = row.Barcode,
                        Name = row.Name,
                        MasterSKU = row.SKU ?? row.Barcode,
                        MasterStock = row.MasterStock,
                        SafetyStock = row.SafetyStock,
                        SalePrice = row.SalePrice ?? 0,
                        Source = "manual",
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };

                    await _productService.CreateProductAsync(newProduct);
                    barcodeToProduct[row.Barcode] = newProduct;
                    result.Created++;
                }
            }
            catch (Exception ex)
            {
                result.Failed++;
                result.Errors.Add($"Barkod {row.Barcode}: {ex.Message}");
            }
        }

        return Ok(result);
    }

    // Helper methods
    private string EscapeCsvField(string field)
    {
        if (field.Contains(',') || field.Contains('"') || field.Contains('\n'))
        {
            return $"\"{field.Replace("\"", "\"\"")}\"";
        }
        return field;
    }

    private ExcelImportPreviewResponse ParseExcelFile(Stream stream, Dictionary<string, Product> barcodeToProduct)
    {
        var response = new ExcelImportPreviewResponse();

        using var workbook = new XLWorkbook(stream);
        var worksheet = workbook.Worksheets.First();
        var lastRow = worksheet.LastRowUsed()?.RowNumber() ?? 1;

        for (int row = 2; row <= lastRow; row++) // Skip header
        {
            var barcode = worksheet.Cell(row, 1).GetString().Trim();
            var name = worksheet.Cell(row, 2).GetString().Trim();
            var sku = worksheet.Cell(row, 3).GetString().Trim();
            var masterStockStr = worksheet.Cell(row, 4).GetString().Trim();
            var safetyStockStr = worksheet.Cell(row, 5).GetString().Trim();
            var salePriceStr = worksheet.Cell(row, 6).GetString().Trim();

            var previewRow = new ExcelImportPreviewRow
            {
                RowNumber = row,
                Barcode = barcode,
                Name = name,
                SKU = string.IsNullOrWhiteSpace(sku) ? null : sku
            };

            // Validate
            if (string.IsNullOrWhiteSpace(barcode))
            {
                previewRow.Action = "error";
                previewRow.ErrorMessage = "Barkod zorunludur";
                response.ErrorCount++;
                response.Rows.Add(previewRow);
                continue;
            }

            if (string.IsNullOrWhiteSpace(name))
            {
                previewRow.Action = "error";
                previewRow.ErrorMessage = "Ürün adı zorunludur";
                response.ErrorCount++;
                response.Rows.Add(previewRow);
                continue;
            }

            if (!int.TryParse(masterStockStr, out var masterStock) || masterStock < 0)
            {
                previewRow.Action = "error";
                previewRow.ErrorMessage = "Master stok geçerli bir pozitif sayı olmalıdır";
                response.ErrorCount++;
                response.Rows.Add(previewRow);
                continue;
            }

            previewRow.MasterStock = masterStock;
            previewRow.SafetyStock = int.TryParse(safetyStockStr, out var safetyStock) ? safetyStock : 0;
            previewRow.SalePrice = decimal.TryParse(salePriceStr, NumberStyles.Any, CultureInfo.InvariantCulture, out var salePrice) ? salePrice : null;

            // Check if exists
            if (barcodeToProduct.TryGetValue(barcode, out var existingProduct))
            {
                previewRow.Action = "update";
                previewRow.ExistingProductId = existingProduct.Id;
                previewRow.CurrentMasterStock = existingProduct.MasterStock;
                response.UpdateCount++;
            }
            else
            {
                previewRow.Action = "new";
                response.NewCount++;
            }

            response.Rows.Add(previewRow);
        }

        return response;
    }

    private ExcelImportPreviewResponse ParseCsvFile(Stream stream, Dictionary<string, Product> barcodeToProduct)
    {
        var response = new ExcelImportPreviewResponse();

        using var reader = new StreamReader(stream, Encoding.UTF8);
        var row = 1;

        // Skip header
        reader.ReadLine();
        row++;

        while (!reader.EndOfStream)
        {
            var line = reader.ReadLine();
            if (string.IsNullOrWhiteSpace(line)) continue;

            var fields = ParseCsvLine(line);
            if (fields.Length < 4)
            {
                response.Errors.Add($"Satır {row}: Yetersiz alan sayısı");
                response.ErrorCount++;
                row++;
                continue;
            }

            var barcode = fields[0].Trim();
            var name = fields[1].Trim();
            var sku = fields.Length > 2 ? fields[2].Trim() : "";
            var masterStockStr = fields[3].Trim();
            var safetyStockStr = fields.Length > 4 ? fields[4].Trim() : "0";
            var salePriceStr = fields.Length > 5 ? fields[5].Trim() : "";

            var previewRow = new ExcelImportPreviewRow
            {
                RowNumber = row,
                Barcode = barcode,
                Name = name,
                SKU = string.IsNullOrWhiteSpace(sku) ? null : sku
            };

            // Validate
            if (string.IsNullOrWhiteSpace(barcode))
            {
                previewRow.Action = "error";
                previewRow.ErrorMessage = "Barkod zorunludur";
                response.ErrorCount++;
                response.Rows.Add(previewRow);
                row++;
                continue;
            }

            if (string.IsNullOrWhiteSpace(name))
            {
                previewRow.Action = "error";
                previewRow.ErrorMessage = "Ürün adı zorunludur";
                response.ErrorCount++;
                response.Rows.Add(previewRow);
                row++;
                continue;
            }

            if (!int.TryParse(masterStockStr, out var masterStock) || masterStock < 0)
            {
                previewRow.Action = "error";
                previewRow.ErrorMessage = "Master stok geçerli bir pozitif sayı olmalıdır";
                response.ErrorCount++;
                response.Rows.Add(previewRow);
                row++;
                continue;
            }

            previewRow.MasterStock = masterStock;
            previewRow.SafetyStock = int.TryParse(safetyStockStr, out var safetyStock) ? safetyStock : 0;
            previewRow.SalePrice = decimal.TryParse(salePriceStr, NumberStyles.Any, CultureInfo.InvariantCulture, out var salePrice) ? salePrice : null;

            // Check if exists
            if (barcodeToProduct.TryGetValue(barcode, out var existingProduct))
            {
                previewRow.Action = "update";
                previewRow.ExistingProductId = existingProduct.Id;
                previewRow.CurrentMasterStock = existingProduct.MasterStock;
                response.UpdateCount++;
            }
            else
            {
                previewRow.Action = "new";
                response.NewCount++;
            }

            response.Rows.Add(previewRow);
            row++;
        }

        return response;
    }

    private string[] ParseCsvLine(string line)
    {
        var fields = new List<string>();
        var current = new StringBuilder();
        var inQuotes = false;

        for (int i = 0; i < line.Length; i++)
        {
            var c = line[i];

            if (inQuotes)
            {
                if (c == '"')
                {
                    if (i + 1 < line.Length && line[i + 1] == '"')
                    {
                        current.Append('"');
                        i++;
                    }
                    else
                    {
                        inQuotes = false;
                    }
                }
                else
                {
                    current.Append(c);
                }
            }
            else
            {
                if (c == '"')
                {
                    inQuotes = true;
                }
                else if (c == ',')
                {
                    fields.Add(current.ToString());
                    current.Clear();
                }
                else
                {
                    current.Append(c);
                }
            }
        }

        fields.Add(current.ToString());
        return fields.ToArray();
    }
}
