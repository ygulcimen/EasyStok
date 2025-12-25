# TRENDYOL API DOCUMENTATION - COMPLETE REFERENCE FOR CLAUDE CODE

## 📋 OVERVIEW
Trendyol Marketplace API allows partners to integrate their e-commerce systems with Trendyol for:
- Product management
- Stock and price updates
- Order processing
- Invoice management
- Customer queries

---

## 🔑 AUTHENTICATION

### Method: Basic Authentication (HTTP Basic Auth)
```
Authorization: Basic base64(apiKey:apiSecret)
```

### Credentials Required:
- **API Key**: Provided by Trendyol Seller Panel
- **API Secret**: Provided by Trendyol Seller Panel
- **Supplier ID**: Your unique seller identifier

### Authentication Header Format:
```
Authorization: Basic {base64_encode(apiKey:apiSecret)}
Content-Type: application/json
User-Agent: {YourAppName} - {SupplierId}
```

### Example (C#):
```csharp
var credentials = Convert.ToBase64String(
    Encoding.ASCII.GetBytes($"{apiKey}:{apiSecret}")
);
client.DefaultRequestHeaders.Authorization = 
    new AuthenticationHeaderValue("Basic", credentials);
```

---

## 🌐 BASE URLs

### Production (ACTIVE):
```
https://apigw.trendyol.com
```

### Staging/Sandbox:
```
https://stageapigw.trendyol.com
```

### Deprecated (Old):
```
https://api.trendyol.com  // Being phased out
```

**⚠️ IMPORTANT: Use `apigw.trendyol.com` for all new integrations!**

---

## 📦 PRODUCTS API

### Base Path: `/sapigw/suppliers/{supplierId}`

### 1. Get Products (List)
**Endpoint:**
```
GET /sapigw/suppliers/{supplierId}/products
```

**Query Parameters:**
- `approved` (boolean): Filter by approval status
- `barcode` (string): Filter by barcode
- `startDate` (string): Start date (format: Unix timestamp in milliseconds)
- `endDate` (string): End date
- `page` (int): Page number (default: 0)
- `size` (int): Page size (default: 50, max: 200)
- `dateQueryType` (string): "CREATED_DATE" or "LAST_MODIFIED_DATE"
- `archived` (boolean): Include archived products

**Request Example:**
```http
GET https://apigw.trendyol.com/sapigw/suppliers/123456/products?page=0&size=50&approved=true
Authorization: Basic YXBpa2V5OmFwaXNlY3JldA==
Content-Type: application/json
User-Agent: StokSync - 123456
```

**Response Example:**
```json
{
  "content": [
    {
      "id": 12345678,
      "productCode": "PROD-001",
      "barcode": "8690123456789",
      "title": "Nike Air Max 90",
      "brand": "Nike",
      "brandId": 1791,
      "categoryName": "Ayakkabı",
      "categoryId": 411,
      "quantity": 50,
      "stockCode": "STK-001",
      "listPrice": 1999.99,
      "salePrice": 1499.99,
      "vatRate": 18,
      "currencyType": "TRY",
      "images": [
        {"url": "https://cdn.trendyol.com/image1.jpg"}
      ],
      "locked": false,
      "approved": true,
      "archived": false,
      "hasActiveCampaign": false
    }
  ],
  "page": 0,
  "size": 50,
  "totalElements": 150,
  "totalPages": 3
}
```

---

### 2. Create Products (Batch)
**Endpoint:**
```
POST /sapigw/suppliers/{supplierId}/v2/products
```

**Request Body:**
```json
{
  "items": [
    {
      "barcode": "8690123456789",
      "title": "Nike Air Max 90 Beyaz Spor Ayakkabı",
      "productMainId": "NIKE-AIR-001",
      "brandId": 1791,
      "categoryId": 411,
      "quantity": 100,
      "stockCode": "STK-001",
      "dimensionalWeight": 1,
      "description": "Ürün açıklaması buraya",
      "currencyType": "TRY",
      "listPrice": 1999.99,
      "salePrice": 1499.99,
      "vatRate": 18,
      "cargoCompanyId": 10,
      "images": [
        {"url": "https://example.com/image1.jpg"}
      ],
      "attributes": [
        {
          "attributeId": 338,
          "attributeValueId": 5216,
          "customAttributeValue": null
        }
      ]
    }
  ]
}
```

