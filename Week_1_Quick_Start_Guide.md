# StokSync - Week 1 Quick Start Guide

## 🎯 GOAL: Backend Foundation Complete in 7 Days

By the end of Week 1, you should have:
- ✅ Complete .NET solution structure
- ✅ Database with all tables migrated
- ✅ JWT authentication working
- ✅ Basic CRUD endpoints for Products, Orders, Platforms

---

## DAY 1-2: PROJECT SETUP & DATABASE

### Step 1: Create .NET Solution Structure (Use Claude Code!)

**Prompt for Claude Code:**
```
Create a new .NET Core 8.0 Web API solution called 'StokSync' with the following structure:

1. StokSync.API (Web API project)
   - Controllers folder
   - Program.cs with:
     - JWT authentication configured
     - Hangfire configured with SQL Server storage
     - CORS enabled
     - Swagger/OpenAPI
   
2. StokSync.Core (Class library)
   - Entities folder with these entities:
     * User (Id, Email, PasswordHash, FirstName, LastName, PhoneNumber, CompanyName, TaxNumber, TaxOffice, IsEmailVerified, CreatedAt, UpdatedAt)
     * Product (Id, UserId FK, MasterSKU, Name, MasterStock, SafetyStock, CreatedAt, UpdatedAt)
     * ProductMapping (Id, ProductId FK, PlatformConnectionId FK, PlatformProductId, PlatformBarcode, CurrentStockOnPlatform, LastSyncedAt, CreatedAt)
     * PlatformConnection (Id, UserId FK, PlatformType enum, AccessToken encrypted, RefreshToken encrypted, TokenExpiresAt, IsActive, LastSyncAt, LastOrderFetchAt, CreatedAt)
     * Order (Id, UserId FK, PlatformConnectionId FK, PlatformOrderId, OrderNumber, CustomerName, CustomerEmail, CustomerPhone, CustomerAddress, CustomerTaxNumber, CustomerTaxOffice, OrderDate, Status enum, TotalAmount, Currency, ShippingFee, PaymentMethod, CargoTrackingNumber, Notes, CreatedAt, UpdatedAt)
     * OrderItem (Id, OrderId FK, ProductId FK nullable, ProductName, SKU, Barcode, Quantity, UnitPrice, TotalPrice, CreatedAt)
     * Invoice (Id, UserId FK, OrderId FK, InvoiceType enum, InvoiceNumber, InvoiceDate, CustomerName, CustomerTaxNumber, CustomerTaxOffice, TotalAmount, TaxAmount, Status enum, PdfUrl, ProviderInvoiceId, ErrorMessage, SentAt, CreatedAt, UpdatedAt)
     * EFaturaProvider (Id, UserId FK, ProviderType enum, ApiKey encrypted, ApiSecret encrypted, Username encrypted, Password encrypted, IsActive, CreatedAt, UpdatedAt)
     * Subscription (Id, UserId FK, PlanType enum, Status enum, StartDate, EndDate, TrialEndsAt, MonthlyPrice, CreatedAt)
     * SyncLog (Id, UserId FK, ProductId FK nullable, PlatformType enum, SyncType enum, Status enum, StockBefore, StockAfter, ErrorMessage, SyncedAt)
   
   - Interfaces folder (IProductService, IOrderService, IInvoiceService, etc.)
   - Services folder (empty for now)

3. StokSync.Infrastructure (Class library)
   - Data folder with:
     * ApplicationDbContext : DbContext with all entities configured
     * Entity configurations using Fluent API
   - Repositories folder (empty for now)

Include proper package references:
- Microsoft.AspNetCore.Authentication.JwtBearer
- Microsoft.EntityFrameworkCore.SqlServer
- Hangfire.SqlServer
- Hangfire.AspNetCore

Add connection string to appsettings.json for SQL Server.
```

### Step 2: Create Database Migrations

