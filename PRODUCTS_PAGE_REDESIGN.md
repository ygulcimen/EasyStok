# Products Page Redesign Document

## Current Issues
- Products.tsx is 2700+ lines - too complex
- Trendyol import doesn't work properly (result messages overwrite/don't fit)
- Changes in one area break other functionality
- Too many modals and states in a single file

---

## Required Features

### 1. Stats Cards (Always Visible at Top)
```
┌─────────────┬─────────────┬─────────────┬─────────────┐
│ Toplam Ürün │ Toplam Stok │ Düşük Stok  │ Tükenenler  │
│     42      │   1,250     │      5      │      2      │
└─────────────┴─────────────┴─────────────┴─────────────┘
```
- 4 cards in a row (grid-cols-4 on desktop, grid-cols-2 on mobile)
- Toplam Ürün: Green icon
- Toplam Stok: Blue icon
- Düşük Stok: Orange with left border (warning style)
- Tükenenler: Red with left border (danger style)

### 2. Low Stock Alert Card (Conditional)
- Only show when lowStockCount > 0 OR outOfStockCount > 0
- Orange/red gradient background
- Shows count of products needing attention
- Has "Sadece Uyarıları Göster" toggle button
- Dismissible with X button

### 3. Source Filter Tabs
```
┌──────────────────────────────────────────────────────────┐
│ [Tümü (42)] [Platform (30)] [Manuel (10)] [İçe Aktar (2)]│
└──────────────────────────────────────────────────────────┘
```
- Tümü: Always visible, green when active
- Platform: Only for Pro/İşletme users (hasPlatformAccess), orange when active
- Manuel: Always visible, green when active
- İçe Aktarılan: Only show if sourceCounts.import > 0, blue when active
- Bulk action buttons appear on right when products selected

### 4. Products Table
- Search input with filter button
- Export dropdown (Excel, CSV, Template)
- Column headers: Checkbox, Ürün, SKU/Barkod, Platform Stok, Ana Stok, Güv. Stok, Satılabilir, Actions
- Expandable rows showing platform mappings
- Pagination at bottom

### 5. Empty State (When No Products)
Show 3 option cards:
```
┌─────────────────┬─────────────────┬─────────────────┐
│   Çoklu Giriş   │ Excel'den Aktar │ Platformdan Çek │
│   (Green)       │    (Blue)       │    (Orange)     │
└─────────────────┴─────────────────┴─────────────────┘
```

---

## Modals Needed

### 1. Çoklu Giriş Modal (Bulk Entry)
- Header: Green gradient, "Çoklu Ürün Girişi" title
- Warning at TOP: "Önemli: Her ürünün barkodu benzersiz (unique) olmalıdır..."
- Spreadsheet-style grid (grid-cols-12):
  - # (col-span-1)
  - Barkod * (col-span-3)
  - Ürün Adı * (col-span-3)
  - SKU (col-span-2)
  - Ana Stok (col-span-1)
  - Güv. Stok (col-span-1)
  - Delete button (col-span-1)
- Start with 5 empty rows
- "Satır Ekle" button to add more rows
- "Ürünleri Ekle" submit button

### 2. Excel Import Modal
- Header: Blue gradient, "Excel'den Aktar" title
- Warning at TOP about unique barcodes
- File upload area (drag & drop style)
- Example format table with 5 columns, 2 rows:
  ```
  | Barkod*       | Ürün Adı*    | SKU     | Ana Stok | Güvenlik Stok |
  |---------------|--------------|---------|----------|---------------|
  | 8690123456789 | Örnek Ürün 1 | SKU-001 | 100      | 10            |
  | 8690987654321 | Örnek Ürün 2 | SKU-002 | 50       | 5             |
  ```
- Footer with "İptal" button

### 3. Platform Import Modal
- Header: Orange gradient, "Platformdan Ürün Çek" title
- If no platforms connected:
  - Show "Platform Bağlantısı Yok" message
  - "Platform Bağla" button -> navigates to /platforms
- If platforms connected:
  - List each platform with "Ürünleri Çek" button
  - Trendyol: Orange styling
  - Hepsiburada: Purple styling