**Response:**
```json
{
  "batchRequestId": "5631d1a1-ec81-496f-9407-12345678-1529820717",
  "items": [
    {
      "barcode": "8690123456789",
      "status": "SUCCESS",
      "failureReasons": []
    }
  ]
}
```

---

### 3. Update Price and Stock
**Endpoint:**
```
POST /sapigw/suppliers/{supplierId}/products/price-and-inventory
```

**Request Body:**
```json
{
  "items": [
    {
      "barcode": "8690123456789",
      "quantity": 75,
      "salePrice": 1299.99,
      "listPrice": 1999.99
    }
  ]
}
```

**Response:**
```json
{
  "batchRequestId": "batch-12345",
  "items": [
    {
      "barcode": "8690123456789",
      "status": "SUCCESS",
      "failureReasons": []
    }
  ]
}
```

**⚠️ IMPORTANT NOTES:**
- Stock updates are processed asynchronously
- Use `batchRequestId` to check status
- Updates typically process within 1-5 minutes
- Maximum 1000 items per request

---

### 4. Get Batch Request Result
**Endpoint:**
```
GET /sapigw/suppliers/{supplierId}/products/batch-requests/{batchRequestId}
```

**Response:**
```json
{
  "batchRequestId": "batch-12345",
  "status": "COMPLETED",
  "items": [
    {
      "barcode": "8690123456789",
      "status": "SUCCESS",
      "failureReasons": []
    }
  ]
}
```

**Status Values:**
- `PENDING`: Request is queued
- `PROCESSING`: Being processed
- `COMPLETED`: All items processed
- `FAILED`: Batch failed

---

### 5. Get Product by Barcode
**Endpoint:**
```
GET /sapigw/suppliers/{supplierId}/products?barcode={barcode}
```

---

## 📋 ORDERS API

### Base Path: `/sapigw/suppliers/{supplierId}/orders`

### 1. Get Orders (List)
**Endpoint:**
```
GET /sapigw/suppliers/{supplierId}/orders
```

**Query Parameters:**
- `page` (int): Page number (default: 0)
- `size` (int): Page size (default: 50, max: 200)
- `status` (string): Filter by status
- `orderByField` (string): "PackageLastModifiedDate" or "CreatedDate"
- `orderByDirection` (string): "ASC" or "DESC"
- `startDate` (long): Unix timestamp in milliseconds
- `endDate` (long): Unix timestamp in milliseconds
- `shipmentPackageIds` (string): Comma-separated package IDs

**Order Status Values:**
- `Created`: Order created
- `Picking`: Being picked from warehouse
- `Invoiced`: Invoice generated
- `Shipped`: Shipped to customer
- `Delivered`: Delivered to customer
- `Cancelled`: Order cancelled
- `Returned`: Order returned
- `Unpacked`: Unpacked by customer
- `UnDelivered`: Delivery failed

**Request Example:**
```http
GET https://apigw.trendyol.com/sapigw/suppliers/123456/orders?page=0&size=50&status=Created
Authorization: Basic YXBpa2V5OmFwaXNlY3JldA==
Content-Type: application/json
```

**Response Example:**
```json
{
  "content": [
    {
      "orderNumber": "TY123456789",
      "grossAmount": 1499.99,
      "totalDiscount": 200.00,
      "totalTyDiscount": 100.00,
      "taxNumber": null,
      "invoiceAddress": {
        "firstName": "Ahmet",
        "lastName": "Yılmaz",
        "address": "Kadıköy, İstanbul",
        "city": "İstanbul",
        "district": "Kadıköy",
        "postalCode": "34710",
        "phoneNumber": "05321234567"
      },
      "customerFirstName": "Ahmet",
      "customerLastName": "Yılmaz",
      "customerEmail": "ahmet@example.com",
      "customerId": 12345,
      "orderDate": 1699920000000,
      "cargoTrackingNumber": "1234567890",
      "cargoProviderName": "Yurtiçi Kargo",
      "lines": [
        {
          "productName": "Nike Air Max 90",
          "barcode": "8690123456789",
          "quantity": 2,
          "price": 1499.99,
          "discount": 200.00,
          "currencyCode": "TRY",
          "productSize": "42",
          "productColor": "Beyaz",
          "merchantSku": "STK-001",
          "orderLineItemStatusName": "Created"
        }
      ],
      "shipmentPackageStatus": "Created"
    }
  ],
  "page": 0,
  "size": 50,
  "totalElements": 127,
  "totalPages": 3
}
```