**Command:**
```bash
cd StokSync.Infrastructure
dotnet ef migrations add InitialCreate --startup-project ../StokSync.API
dotnet ef database update --startup-project ../StokSync.API
```

### Step 3: Verify Database

Open SQL Server Management Studio and verify all tables were created:
- Users
- Products
- ProductMappings
- PlatformConnections
- Orders
- OrderItems
- Invoices
- EFaturaProviders
- Subscriptions
- SyncLogs
- Hangfire tables (auto-created)

---

## DAY 3-4: AUTHENTICATION & USER MANAGEMENT

### Step 1: Create AuthController

**Prompt for Claude Code:**
```
Create an AuthController in StokSync.API with these endpoints:

1. POST /api/auth/register
   - Input: { email, password, firstName, lastName, phoneNumber, companyName, taxNumber, taxOffice }
   - Hash password with BCrypt
   - Generate email verification token
   - Send verification email (use placeholder for now)
   - Return JWT token
   
2. POST /api/auth/login
   - Input: { email, password }
   - Verify password
   - Check if email is verified
   - Return JWT token with user claims (UserId, Email, Name)
   
3. POST /api/auth/verify-email
   - Input: { token }
   - Verify token and mark email as verified
   
4. POST /api/auth/forgot-password
   - Input: { email }
   - Generate reset token
   - Send reset email (placeholder)
   
5. POST /api/auth/reset-password
   - Input: { token, newPassword }
   - Reset password

Include:
- UserService in StokSync.Core/Services
- IUserService interface
- Proper error handling
- JWT token generation helper
- Password hashing with BCrypt.Net
```

### Step 2: Test Authentication

Use Postman or Swagger to test:
1. Register a new user
2. Login with that user
3. Copy JWT token
4. Use token in Authorization header for protected endpoints

---

## DAY 5-7: CORE PRODUCT & PLATFORM LOGIC

### Step 1: Create ProductsController

**Prompt for Claude Code:**
```
Create a ProductsController in StokSync.API with these endpoints:

1. GET /api/products
   - Get all products for logged-in user
   - Include platform mappings
   - Support pagination and search
   
2. GET /api/products/{id}
   - Get single product with all mappings
   
3. POST /api/products
   - Create new product
   - Input: { masterSKU, name, masterStock, safetyStock }
   
4. PUT /api/products/{id}
   - Update product
   
5. DELETE /api/products/{id}
   - Delete product and all mappings
   
6. POST /api/products/{id}/mappings
   - Add platform mapping to product
   - Input: { platformConnectionId, platformProductId, platformBarcode }
   
7. POST /api/products/{id}/sync
   - Trigger immediate sync for this product (manual sync)

Include:
- ProductService in StokSync.Core/Services
- IProductService interface
- Repository pattern (ProductRepository in Infrastructure)
- [Authorize] attribute on all endpoints
- Get UserId from JWT claims
- Proper validation and error handling
```

### Step 2: Create PlatformsController

**Prompt for Claude Code:**
```
Create a PlatformsController in StokSync.API with these endpoints:

1. GET /api/platforms
   - Get all platform connections for user
   - Return platform type, status, last sync time
   
2. POST /api/platforms/trendyol/connect
   - Input: { apiKey, supplierId }
   - Store encrypted credentials
   - Test connection (simple API call)
   - Return connection status
   
3. POST /api/platforms/hepsiburada/connect
   - Input: { username, password, merchantId }
   - Store encrypted credentials
   - Test connection
   
4. DELETE /api/platforms/{id}
   - Disconnect platform
   - Don't delete product mappings (just mark connection as inactive)
   
5. POST /api/platforms/{id}/test
   - Test if connection is still valid

Include:
- PlatformService in StokSync.Core
- Simple encryption/decryption for credentials (use Data Protection API)
- Don't implement actual Trendyol/Hepsiburada API calls yet (just store credentials)
```

### Step 3: Create Basic SyncService (Skeleton)

