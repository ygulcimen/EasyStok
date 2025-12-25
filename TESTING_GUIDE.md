# 🧪 StokSync Testing Guide

This guide will help you test all features of StokSync without needing real platform accounts.

## Prerequisites

1. **Backend running**: `cd StokSync.API && dotnet run`
2. **Frontend running**: `cd stoksync-frontend && npm run dev`
3. **User account**: Register a user account first

---

## Step 1: Seed Test Data

### Using Postman or Browser

1. **Login first** to get your JWT token:
   - POST `http://localhost:5000/api/auth/login`
   - Body: Your email and password
   - Copy the `token` from the response

2. **Seed test data**:
   - Method: `POST`
   - URL: `http://localhost:5000/api/TestData/seed`
   - Headers: `Authorization: Bearer YOUR_TOKEN_HERE`

This will create:
- ✅ 8 products (iPhone, Samsung, MacBook, iPad, etc.)
- ✅ 6 orders with different statuses
- ✅ 2 platform connections (Trendyol & Hepsiburada)
- ✅ Multiple order items linking orders to products

### Expected Response:
```json
{
  "message": "✓ Test data seeded successfully!",
  "data": {
    "productsCreated": 8,
    "ordersCreated": 6,
    "platformConnectionsCreated": 2,
    "orderItemsCreated": 10
  }
}
```

---

## Step 2: Test Products Page

### What to Test:
1. **View Products**
   - Navigate to `/products`
   - You should see 8 products with stock levels

2. **Search Products**
   - Try searching for "iPhone", "Samsung", "MacBook"
   - Search should filter the table

3. **Stock Indicators**
   - Products with low stock should show warnings
   - Products with good stock should show green indicators

4. **Product Details**
   - Each product should show: Name, SKU, Stock, Last Updated

### Expected Data:
- Apple iPhone 15 Pro 256GB (Stock: 15)
- Samsung Galaxy S24 Ultra 512GB (Stock: 8)
- Sony WH-1000XM5 (Stock: 25)
- MacBook Air M2 (Stock: 5)
- Logitech MX Master 3S (Stock: 40)
- iPad Pro 11" (Stock: 12)
- AirPods Pro 2 (Stock: 50)
- Samsung 65" QLED TV (Stock: 3)

---

## Step 3: Test Orders Page

### What to Test:
1. **View All Orders**
   - Navigate to `/orders`
   - You should see 6 orders

2. **Order Statuses**
   - `Approved` - Orders ready to ship (2 orders)
   - `Pending` - Waiting for approval (2 orders)
   - `Shipped` - In transit (1 order)
   - `Delivered` - Completed (1 order)

3. **Filter by Status**
   - Use the status dropdown to filter orders
   - Test each status filter

4. **Filter by Platform**
   - Trendyol (4 orders)
   - Hepsiburada (2 orders)

5. **Search Orders**
   - Search by order number (e.g., "TY2024001234")
   - Search by customer name (e.g., "Ahmet")

6. **Order Details**
   - Each order should show:
     - Order Number
     - Platform
     - Customer Name
     - Total Amount
     - Status Badge
     - Date

### Expected Orders:
1. **TY2024001234** - Ahmet Yılmaz - ₺67,998.00 - Approved (Trendyol)
2. **HB2024005678** - Ayşe Demir - ₺12,999.00 - Pending (Hepsiburada)
3. **TY2024001235** - Mehmet Kaya - ₺45,998.00 - Shipped (Trendyol)
4. **TY2024001236** - Fatma Şahin - ₺8,999.00 - Delivered (Trendyol)
5. **HB2024005679** - Can Öztürk - ₺37,498.00 - Approved (Hepsiburada)
6. **TY2024001237** - Zeynep Arslan - ₺34,999.00 - Pending (Trendyol)

---

## Step 4: Test Invoices Page

### What to Test:
1. **View Invoices Page**
   - Navigate to `/invoices`
   - Initially should be empty (no invoices created yet)

2. **Create Invoice from Order**
   - Click "Fatura Oluştur" button
   - Select an order from the dropdown (e.g., "TY2024001234 - Ahmet Yılmaz")
   - Click "Oluştur"
   - Invoice should be created

3. **Invoice Types**
   - Orders with `CustomerTaxNumber` → E-Fatura
   - Orders without tax number → E-Arşiv

4. **Invoice Status Flow**
   - New invoice → `Draft` status
   - Click "Send" icon → Changes to `Sent` status

5. **Filter Invoices**
   - Filter by status (Draft, Sent)
   - Filter by type (E-Fatura, E-Arşiv)
   - Search by invoice number

6. **Invoice Summary**
   - Check bottom summary card shows:
     - Toplam Fatura Tutarı (Total Amount)
     - Toplam KDV (Total Tax)
     - Net Tutar (Net Amount)