---

### 2. Get Order by Order Number
**Endpoint:**
```
GET /sapigw/suppliers/{supplierId}/orders?orderNumber={orderNumber}
```

---

### 3. Update Tracking Number
**Endpoint:**
```
PUT /sapigw/suppliers/{supplierId}/shipment-packages/{packageId}/update-tracking-number
```

**Request Body:**
```json
{
  "trackingNumber": "1234567890"
}
```

---

## 🏷️ CATEGORIES & BRANDS API

### 1. Get Categories
**Endpoint:**
```
GET /sapigw/product-categories
```

**Response:**
```json
{
  "categories": [
    {
      "id": 411,
      "name": "Ayakkabı",
      "parentId": 410,
      "subCategories": [
        {
          "id": 412,
          "name": "Spor Ayakkabı",
          "parentId": 411
        }
      ]
    }
  ]
}
```

---

### 2. Get Brands
**Endpoint:**
```
GET /sapigw/brands
```

**Query Parameters:**
- `name` (string): Search by brand name
- `page` (int): Page number
- `size` (int): Page size

**Response:**
```json
{
  "brands": [
    {
      "id": 1791,
      "name": "Nike",
      "logoUrl": "https://cdn.trendyol.com/nike-logo.jpg"
    }
  ]
}
```

---

### 3. Get Category Attributes
**Endpoint:**
```
GET /sapigw/product-categories/{categoryId}/attributes
```

**Response:**
```json
{
  "categoryAttributes": [
    {
      "attribute": {
        "id": 338,
        "name": "Beden"
      },
      "required": true,
      "allowCustom": false,
      "attributeValues": [
        {
          "id": 5216,
          "name": "42"
        },
        {
          "id": 5217,
          "name": "43"
        }
      ]
    }
  ]
}
```

---

## 📊 SUPPLIER API

### Get Supplier Information
**Endpoint:**
```
GET /sapigw/suppliers/{supplierId}
```

**Response:**
```json
{
  "id": 123456,
  "name": "Ayakkabı Dünyası",
  "email": "info@ayakkabi.com",
  "taxNumber": "1234567890",
  "taxOffice": "Kadıköy",
  "address": "İstanbul, Turkey"
}
```

---

## ⚠️ RATE LIMITS

### Default Limits:
- **Products API**: 1000 requests/hour
- **Orders API**: 2000 requests/hour
- **Stock Update API**: 500 requests/hour

### Best Practices:
- Implement exponential backoff on 429 errors
- Cache category/brand data (changes rarely)
- Batch stock updates (max 1000 items per request)
- Use webhooks instead of polling for orders