**Prompt for Claude Code:**
```
Create a SyncService in StokSync.Core/Services with this structure:

public interface ISyncService
{
    Task<SyncResult> SyncProductStockAsync(int productId);
    Task<SyncResult> SyncAllProductsAsync(int userId);
}

public class SyncService : ISyncService
{
    // For now, just log that sync would happen
    // Don't implement actual API calls yet
    // Return mock SyncResult
    
    public async Task<SyncResult> SyncProductStockAsync(int productId)
    {
        // TODO: Week 2 - Implement actual sync logic
        // For now, just create a log entry and return success
        
        return new SyncResult 
        { 
            Success = true, 
            Message = "Sync scheduled (not implemented yet)" 
        };
    }
}

Include proper logging and error handling skeleton.
```

---

## END OF WEEK 1 CHECKLIST

**Backend:**
- [ ] Solution structure created
- [ ] All database tables created via migration
- [ ] Database verified in SQL Server Management Studio
- [ ] User registration endpoint working
- [ ] User login endpoint working
- [ ] JWT authentication working
- [ ] Products CRUD endpoints working
- [ ] Platform connection endpoints working (storing credentials)
- [ ] Can create a user, login, create a product, add platform connection via Postman

**Testing:**
- [ ] Register user via Postman → Success
- [ ] Login via Postman → Returns JWT token
- [ ] Create product with JWT token → Success
- [ ] Get all products → Returns created product
- [ ] Update product → Success
- [ ] Add Trendyol connection (even with dummy credentials) → Success

**Documentation:**
- [ ] Document all API endpoints in a simple README
- [ ] Save Postman collection for easy testing
- [ ] Note any blockers or questions for Week 2

---

## TIME ESTIMATE

**Total time for Week 1: 7-10 hours**
- Day 1-2 (Setup): 3-4 hours
- Day 3-4 (Auth): 2-3 hours  
- Day 5-7 (Products/Platforms): 2-3 hours

**If you're spending more than 10 hours:**
- You're overthinking something
- Use Claude Code more aggressively
- Skip perfect error handling for now
- Focus on happy path, iterate later

---

## WEEK 1 SUCCESS CRITERIA

🎯 **If you can do this, Week 1 was successful:**

1. Open Postman
2. POST /api/auth/register → Create user
3. POST /api/auth/login → Get JWT token
4. POST /api/products (with JWT) → Create product
5. GET /api/products (with JWT) → See your product
6. POST /api/platforms/trendyol/connect (with JWT) → Store connection

**If all 6 steps work → YOU'RE READY FOR WEEK 2! 🚀**

---

## COMMON ISSUES & SOLUTIONS

**Issue: Database connection fails**
- Solution: Check connection string in appsettings.json
- Make sure SQL Server is running
- Try connection in SSMS first

**Issue: JWT token not working**
- Solution: Check if Authorization header is correct: `Bearer {token}`
- Verify JWT secret key is configured
- Check token expiration

**Issue: Migration fails**
- Solution: Delete Migrations folder and database
- Start fresh with `dotnet ef migrations add InitialCreate`
- Make sure EF tools are installed: `dotnet tool install --global dotnet-ef`

**Issue: Taking too long**
- Solution: Use Claude Code more! Copy/paste the prompts above
- Don't write everything from scratch
- Skip unit tests for Week 1 (add later)

---

## AFTER WEEK 1

**What you'll have:**
- A working backend API
- Database with all tables
- Authentication system
- Basic CRUD for products and platforms

**What's next (Week 2):**
- Implement actual Trendyol API integration
- Implement actual Hepsiburada API integration
- Create Hangfire job for stock sync
- Test end-to-end stock synchronization

**You got this! 💪**

Start with Day 1 today. Use Claude Code aggressively. Ship fast, iterate later.

---

## 📞 NEED HELP?

If you get stuck:
1. Check the error message carefully
2. Google the error (Stack Overflow is your friend)
3. Ask Claude Code to debug
4. Reach out if truly blocked

**You're building something real. This is exciting! Let's go! 🚀**