### Invoice Generation Test Flow:
```
1. Go to Invoices page
2. Click "Fatura Oluştur"
3. Select Order: "TY2024001234 - Ahmet Yılmaz - ₺67,998.00"
4. Click "Oluştur"
5. Invoice created with status "Draft"
6. Click Send icon (paper plane) →  Status changes to "Sent"
```

---

## Step 5: Test Platforms Page

### What to Test:
1. **View Platform Connections**
   - Navigate to `/platforms`
   - Should show 2 connected platforms

2. **Platform Stats**
   - Connected Platforms: 2
   - Available Platforms: 4
   - Coming Soon: 2

3. **Platform Cards**
   - **Trendyol** - Connected (green badge)
   - **Hepsiburada** - Connected (green badge)
   - **N11** - Available (blue badge)
   - **Amazon TR** - Available (blue badge)

4. **Last Sync Time**
   - Trendyol: ~2 hours ago
   - Hepsiburada: ~3 hours ago

---

## Step 6: Test Dashboard

### What to Test:
1. **Stats Cards**
   - Total Products: 8
   - Total Orders: 6
   - Total Revenue: Sum of all orders
   - Pending Orders: 2

2. **Recent Orders Table**
   - Should show last 5 orders
   - Clicking a row should navigate to `/orders`

3. **Quick Stats**
   - All numbers should match the seeded data
   - Trends should show (mocked for now)

---

## Test Scenarios

### Scenario 1: Order to Invoice Flow
```
1. Go to Orders page
2. Find an order with status "Approved"
3. Note the order number (e.g., TY2024001234)
4. Go to Invoices page
5. Click "Fatura Oluştur"
6. Select that order from dropdown
7. Create invoice
8. Verify invoice appears in table
9. Send the invoice
10. Check status changes to "Sent"
```

### Scenario 2: Product Stock Check
```
1. Go to Products page
2. Check Samsung TV stock (should be 3 - low)
3. Check AirPods stock (should be 50 - high)
4. Verify low stock items have warning indicators
```

### Scenario 3: Order Filtering
```
1. Go to Orders page
2. Filter by Platform: Trendyol → Should see 4 orders
3. Filter by Platform: Hepsiburada → Should see 2 orders
4. Filter by Status: Approved → Should see 2 orders
5. Filter by Status: Pending → Should see 2 orders
6. Search "Ahmet" → Should find 1 order
```

---

## Clear Test Data

When you want to start fresh:

**Clear all test data**:
- Method: `DELETE`
- URL: `http://localhost:5000/api/TestData/clear`
- Headers: `Authorization: Bearer YOUR_TOKEN_HERE`

This will delete all products, orders, invoices, and platform connections for your user.

---

## Known Limitations (Mock Data)

Since we're using mock data without real platform APIs:

1. **Platform Sync**: "Siparişleri Senkronize Et" button won't fetch real orders
2. **E-Fatura Sending**: Won't actually send to real e-Fatura system (simulated)
3. **PDF Generation**: Invoice PDF links may not work (requires Paraşüt API)
4. **Stock Updates**: Won't sync with real platforms
5. **Order Status**: Changes are local only, won't update platforms

---

## What We're Testing

### ✅ Frontend Features:
- Premium UI/UX design
- Navigation between pages
- Data display and formatting
- Filtering and searching
- Table sorting
- Modal interactions
- Form validation
- Responsive design

### ✅ Backend Features:
- User authentication (JWT)
- Database CRUD operations
- Data relationships (Orders → OrderItems → Products)
- API endpoints
- Data validation

### ⚠️ NOT Testing (Requires Real APIs):
- Actual platform integrations
- Real e-Fatura generation
- Real order syncing
- PDF generation
- Email notifications

---

## Reporting Issues

As you test, document any bugs you find:

### Bug Report Format:
```
**Page**: Orders
**Issue**: Filter not working
**Steps**:
1. Go to Orders page
2. Select "Approved" from status filter
3. Click Apply

**Expected**: Show only Approved orders
**Actual**: Shows all orders

**Screenshot**: [attach if possible]
```

---

## Next Steps After Testing

Once testing is complete, we can:

1. **Fix any bugs found**
2. **Add real platform integrations** (with real API credentials)
3. **Implement real e-Fatura integration** (Paraşüt)
4. **Add real-time features** (WebSocket notifications)
5. **Add analytics and charts**
6. **Implement bulk operations**
7. **Add export features** (Excel/CSV)

---

## Quick Command Reference

```bash
# Start Backend
cd "C:\Users\Deniz Nuran\OneDrive\Masaüstü\StockSync\StokSync.API"
dotnet run

# Start Frontend
cd "C:\Users\Deniz Nuran\OneDrive\Masaüstü\StockSync\stoksync-frontend"
npm run dev

# Seed Test Data (via Postman)
POST http://localhost:5000/api/TestData/seed
Authorization: Bearer YOUR_JWT_TOKEN

# Clear Test Data (via Postman)
DELETE http://localhost:5000/api/TestData/clear
Authorization: Bearer YOUR_JWT_TOKEN
```

---

Happy Testing! 🚀