### Rate Limit Headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 950
X-RateLimit-Reset: 1699920000
```

---

## 🔔 WEBHOOKS

### Register Webhook
**Endpoint:**
```
POST /sapigw/suppliers/{supplierId}/webhooks
```

**Request Body:**
```json
{
  "url": "https://your-app.com/webhook/trendyol",
  "subscribedStatuses": [
    "Created",
    "Picking",
    "Invoiced",
    "Shipped",
    "Delivered",
    "Cancelled",
    "Returned"
  ]
}
```

### Webhook Payload Example:
```json
{
  "orderNumber": "TY123456789",
  "status": "Shipped",
  "timestamp": 1699920000000,
  "packageId": "PKG-12345"
}
```

---

## ❌ ERROR CODES

### Common Error Responses:

**401 Unauthorized:**
```json
{
  "code": "AUTHENTICATION_ERROR",
  "message": "Invalid API credentials"
}
```

**400 Bad Request:**
```json
{
  "code": "VALIDATION_ERROR",
  "message": "Invalid request body",
  "errors": [
    {
      "field": "barcode",
      "message": "Barcode is required"
    }
  ]
}
```

**429 Too Many Requests:**
```json
{
  "code": "RATE_LIMIT_EXCEEDED",
  "message": "Rate limit exceeded. Try again in 3600 seconds"
}
```

**404 Not Found:**
```json
{
  "code": "NOT_FOUND",
  "message": "Product not found"
}
```

**500 Internal Server Error:**
```json
{
  "code": "INTERNAL_ERROR",
  "message": "An error occurred on our end"
}
```

---

## 🛠️ IMPLEMENTATION NOTES

### 1. Stock Synchronization Best Practices:
- Poll products every 10-15 minutes
- Use `dateQueryType=LAST_MODIFIED_DATE` for efficiency
- Store `lastModifiedDate` to fetch only changed products
- Batch updates in groups of 1000 items

### 2. Order Fetching Best Practices:
- Poll orders every 15 minutes
- Filter by `status=Created` for new orders
- Use webhooks for real-time updates (recommended)
- Store `orderDate` to avoid duplicate processing

### 3. Product Creation:
- Always validate required attributes before submitting
- Use `batchRequestId` to check async results
- Retry failed items with corrected data
- Cache category/brand IDs to avoid repeated lookups

### 4. Authentication:
- Store credentials securely (encrypted)
- Reuse HttpClient instances (don't create per request)
- Test authentication on startup
- Handle 401 errors gracefully

---

## 📝 EXAMPLE WORKFLOW: STOCK SYNC

```
1. GET /products?dateQueryType=LAST_MODIFIED_DATE&startDate={lastSync}
   → Fetch products modified since last sync

2. For each product:
   - Calculate sellableStock = masterStock - safetyStock
   - Add to batch update list

3. POST /products/price-and-inventory
   → Send batch update (max 1000 items)

4. GET /batch-requests/{batchRequestId}
   → Check batch status (wait if PENDING/PROCESSING)

5. Update lastSync timestamp
   → Store for next sync cycle

6. Repeat every 10 minutes via Hangfire job
```

---

## 📝 EXAMPLE WORKFLOW: ORDER FETCH

```
1. GET /orders?status=Created&startDate={lastSync}
   → Fetch new orders

2. For each order:
   - Save to database
   - Send email notification to seller
   - Update local inventory (if needed)

3. Update lastSync timestamp

4. Repeat every 15 minutes via Hangfire job

ALTERNATIVE (BETTER):
→ Use webhooks to receive order notifications in real-time
→ No polling needed!
```

---

## 🔗 OFFICIAL RESOURCES

- **Documentation**: https://developers.trendyol.com/en/docs/overview
- **Postman Collection**: https://api.postman.com/collections/36945960-f299f4ac-3cc4-4046-9265-3ca292b35deb
- **Seller Panel**: https://partner.trendyol.com
- **Support**: partner@trendyol.com

---

## ⚡ QUICK REFERENCE TABLE

| Feature | Endpoint | Method | Rate Limit |
|---------|----------|--------|------------|
| List Products | `/suppliers/{id}/products` | GET | 1000/hour |
| Create Products | `/suppliers/{id}/v2/products` | POST | 500/hour |
| Update Stock/Price | `/suppliers/{id}/products/price-and-inventory` | POST | 500/hour |
| List Orders | `/suppliers/{id}/orders` | GET | 2000/hour |
| Get Categories | `/product-categories` | GET | Unlimited |
| Get Brands | `/brands` | GET | Unlimited |
| Register Webhook | `/suppliers/{id}/webhooks` | POST | 10/hour |

---

## 🎯 INTEGRATION CHECKLIST FOR CLAUDE CODE

- [ ] Implement Basic Auth with API Key + Secret
- [ ] Use base URL: `https://apigw.trendyol.com`
- [ ] Create TrendyolService class
- [ ] Implement GetProducts with pagination
- [ ] Implement UpdatePriceAndInventory (batch)
- [ ] Implement GetOrders with status filter
- [ ] Add error handling for 401, 429, 500
- [ ] Implement retry logic with exponential backoff
- [ ] Cache category/brand data
- [ ] Store lastModifiedDate for incremental syncs
- [ ] Test with sandbox environment first
- [ ] Add logging for all API calls
- [ ] Handle batchRequestId async responses

---

**This document contains everything Claude Code needs to build a complete Trendyol integration!** 🚀
