using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using StokSync.Core.Entities;
using StokSync.Core.Interfaces;
using StokSync.Core.DTOs;
using StokSync.Core.Enums;
using StokSync.Infrastructure.Data;

namespace StokSync.Infrastructure.Services;

public class ProductService : IProductService
{
    private readonly ApplicationDbContext _context;
    private readonly ITrendyolService _trendyolService;
    private readonly IHepsiburadaService _hepsiburadaService;
    private readonly IDataProtector _dataProtector;

    public ProductService(
        ApplicationDbContext context,
        ITrendyolService trendyolService,
        IHepsiburadaService hepsiburadaService,
        IDataProtectionProvider dataProtectionProvider)
    {
        _context = context;
        _trendyolService = trendyolService;
        _hepsiburadaService = hepsiburadaService;
        _dataProtector = dataProtectionProvider.CreateProtector("PlatformCredentials");
    }

    public async Task<List<Product>> GetAllProductsAsync(int userId)
    {
        return await _context.Products
            .Where(p => p.UserId == userId)
            .Include(p => p.ProductMappings)
                .ThenInclude(pm => pm.PlatformConnection)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();
    }

    public async Task<Product?> GetProductByIdAsync(int productId, int userId)
    {
        return await _context.Products
            .Where(p => p.Id == productId && p.UserId == userId)
            .Include(p => p.ProductMappings)
                .ThenInclude(pm => pm.PlatformConnection)
            .FirstOrDefaultAsync();
    }

    public async Task<Product?> GetProductByBarcodeAsync(string barcode, int userId)
    {
        return await _context.Products
            .Where(p => p.Barcode == barcode && p.UserId == userId)
            .Include(p => p.ProductMappings)
                .ThenInclude(pm => pm.PlatformConnection)
            .FirstOrDefaultAsync();
    }

