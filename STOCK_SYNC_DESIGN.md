# EasyStok - Stock Management System Design

## Final Decisions (Agreed)

### Core Principles
1. **Product = User's Inventory Item** - Products are NEVER deleted, only ProductMappings
2. **Barcode = Universal Identifier** - Case-insensitive matching across platforms
3. **MasterStock = User's Warehouse Stock** - Independent from platform stocks
4. **Platform-First or Master-First** - User chooses their approach

---

## Data Model (Option A - Single Table)

### Product Table
```
Product (User's Inventory)
├── Id, UserId
├── Name, MasterSKU, Barcode (universal identifier)
├── MasterStock (actual warehouse stock)
├── SafetyStock (minimum threshold)
├── SalePrice, CostPrice
├── Source ("manual" | "platform")
└── CreatedAt, UpdatedAt
```

### ProductMapping Table
```
ProductMapping (Sales Channel)
├── Id, ProductId, PlatformConnectionId
├── PlatformProductId, PlatformSKU, PlatformBarcode
├── AllocatedStock (what user shows on platform)
├── CurrentStockOnPlatform (actual on platform)
├── LastSyncedAt
└── CreatedAt
```

### Key Rules
- `AllocatedStock` can equal `MasterStock` (show full stock everywhere)
- When order comes in: Deduct from MasterStock → Sync to all platforms if needed
- **NEVER delete Products** - Only delete/remove ProductMappings
- When merging products by barcode: Take **HIGHEST** stock as MasterStock

---

## User Approaches

### 1. Platform-First (Most Common)
```
User connects Trendyol → Import products → MasterStock = Platform stock
User connects HB → Import (merge by barcode) → MasterStock = MAX(current, HB stock)
```

### 2. Master-First (Advanced)
```
User uploads Excel → Products created with MasterStock
User connects platforms → Auto-match by Barcode → Create mappings
```

### 3. No-Platform (Basic Plan)
```
User uploads Excel or adds manually → Only MasterStock management
No platform integrations → Simple inventory tracking
```

---

## Stock Sync Logic

### On Order Received (from any platform)
1. Deduct from MasterStock
2. For EACH platform mapping:
   - If `AllocatedStock > MasterStock` → Set `AllocatedStock = MasterStock`
   - Sync to platform API
3. Record in ProcessedOrders for idempotency

### On Order Cancelled
1. Refund to MasterStock
2. Optionally restore platform stocks (based on ProcessedOrders record)

