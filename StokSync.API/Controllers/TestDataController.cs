using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StokSync.Core.Entities;
using StokSync.Core.Enums;
using StokSync.Infrastructure.Data;

namespace StokSync.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class TestDataController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public TestDataController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpPost("seed")]
    public async Task<IActionResult> SeedTestData()
    {
        try
        {
            var userId = int.Parse(User.FindFirst("UserId")?.Value ?? "0");
            if (userId == 0)
            {
                return Unauthorized("Invalid user");
            }

            // Check if data already exists
            if (await _context.Products.AnyAsync(p => p.UserId == userId))
            {
                return BadRequest("Test data already exists for this user. Clear your data first.");
            }

            // Create platform connections
            var trendyolConnection = new PlatformConnection
            {
                UserId = userId,
                PlatformType = PlatformType.Trendyol,
                AccessToken = "mock-trendyol-access-token",
                IsActive = true,
                LastSyncAt = DateTime.UtcNow.AddHours(-2)
            };

            var hepsiburadaConnection = new PlatformConnection
            {
                UserId = userId,
                PlatformType = PlatformType.Hepsiburada,
                AccessToken = "mock-hepsiburada-access-token",
                IsActive = true,
                LastSyncAt = DateTime.UtcNow.AddHours(-3)
            };

            _context.PlatformConnections.AddRange(trendyolConnection, hepsiburadaConnection);
            await _context.SaveChangesAsync();

            // Create products
            var products = new List<Product>
            {
                new Product
                {
                    UserId = userId,
                    Name = "Apple iPhone 15 Pro 256GB",
                    MasterSKU = "APPL-IP15P-256",
                    MasterStock = 15,
                    SafetyStock = 5,
                    CreatedAt = DateTime.UtcNow.AddDays(-30)
                },
                new Product
                {
                    UserId = userId,
                    Name = "Samsung Galaxy S24 Ultra 512GB",
                    MasterSKU = "SAMS-S24U-512",
                    MasterStock = 8,
                    SafetyStock = 3,
                    CreatedAt = DateTime.UtcNow.AddDays(-28)
                },
                new Product
                {
                    UserId = userId,
                    Name = "Sony WH-1000XM5 Kablosuz Kulaklık",
                    MasterSKU = "SONY-WH1000XM5",
                    MasterStock = 25,
                    SafetyStock = 10,
                    CreatedAt = DateTime.UtcNow.AddDays(-25)
                },
                new Product
                {
                    UserId = userId,
                    Name = "MacBook Air M2 13\" 256GB",
                    MasterSKU = "APPL-MBA-M2-256",
                    MasterStock = 5,
                    SafetyStock = 2,
                    CreatedAt = DateTime.UtcNow.AddDays(-20)
                },
                new Product
                {
                    UserId = userId,
                    Name = "Logitech MX Master 3S Mouse",
                    MasterSKU = "LOGI-MXM3S",
                    MasterStock = 40,
                    SafetyStock = 15,
                    CreatedAt = DateTime.UtcNow.AddDays(-15)
                },
                new Product
                {
                    UserId = userId,
                    Name = "iPad Pro 11\" 128GB WiFi",
                    MasterSKU = "APPL-IPADP11-128",
                    MasterStock = 12,
                    SafetyStock = 4,
                    CreatedAt = DateTime.UtcNow.AddDays(-12)
                },
                new Product
                {
                    UserId = userId,
                    Name = "AirPods Pro 2. Nesil",
                    MasterSKU = "APPL-AIRPODSP2",
                    MasterStock = 50,
                    SafetyStock = 20,
                    CreatedAt = DateTime.UtcNow.AddDays(-10)
                },
                new Product
                {
                    UserId = userId,
                    Name = "Samsung 65\" QLED 4K Smart TV",
                    MasterSKU = "SAMS-QLED65-4K",
                    MasterStock = 3,
                    SafetyStock = 1,
                    CreatedAt = DateTime.UtcNow.AddDays(-8)
                }
            };

            _context.Products.AddRange(products);
            await _context.SaveChangesAsync();

            // Create product mappings (link products to platforms)
            var productMappings = new List<ProductMapping>
            {
                // iPhone 15 Pro on both platforms
                new ProductMapping
                {
                    ProductId = products[0].Id,
                    PlatformConnectionId = trendyolConnection.Id,
                    PlatformProductId = "TY-APPL-IP15P-256",
                    PlatformBarcode = "1234567890123",
                    CurrentStockOnPlatform = 8,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-1)
                },
                new ProductMapping
                {
                    ProductId = products[0].Id,
                    PlatformConnectionId = hepsiburadaConnection.Id,
                    PlatformProductId = "HB-APPL-IP15P-256",
                    PlatformBarcode = "1234567890123",
                    CurrentStockOnPlatform = 7,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-2)
                },
                // Samsung Galaxy on Trendyol
                new ProductMapping
                {
                    ProductId = products[1].Id,
                    PlatformConnectionId = trendyolConnection.Id,
                    PlatformProductId = "TY-SAMS-S24U-512",
                    PlatformBarcode = "2234567890123",
                    CurrentStockOnPlatform = 5,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-1)
                },
                // Sony Headphones on both platforms
                new ProductMapping
                {
                    ProductId = products[2].Id,
                    PlatformConnectionId = trendyolConnection.Id,
                    PlatformProductId = "TY-SONY-WH1000XM5",
                    PlatformBarcode = "3234567890123",
                    CurrentStockOnPlatform = 15,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-1)
                },
                new ProductMapping
                {
                    ProductId = products[2].Id,
                    PlatformConnectionId = hepsiburadaConnection.Id,
                    PlatformProductId = "HB-SONY-WH1000XM5",
                    PlatformBarcode = "3234567890123",
                    CurrentStockOnPlatform = 10,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-3)
                },
                // MacBook Air on Hepsiburada
                new ProductMapping
                {
                    ProductId = products[3].Id,
                    PlatformConnectionId = hepsiburadaConnection.Id,
                    PlatformProductId = "HB-APPL-MBA-M2-256",
                    PlatformBarcode = "4234567890123",
                    CurrentStockOnPlatform = 3,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-4)
                },
                // Logitech Mouse on both platforms
                new ProductMapping
                {
                    ProductId = products[4].Id,
                    PlatformConnectionId = trendyolConnection.Id,
                    PlatformProductId = "TY-LOGI-MXM3S",
                    PlatformBarcode = "5234567890123",
                    CurrentStockOnPlatform = 25,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-1)
                },
                new ProductMapping
                {
                    ProductId = products[4].Id,
                    PlatformConnectionId = hepsiburadaConnection.Id,
                    PlatformProductId = "HB-LOGI-MXM3S",
                    PlatformBarcode = "5234567890123",
                    CurrentStockOnPlatform = 15,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-2)
                },
                // iPad Pro on Trendyol
                new ProductMapping
                {
                    ProductId = products[5].Id,
                    PlatformConnectionId = trendyolConnection.Id,
                    PlatformProductId = "TY-APPL-IPADP11-128",
                    PlatformBarcode = "6234567890123",
                    CurrentStockOnPlatform = 8,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-1)
                },
                // AirPods Pro on both platforms
                new ProductMapping
                {
                    ProductId = products[6].Id,
                    PlatformConnectionId = trendyolConnection.Id,
                    PlatformProductId = "TY-APPL-AIRPODSP2",
                    PlatformBarcode = "7234567890123",
                    CurrentStockOnPlatform = 30,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-1)
                },
                new ProductMapping
                {
                    ProductId = products[6].Id,
                    PlatformConnectionId = hepsiburadaConnection.Id,
                    PlatformProductId = "HB-APPL-AIRPODSP2",
                    PlatformBarcode = "7234567890123",
                    CurrentStockOnPlatform = 20,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-3)
                },
                // Samsung TV on Hepsiburada
                new ProductMapping
                {
                    ProductId = products[7].Id,
                    PlatformConnectionId = hepsiburadaConnection.Id,
                    PlatformProductId = "HB-SAMS-QLED65-4K",
                    PlatformBarcode = "8234567890123",
                    CurrentStockOnPlatform = 2,
                    LastSyncedAt = DateTime.UtcNow.AddHours(-5)
                }
            };

            _context.ProductMappings.AddRange(productMappings);
            await _context.SaveChangesAsync();

            // Create orders with different statuses
            var orders = new List<Order>
            {
                new Order
                {
                    UserId = userId,
                    PlatformConnectionId = trendyolConnection.Id,
                    OrderNumber = "TY2024001234",
                    PlatformOrderId = "TY-001234567890",
                    OrderDate = DateTime.UtcNow.AddDays(-5),
                    Status = OrderStatus.Approved,
                    CustomerName = "Ahmet Yılmaz",
                    CustomerEmail = "ahmet.yilmaz@email.com",
                    CustomerPhone = "+905551234567",
                    CustomerAddress = "Kadıköy Mah. Bahariye Cad. No:45 Daire:8 Kadıköy/İstanbul",
                    TotalAmount = 67998.00m,
                    ShippingFee = 0m,
                    CreatedAt = DateTime.UtcNow.AddDays(-5)
                },
                new Order
                {
                    UserId = userId,
                    PlatformConnectionId = hepsiburadaConnection.Id,
                    OrderNumber = "HB2024005678",
                    PlatformOrderId = "HB-987654321",
                    OrderDate = DateTime.UtcNow.AddDays(-3),
                    Status = OrderStatus.Pending,
                    CustomerName = "Ayşe Demir",
                    CustomerEmail = "ayse.demir@email.com",
                    CustomerPhone = "+905559876543",
                    CustomerAddress = "Çankaya Mah. Tunalı Hilmi Cad. No:120 Kat:5 Çankaya/Ankara",
                    TotalAmount = 12999.00m,
                    ShippingFee = 29.90m,
                    CreatedAt = DateTime.UtcNow.AddDays(-3)
                },
                new Order
                {
                    UserId = userId,
                    PlatformConnectionId = trendyolConnection.Id,
                    OrderNumber = "TY2024001235",
                    PlatformOrderId = "TY-001234567891",
                    OrderDate = DateTime.UtcNow.AddDays(-2),
                    Status = OrderStatus.Shipped,
                    CustomerName = "Mehmet Kaya",
                    CustomerEmail = "mehmet.kaya@email.com",
                    CustomerPhone = "+905556667788",
                    CustomerAddress = "Alsancak Mah. Kıbrıs Şehitleri Cad. No:78 Daire:3 Konak/İzmir",
                    TotalAmount = 45998.00m,
                    ShippingFee = 0m,
                    CreatedAt = DateTime.UtcNow.AddDays(-2)
                },
                new Order
                {
                    UserId = userId,
                    PlatformConnectionId = trendyolConnection.Id,
                    OrderNumber = "TY2024001236",
                    PlatformOrderId = "TY-001234567892",
                    OrderDate = DateTime.UtcNow.AddDays(-1),
                    Status = OrderStatus.Delivered,
                    CustomerName = "Fatma Şahin",
                    CustomerEmail = "fatma.sahin@email.com",
                    CustomerPhone = "+905554443322",
                    CustomerAddress = "Bornova Mah. Ege Üniversitesi Cad. No:25 Bornova/İzmir",
                    TotalAmount = 8999.00m,
                    ShippingFee = 0m,
                    CreatedAt = DateTime.UtcNow.AddDays(-1)
                },
                new Order
                {
                    UserId = userId,
                    PlatformConnectionId = hepsiburadaConnection.Id,
                    OrderNumber = "HB2024005679",
                    PlatformOrderId = "HB-987654322",
                    OrderDate = DateTime.UtcNow.AddHours(-12),
                    Status = OrderStatus.Approved,
                    CustomerName = "Can Öztürk",
                    CustomerEmail = "can.ozturk@email.com",
                    CustomerPhone = "+905558889900",
                    CustomerAddress = "Nilüfer Mah. Uludağ Cad. No:156 Nilüfer/Bursa",
                    TotalAmount = 37498.00m,
                    ShippingFee = 0m,
                    CreatedAt = DateTime.UtcNow.AddHours(-12)
                },
                new Order
                {
                    UserId = userId,
                    PlatformConnectionId = trendyolConnection.Id,
                    OrderNumber = "TY2024001237",
                    PlatformOrderId = "TY-001234567893",
                    OrderDate = DateTime.UtcNow.AddHours(-6),
                    Status = OrderStatus.Pending,
                    CustomerName = "Zeynep Arslan",
                    CustomerEmail = "zeynep.arslan@email.com",
                    CustomerPhone = "+905551112233",
                    CustomerAddress = "Kepez Mah. Atatürk Bulvarı No:89 Kepez/Antalya",
                    TotalAmount = 34999.00m,
                    ShippingFee = 49.90m,
                    CreatedAt = DateTime.UtcNow.AddHours(-6)
                }
            };

            _context.Orders.AddRange(orders);
            await _context.SaveChangesAsync();

            // Create order items
            var orderItems = new List<OrderItem>
            {
                // Order 1 items (iPhone + AirPods + Mouse x2)
                new OrderItem { OrderId = orders[0].Id, ProductId = products[0].Id, Quantity = 1, UnitPrice = 54999.00m, TotalPrice = 54999.00m },
                new OrderItem { OrderId = orders[0].Id, ProductId = products[6].Id, Quantity = 1, UnitPrice = 8999.00m, TotalPrice = 8999.00m },
                new OrderItem { OrderId = orders[0].Id, ProductId = products[4].Id, Quantity = 2, UnitPrice = 2499.00m, TotalPrice = 4998.00m },

                // Order 2 items (Sony headphones)
                new OrderItem { OrderId = orders[1].Id, ProductId = products[2].Id, Quantity = 1, UnitPrice = 12999.00m, TotalPrice = 12999.00m },

                // Order 3 items (MacBook + Mouse)
                new OrderItem { OrderId = orders[2].Id, ProductId = products[3].Id, Quantity = 1, UnitPrice = 42999.00m, TotalPrice = 42999.00m },
                new OrderItem { OrderId = orders[2].Id, ProductId = products[4].Id, Quantity = 1, UnitPrice = 2499.00m, TotalPrice = 2499.00m },

                // Order 4 items (AirPods)
                new OrderItem { OrderId = orders[3].Id, ProductId = products[6].Id, Quantity = 1, UnitPrice = 8999.00m, TotalPrice = 8999.00m },

                // Order 5 items (iPad + Mouse x2)
                new OrderItem { OrderId = orders[4].Id, ProductId = products[5].Id, Quantity = 1, UnitPrice = 32999.00m, TotalPrice = 32999.00m },
                new OrderItem { OrderId = orders[4].Id, ProductId = products[4].Id, Quantity = 2, UnitPrice = 2499.00m, TotalPrice = 4998.00m },

                // Order 6 items (Samsung TV)
                new OrderItem { OrderId = orders[5].Id, ProductId = products[7].Id, Quantity = 1, UnitPrice = 34999.00m, TotalPrice = 34999.00m }
            };

            _context.OrderItems.AddRange(orderItems);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "✓ Test data seeded successfully!",
                data = new
                {
                    productsCreated = products.Count,
                    ordersCreated = orders.Count,
                    platformConnectionsCreated = 2,
                    orderItemsCreated = orderItems.Count,
                    productMappingsCreated = productMappings.Count
                }
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message, details = ex.InnerException?.Message });
        }
    }

    [HttpDelete("clear")]
    public async Task<IActionResult> ClearTestData()
    {
        try
        {
            var userId = int.Parse(User.FindFirst("UserId")?.Value ?? "0");
            if (userId == 0)
            {
                return Unauthorized("Invalid user");
            }

            // Delete in correct order due to foreign keys
            var orderItems = await _context.OrderItems
                .Include(oi => oi.Order)
                .Where(oi => oi.Order.UserId == userId)
                .ToListAsync();
            _context.OrderItems.RemoveRange(orderItems);

            var orders = await _context.Orders.Where(o => o.UserId == userId).ToListAsync();
            _context.Orders.RemoveRange(orders);

            var productMappings = await _context.ProductMappings
                .Include(pm => pm.Product)
                .Where(pm => pm.Product.UserId == userId)
                .ToListAsync();
            _context.ProductMappings.RemoveRange(productMappings);

            var products = await _context.Products.Where(p => p.UserId == userId).ToListAsync();
            _context.Products.RemoveRange(products);

            var platformConnections = await _context.PlatformConnections.Where(pc => pc.UserId == userId).ToListAsync();
            _context.PlatformConnections.RemoveRange(platformConnections);

            await _context.SaveChangesAsync();

            return Ok(new { message = "✓ All test data cleared successfully!" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }
}