    public async Task<Product> CreateProductAsync(int userId, string masterSKU, string name, int masterStock, int safetyStock)
    {
        // Check if SKU already exists for this user
        var existingProduct = await _context.Products
            .FirstOrDefaultAsync(p => p.UserId == userId && p.MasterSKU == masterSKU);

        if (existingProduct != null)
        {
            throw new InvalidOperationException($"Product with SKU '{masterSKU}' already exists");
        }

        var product = new Product
        {
            UserId = userId,
            MasterSKU = masterSKU,
            Name = name,
            MasterStock = masterStock,
            SafetyStock = safetyStock,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Products.Add(product);
        await _context.SaveChangesAsync();

        // Log initial stock movement
        if (masterStock > 0)
        {
            var movement = new StockMovement
            {
                ProductId = product.Id,
                UserId = userId,
                PreviousStock = 0,
                NewStock = masterStock,
                Change = masterStock,
                Source = "web",
                Note = "Urun olusturuldu",
                CreatedAt = DateTime.UtcNow
            };
            _context.StockMovements.Add(movement);
            await _context.SaveChangesAsync();
        }

        return product;
    }

    public async Task<Product> CreateProductAsync(Product product)
    {
        _context.Products.Add(product);
        await _context.SaveChangesAsync();

        // Log initial stock movement
        if (product.MasterStock > 0)
        {
            var movement = new StockMovement
            {
                ProductId = product.Id,
                UserId = product.UserId,
                PreviousStock = 0,
                NewStock = product.MasterStock,
                Change = product.MasterStock,
                Source = "web",
                Note = "Urun olusturuldu",
                CreatedAt = DateTime.UtcNow
            };
            _context.StockMovements.Add(movement);
            await _context.SaveChangesAsync();
        }

        return product;
    }

    public async Task<Product?> UpdateProductAsync(int productId, int userId, string name, int masterStock, int safetyStock)
    {
        var product = await _context.Products
            .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

        if (product == null)
        {
            return null;
        }

        // Log stock movement if stock changed
        if (product.MasterStock != masterStock)
        {
            var movement = new StockMovement
            {
                ProductId = productId,
                UserId = userId,
                PreviousStock = product.MasterStock,
                NewStock = masterStock,
                Change = masterStock - product.MasterStock,
                Source = "web",
                Note = "Stok guncellendi",
                CreatedAt = DateTime.UtcNow
            };
            _context.StockMovements.Add(movement);
        }

        product.Name = name;
        product.MasterStock = masterStock;
        product.SafetyStock = safetyStock;
        product.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return product;
    }

    public async Task<bool> DeleteProductAsync(int productId, int userId)
    {
        // First verify product exists and belongs to user
        var product = await _context.Products
            .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

        if (product == null)
        {
            return false;
        }

        // Use EF Core's ExecuteDeleteAsync for efficient bulk deletes
        await _context.ProductMappings
            .Where(pm => pm.ProductId == productId)
            .ExecuteDeleteAsync();

        await _context.StockMovements
            .Where(sm => sm.ProductId == productId)
            .ExecuteDeleteAsync();

        await _context.StockAlerts
            .Where(sa => sa.ProductId == productId)
            .ExecuteDeleteAsync();

        await _context.ProcessedOrders
            .Where(po => po.ProductId == productId)
            .ExecuteDeleteAsync();

        await _context.SyncLogs
            .Where(sl => sl.ProductId == productId)
            .ExecuteDeleteAsync();

        await _context.UserRecentProducts
            .Where(urp => urp.ProductId == productId)
            .ExecuteDeleteAsync();

        // Set OrderItems.ProductId to null (nullable FK)
        await _context.OrderItems
            .Where(oi => oi.ProductId == productId)
            .ExecuteUpdateAsync(s => s.SetProperty(oi => oi.ProductId, (int?)null));

        // Finally delete the product
        _context.Products.Remove(product);
        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<(int DeletedCount, int FailedCount, List<int> FailedIds)> BulkDeleteProductsAsync(List<int> productIds, int userId)
    {
        if (productIds == null || productIds.Count == 0)
        {
            return (0, 0, new List<int>());
        }

        // Verify all products belong to this user
        var validProductIds = await _context.Products
            .Where(p => productIds.Contains(p.Id) && p.UserId == userId)
            .Select(p => p.Id)
            .ToListAsync();

        var invalidIds = productIds.Except(validProductIds).ToList();

        if (validProductIds.Count == 0)
        {
            return (0, productIds.Count, productIds);
        }

        // Bulk delete all related entities using ExecuteDeleteAsync (single SQL per table)
        await _context.ProductMappings
            .Where(pm => validProductIds.Contains(pm.ProductId))
            .ExecuteDeleteAsync();

        await _context.StockMovements
            .Where(sm => validProductIds.Contains(sm.ProductId))
            .ExecuteDeleteAsync();

        await _context.StockAlerts
            .Where(sa => validProductIds.Contains(sa.ProductId))
            .ExecuteDeleteAsync();

        await _context.ProcessedOrders
            .Where(po => validProductIds.Contains(po.ProductId))
            .ExecuteDeleteAsync();

        await _context.SyncLogs
            .Where(sl => sl.ProductId.HasValue && validProductIds.Contains(sl.ProductId.Value))
            .ExecuteDeleteAsync();

        await _context.UserRecentProducts
            .Where(urp => validProductIds.Contains(urp.ProductId))
            .ExecuteDeleteAsync();

        // Set OrderItems.ProductId to null (nullable FK)
        await _context.OrderItems
            .Where(oi => oi.ProductId.HasValue && validProductIds.Contains(oi.ProductId.Value))
            .ExecuteUpdateAsync(s => s.SetProperty(oi => oi.ProductId, (int?)null));

        // Finally bulk delete the products
        var deletedCount = await _context.Products
            .Where(p => validProductIds.Contains(p.Id))
            .ExecuteDeleteAsync();

        return (deletedCount, invalidIds.Count, invalidIds);
    }

    public async Task<ProductMapping?> AddProductMappingAsync(int productId, int userId, int platformConnectionId, string platformProductId, string? platformBarcode)
    {
        // Verify product belongs to user
        var product = await _context.Products
            .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

        if (product == null)
        {
            throw new InvalidOperationException("Product not found");
        }

        // Verify platform connection belongs to user
        var platformConnection = await _context.PlatformConnections
            .FirstOrDefaultAsync(pc => pc.Id == platformConnectionId && pc.UserId == userId);

        if (platformConnection == null)
        {
            throw new InvalidOperationException("Platform connection not found");
        }

        // Check if mapping already exists
        var existingMapping = await _context.ProductMappings
            .FirstOrDefaultAsync(pm => pm.ProductId == productId && pm.PlatformConnectionId == platformConnectionId);

        if (existingMapping != null)
        {
            throw new InvalidOperationException("Mapping already exists for this product and platform");
        }

        // Set AllocatedStock to product's MasterStock by default
        var mapping = new ProductMapping
        {
            ProductId = productId,
            PlatformConnectionId = platformConnectionId,
            PlatformProductId = platformProductId,
            PlatformBarcode = platformBarcode,
            AllocatedStock = product.MasterStock,
            CurrentStockOnPlatform = product.MasterStock,
            CreatedAt = DateTime.UtcNow
        };

        _context.ProductMappings.Add(mapping);
        await _context.SaveChangesAsync();

        // Load the navigation properties
        await _context.Entry(mapping)
            .Reference(pm => pm.PlatformConnection)
            .LoadAsync();

        return mapping;
    }

    public async Task<ProductMapping?> GetProductMappingAsync(int productId, int platformConnectionId)
    {
        return await _context.ProductMappings
            .FirstOrDefaultAsync(pm => pm.ProductId == productId && pm.PlatformConnectionId == platformConnectionId);
    }

    public async Task<ProductMapping> CreateProductMappingAsync(ProductMapping mapping)
    {
        _context.ProductMappings.Add(mapping);
        await _context.SaveChangesAsync();
        return mapping;
    }

    public async Task<ProductMapping> UpdateProductMappingAsync(ProductMapping mapping)
    {
        _context.ProductMappings.Update(mapping);
        await _context.SaveChangesAsync();
        return mapping;
    }

    public async Task<List<Product>> GetProductsWithMappingsAsync(int userId, int? platformConnectionId = null)
    {
        IQueryable<Product> query = _context.Products
            .Where(p => p.UserId == userId)
            .Include(p => p.ProductMappings)
                .ThenInclude(pm => pm.PlatformConnection);

        if (platformConnectionId.HasValue)
        {
            query = query.Where(p => p.ProductMappings.Any(pm => pm.PlatformConnectionId == platformConnectionId.Value));
        }

        return await query.ToListAsync();
    }

    public async Task<bool> SyncProductStockAsync(int productId, int userId)
    {
        var product = await _context.Products
            .Include(p => p.ProductMappings)
                .ThenInclude(pm => pm.PlatformConnection)
            .FirstOrDefaultAsync(p => p.Id == productId && p.UserId == userId);

        if (product == null)
        {
            return false;
        }

        bool allSucceeded = true;
        int targetStock = Math.Max(product.MasterStock - product.SafetyStock, 0);

        foreach (var mapping in product.ProductMappings)
        {
            if (!mapping.PlatformConnection.IsActive)
                continue;

            try
            {
                bool success = false;

                if (mapping.PlatformConnection.PlatformType == PlatformType.Trendyol)
                {
                    // Decrypt credentials
                    var apiKey = _dataProtector.Unprotect(mapping.PlatformConnection.AccessToken);
                    var parts = mapping.PlatformConnection.RefreshToken?.Split('|') ?? Array.Empty<string>();
                    if (parts.Length == 2)
                    {
                        var apiSecret = _dataProtector.Unprotect(parts[0]);
                        var supplierId = _dataProtector.Unprotect(parts[1]);

                        // Call Trendyol API
                        var items = new List<TrendyolStockItem>
                        {
                            new TrendyolStockItem
                            {
                                Barcode = mapping.PlatformBarcode ?? mapping.PlatformProductId,
                                Quantity = targetStock
                            }
                        };

                        success = await _trendyolService.UpdateStockAsync(apiKey, apiSecret, supplierId, items);

                        if (success)
                        {
                            mapping.CurrentStockOnPlatform = targetStock;
                            mapping.LastSyncedAt = DateTime.UtcNow;
                        }
                    }
                }
                else if (mapping.PlatformConnection.PlatformType == PlatformType.Hepsiburada)
                {
                    // Decrypt credentials - support both ::: (new) and | (old) delimiters
                    string[] credParts;
                    if (mapping.PlatformConnection.AccessToken?.Contains(":::") == true)
                    {
                        credParts = mapping.PlatformConnection.AccessToken.Split(new[] { ":::" }, StringSplitOptions.None);
                    }
                    else
                    {
                        credParts = mapping.PlatformConnection.AccessToken?.Split('|') ?? Array.Empty<string>();
                    }

                    if (credParts.Length >= 2)
                    {
                        var username = _dataProtector.Unprotect(credParts[0]);
                        var password = _dataProtector.Unprotect(credParts[1]);
                        var merchantId = _dataProtector.Unprotect(mapping.PlatformConnection.RefreshToken ?? "");
                        var userAgent = credParts.Length >= 3 ? _dataProtector.Unprotect(credParts[2]) : "";

                        // Call Hepsiburada API
                        // PlatformProductId = HepsiburadaSku, PlatformBarcode = MerchantSku
                        var hepsiburadaSku = mapping.PlatformProductId;
                        var merchantSku = mapping.PlatformBarcode ?? mapping.PlatformProductId;

                        // Get price from product for Hepsiburada (required field)
                        var price = product.SalePrice ?? 0;

                        success = await _hepsiburadaService.UpdateStockAsync(
                            username,
                            password,
                            merchantId,
                            hepsiburadaSku,
                            merchantSku,
                            targetStock,
                            price,
                            3, // DispatchTime default 3 days
                            userAgent
                        );

                        if (success)
                        {
                            mapping.CurrentStockOnPlatform = targetStock;
                            mapping.LastSyncedAt = DateTime.UtcNow;
                        }
                    }
                }

                // Log the sync
                var syncLog = new SyncLog
                {
                    UserId = userId,
                    ProductId = productId,
                    PlatformType = mapping.PlatformConnection.PlatformType,
                    SyncType = SyncType.Manual,
                    Status = success ? SyncStatus.Success : SyncStatus.Failed,
                    StockBefore = mapping.CurrentStockOnPlatform,
                    StockAfter = targetStock,
                    ErrorMessage = success ? null : "Failed to update stock on platform",
                    SyncedAt = DateTime.UtcNow
                };

                _context.SyncLogs.Add(syncLog);

                if (!success)
                    allSucceeded = false;
            }
            catch (Exception ex)
            {
                allSucceeded = false;

                // Log error
                var syncLog = new SyncLog
                {
                    UserId = userId,
                    ProductId = productId,
                    PlatformType = mapping.PlatformConnection.PlatformType,
                    SyncType = SyncType.Manual,
                    Status = SyncStatus.Failed,
                    StockBefore = mapping.CurrentStockOnPlatform,
                    StockAfter = targetStock,
                    ErrorMessage = ex.Message,
                    SyncedAt = DateTime.UtcNow
                };

                _context.SyncLogs.Add(syncLog);
            }
        }

        await _context.SaveChangesAsync();
        return allSucceeded;
    }

    public async Task<int> DeleteProductsByPlatformConnectionAsync(int userId, int platformConnectionId)
    {
        // DEPRECATED: This method deletes products which we no longer want to do
        // Use RemoveMappingsByPlatformConnectionAsync instead
        // Keeping for backward compatibility but just removing mappings now
        return await RemoveMappingsByPlatformConnectionAsync(userId, platformConnectionId);
    }

    public async Task<int> RemoveMappingsByPlatformConnectionAsync(int userId, int platformConnectionId)
    {
        // Only remove the mappings - Products are user's inventory and should NEVER be deleted
        // Products stay in the system as user's inventory items
        var deletedCount = await _context.ProductMappings
            .Where(pm => pm.PlatformConnectionId == platformConnectionId &&
                        _context.Products.Any(p => p.Id == pm.ProductId && p.UserId == userId))
            .ExecuteDeleteAsync();

        return deletedCount;
    }

    public async Task<List<Product>> CreateProductsBatchAsync(List<Product> products)
    {
        if (products.Count == 0)
            return products;

        _context.Products.AddRange(products);
        await _context.SaveChangesAsync();

        return products;
    }

    public async Task CreateProductMappingsBatchAsync(List<ProductMapping> mappings)
    {
        if (mappings.Count == 0)
            return;

        _context.ProductMappings.AddRange(mappings);
        await _context.SaveChangesAsync();
    }
}