### 4. Trendyol Import Modal (Product Selection)
- Shows after fetching products from Trendyol API
- Header: Orange, "Trendyol Ürünleri"
- List of products with checkboxes
- Select all option
- "İçe Aktar" button to import selected products
- Should show proper loading states and result messages

### 5. Create Product Modal
- Simple form: masterSKU, name, masterStock, safetyStock
- Used for single product creation

### 6. Edit Product Modal
- Same as create but pre-filled with existing data

### 7. Add Mapping Modal
- For linking a product to a platform
- Platform dropdown, platformProductId, platformBarcode fields

### 8. Bulk Edit Modal
- For editing multiple products' stock at once
- Shows list of selected products with stock inputs

### 9. Filter Modal
- Platform filter dropdown
- Stock status filter (Tümü, Normal, Düşük Stok, Tükendi)

---

## Recommended Architecture

### Split into Components:
```
src/pages/Products.tsx (main page, ~300-400 lines)
src/components/products/
  ├── StatsCards.tsx
  ├── LowStockAlert.tsx
  ├── SourceFilterTabs.tsx
  ├── ProductsTable.tsx
  ├── ProductRow.tsx
  ├── Pagination.tsx
  ├── EmptyState.tsx
  └── modals/
      ├── BulkEntryModal.tsx
      ├── ExcelImportModal.tsx
      ├── PlatformImportModal.tsx
      ├── TrendyolImportModal.tsx
      ├── CreateProductModal.tsx
      ├── EditProductModal.tsx
      ├── AddMappingModal.tsx
      ├── BulkEditModal.tsx
      └── FilterModal.tsx
```

### State Management:
- Keep main state in Products.tsx
- Pass handlers and data as props to components
- Use custom hooks for complex logic (e.g., useTrendyolImport)

---

## Trendyol Import Flow (IMPORTANT - Currently Broken)

1. User clicks "Platformdan Çek" -> Opens Platform Import Modal
2. User clicks "Ürünleri Çek" on Trendyol -> Calls handleImportTrendyolProducts()
3. Shows loading with Swal
4. Fetches products from Trendyol API
5. Opens TrendyolImportModal showing fetched products
6. User selects products and clicks "İçe Aktar"
7. Products are created with mappings
8. Shows success/error message
9. Refreshes product list

Key functions:
- handleFetchTrendyolProducts() - Fetches from API
- handleImportTrendyolProducts() - Orchestrates the import
- handleConfirmTrendyolImport() - Actually imports selected products

---

## API Endpoints Used

Products:
- GET /products - Get all products
- POST /products - Create product
- PUT /products/{id} - Update product
- DELETE /products/{id} - Delete product
- POST /products/bulk-delete - Bulk delete
- POST /products/{id}/mappings - Add platform mapping
- POST /products/{id}/sync - Sync to platforms
- PUT /products/{id}/master-stock - Update master stock
- PUT /products/{id}/platform-stock - Update platform stock

Platforms:
- GET /platforms - Get connected platforms

Trendyol:
- GET /trendyol/products - Fetch Trendyol products
- POST /trendyol/import - Import products from Trendyol

---

## Styling Notes

- Use SweetAlert2 (Swal) for loading states and confirmations
- Dark theme for Swal: background: '#1e293b', color: '#fff'
- Use createPortal for modals to render at document.body level
- Tailwind CSS classes
- Green primary color for main actions
- Orange for Trendyol-related
- Purple for Hepsiburada-related
- Use Lucide React icons

---

## Turkish Labels Reference

- Toplam Ürün = Total Products
- Toplam Stok = Total Stock
- Düşük Stok = Low Stock
- Tükenenler = Out of Stock
- Güvenlik Stok (Güv. Stok) = Safety Stock
- Ana Stok = Master Stock
- Satılabilir = Sellable
- Çoklu Giriş = Bulk Entry
- Excel'den Aktar = Import from Excel
- Platformdan Çek = Pull from Platform
- Ürünleri Çek = Pull Products
- Bağlı = Connected
- Toplu Düzenle = Bulk Edit
- Toplu Sil = Bulk Delete