### Weekly Platform Sync
1. Fetch current stock from all platforms
2. Compare with our `CurrentStockOnPlatform`
3. If mismatch found → Notify user (don't auto-fix)
4. User decides: Use platform value OR push our value

---

## Excel Import/Export

### Template Format
```
| Barkod*     | Ürün Adı*       | SKU       | Master Stok* | Güvenlik Stok | Satış Fiyatı |
|-------------|-----------------|-----------|--------------|---------------|--------------|
| 8680001234  | iPhone Kılıfı   | SKU-001   | 50           | 5             | 149.90       |
| 8680005678  | Samsung Kılıfı  | SKU-002   | 30           | 3             | 129.90       |

* = Zorunlu alan (Required field)
```

### Import Logic
1. Parse Excel/CSV file
2. Match by Barcode (case-insensitive)
3. If exists: Update MasterStock, SafetyStock, SalePrice
4. If new: Create Product with Source="manual"
5. Show preview with changes before applying
6. Apply changes

### Export Logic
1. Include all user's products
2. Include platform stocks as read-only columns
3. Format: Both .xlsx and .csv options

---

## UI Design - Products Page

### Header Section
```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Ürünler                                                    [Ara... 🔍]    │
│                                                                             │
│  [📥 Excel İndir]  [📤 Excel Yükle]  [➕ Ürün Ekle]                        │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Empty State (First-time user)
```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                    🎯 Ürünlerinizi Nasıl Eklemek İstersiniz?               │
│                                                                             │
│     ┌──────────────────────┐         ┌──────────────────────┐              │
│     │   📦 Platformdan     │         │   📋 Excel ile       │              │
│     │                      │         │                      │              │
│     │  Trendyol veya       │         │  Ürün listenizi      │              │
│     │  Hepsiburada'dan     │         │  Excel dosyası       │              │
│     │  otomatik içe aktar  │         │  ile toplu yükleyin  │              │
│     │                      │         │                      │              │
│     │  [Platformlara Git]  │         │  [Örnek İndir]       │              │
│     └──────────────────────┘         └──────────────────────┘              │
│                                                                             │
│     💡 İpucu: Her iki yöntemi de kullanabilirsiniz.                        │
│        Platform ürünleri barkod ile otomatik eşleşir.                      │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Products Table
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ □ │ Ürün Adı          │ Barkod       │ Master Stok │ Platformlar    │ İşlem │
├───┼───────────────────┼──────────────┼─────────────┼────────────────┼───────┤
│ □ │ iPhone 15 Kılıf   │ 8680001234   │ 50          │ 🟠 50  🟣 45   │ ⋮     │
│ □ │ Samsung S24 Kılıf │ 8680005678   │ 30          │ 🟠 30  🟣 30   │ ⋮     │
│ □ │ Xiaomi Kılıf      │ 8680009012   │ ⚠️ 5        │ 🟠 5   🟣 5    │ ⋮     │
│ □ │ Huawei Kılıf      │ 8680003456   │ 🔴 0        │ 🟠 0   🟣 0    │ ⋮     │
│ □ │ Oppo Kılıf        │ 8680007890   │ 25          │ —              │ ⋮     │
└─────────────────────────────────────────────────────────────────────────────┘

Legend:
🟠 = Trendyol
🟣 = Hepsiburada
⚠️ = Below safety stock (yellow)
🔴 = Zero stock (red)
— = No platform mapping
```

### Product Edit Modal
```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Ürün Düzenle                                                    [X]       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  Ürün Adı:     [iPhone 15 Kılıf                    ]                       │
│  Barkod:       [8680001234                         ]                       │
│  SKU:          [SKU-001                            ]                       │
│                                                                             │
│  ─── Stok Bilgileri ───────────────────────────────────────────            │
│                                                                             │
│  Master Stok:      [50    ]  (Depodaki gerçek stok)                        │
│  Güvenlik Stok:    [5     ]  (Minimum uyarı seviyesi)                      │
│                                                                             │
│  ─── Platform Stokları ────────────────────────────────────────            │
│                                                                             │
│  🟠 Trendyol:      50  ✓ Senkron                                           │
│  🟣 Hepsiburada:   45  ⚠️ Güncelleme bekliyor                              │
│                                                                             │
│  ─── Fiyat ────────────────────────────────────────────────────            │
│                                                                             │
│  Satış Fiyatı:     [149.90 ] ₺                                             │
│  Maliyet:          [75.00  ] ₺                                             │
│                                                                             │
│                                              [İptal]  [Kaydet]             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Quick Stock Update (Inline)
```
┌──────────────────────────────────────┐
│  Master Stok: [-] 50 [+]  [Kaydet]  │
└──────────────────────────────────────┘
```

---

## Implementation Order

### Phase 1: Backend Foundation
1. ✅ Fix Hepsiburada order sync (date format, URL)
2. ✅ Update import logic for barcode matching (case-insensitive)
3. ⬜ Fix deletion logic (don't delete Products, only Mappings)
4. ⬜ Update merge logic to take MAX stock
5. ⬜ Add Excel export endpoint
6. ⬜ Add Excel import endpoint with preview

### Phase 2: Frontend Products Page
1. ⬜ New empty state UI with two options
2. ⬜ Excel download/upload buttons
3. ⬜ Import preview modal
4. ⬜ Updated products table design
5. ⬜ Product edit modal redesign
6. ⬜ Quick stock update feature

### Phase 3: Weekly Sync & Notifications
1. ⬜ Weekly platform stock comparison job
2. ⬜ Mismatch detection and storage
3. ⬜ User notification for mismatches
4. ⬜ UI for resolving mismatches

---

## Files to Modify

### Backend
- `StokSync.API/Controllers/ProductsController.cs` - Excel endpoints
- `StokSync.API/Controllers/TrendyolIntegrationController.cs` - Don't delete products
- `StokSync.API/Controllers/HepsiburadaIntegrationController.cs` - Don't delete products
- `StokSync.Infrastructure/Services/ProductService.cs` - Excel import/export

### Frontend
- `stoksync-frontend/src/pages/Products.tsx` - Complete redesign
- `stoksync-frontend/src/components/products/EmptyState.tsx` (NEW)
- `stoksync-frontend/src/components/products/ProductEditModal.tsx` (NEW)
- `stoksync-frontend/src/components/products/ExcelImportModal.tsx` (NEW)
- `stoksync-frontend/src/services/api.ts` - New endpoints

---

## Removed Features
- ❌ Otomatik Senkronizasyon toggle (replaced with weekly check + user notification)
- ❌ Auto-push to platforms without user knowledge
