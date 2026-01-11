import { useState, useCallback } from 'react';
import { Package, Loader2, Layers, FileSpreadsheet, Store } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Toaster } from 'react-hot-toast';

import Layout from '../components/layout/Layout';
import {
  StatsCards,
  LowStockAlert,
  SourceFilterTabs,
  ProductsTable,
  Pagination,
  EmptyState,
  BulkEntryModal,
  ExcelImportModal,
  PlatformImportModal,
  TrendyolImportModal,
  HepsiburadaImportModal,
  EditProductModal,
  AddMappingModal,
  BulkEditModal,
  FilterModal,
  useProducts,
  useProductFiltering,
  useProductSorting,
  useProductStats,
  useSourceCounts,
  usePagination,
  useTrendyolImport,
  useHepsiburadaImport,
  useProductActions,
  DEFAULT_EDIT_FORM,
  DEFAULT_MAPPING_FORM,
  DEFAULT_PAGE_SIZE,
} from '../components/products';
import type {
  SourceFilter,
  SortField,
  SortDirection,
  StockStatusFilter,
  EditProductFormData,
  MappingFormData,
} from '../components/products';
import type { Product } from '../types';

export default function Products() {
  // Core data
  const { products, platforms, loading, hasPlatformAccess, refreshData } = useProducts();

  // Actions hook
  const actions = useProductActions(refreshData);

  // Filter states
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlatformFilter, setSelectedPlatformFilter] = useState<string | null>(null);
  const [stockStatusFilter, setStockStatusFilter] = useState<StockStatusFilter>('all');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [showLowStockAlert, setShowLowStockAlert] = useState(true);

  // Sort states
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_PAGE_SIZE);

  // Selection states
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [expandedProductId, setExpandedProductId] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMappingModal, setShowMappingModal] = useState(false);
  const [showBulkEntryModal, setShowBulkEntryModal] = useState(false);
  const [showExcelImportModal, setShowExcelImportModal] = useState(false);
  const [showPlatformImportModal, setShowPlatformImportModal] = useState(false);
  const [showBulkEditModal, setShowBulkEditModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Form data
  const [editFormData, setEditFormData] = useState<EditProductFormData>(DEFAULT_EDIT_FORM);
  const [mappingFormData, setMappingFormData] = useState<MappingFormData>(DEFAULT_MAPPING_FORM);
  const [bulkEditStocks, setBulkEditStocks] = useState<
    Record<number, { masterStock: number; safetyStock: number }>
  >({});

  // Computed data
  const stats = useProductStats(products);
  const sourceCounts = useSourceCounts(products);
  const filteredProducts = useProductFiltering(
    products, sourceFilter, searchQuery, selectedPlatformFilter, stockStatusFilter, showLowStockOnly
  );
  const sortedProducts = useProductSorting(filteredProducts, sortField, sortDirection);
  const { paginatedItems, totalPages, totalItems } = usePagination(sortedProducts, currentPage, itemsPerPage);

  // Platform import hooks
  const trendyolImport = useTrendyolImport(platforms, refreshData);
  const hepsiburadaImport = useHepsiburadaImport(platforms, refreshData);

  // Check if platforms already have imported products
  const trendyolConnection = platforms.find(p => p.platformType === 'Trendyol' && p.isActive);
  const hepsiburadaConnection = platforms.find(p => p.platformType === 'Hepsiburada' && p.isActive);

  const hasTrendyolProducts = trendyolConnection
    ? products.some(p => p.mappings?.some(m => m.platformConnectionId === trendyolConnection.id))
    : false;
  const hasHepsiburadaProducts = hepsiburadaConnection
    ? products.some(p => p.mappings?.some(m => m.platformConnectionId === hepsiburadaConnection.id))
    : false;

  // Filter handlers
  const handleFilterChange = useCallback((filter: SourceFilter) => {
    setSourceFilter(filter);
    setCurrentPage(1);
  }, []);

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  }, []);

  // Sort handler - 3 states: asc -> desc -> unsorted
  const handleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') {
        // asc -> desc
        setSortDirection('desc');
      } else {
        // desc -> unsorted (clear sort)
        setSortField(null);
        setSortDirection('asc');
      }
    } else {
      // New field - set field and start with ascending
      setSortField(field);
      setSortDirection('asc');
    }
  }, [sortField, sortDirection]);

  // Selection handlers
  const toggleProductSelection = useCallback((productId: number) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }, []);

  const toggleAllProducts = useCallback(() => {
    // Check if all paginated items are selected
    const allPaginatedSelected = paginatedItems.every(p => selectedProductIds.includes(p.id));
    if (allPaginatedSelected) {
      // Deselect all
      setSelectedProductIds([]);
    } else {
      // Select all paginated items
      setSelectedProductIds(paginatedItems.map((p) => p.id));
    }
  }, [paginatedItems, selectedProductIds]);

  const selectAllFilteredProducts = useCallback(() => {
    setSelectedProductIds(sortedProducts.map((p) => p.id));
  }, [sortedProducts]);

  // Edit handler
  const handleEdit = useCallback((product: Product) => {
    setSelectedProduct(product);
    setEditFormData({
      name: product.name,
      barcode: product.barcode || '',
      category: product.category || '',
      salePrice: product.salePrice || 0,
      masterStock: product.masterStock,
      safetyStock: product.safetyStock,
    });
    setShowEditModal(true);
  }, []);

  // Add mapping handler
  const handleAddMappingClick = useCallback((product: Product) => {
    setSelectedProduct(product);
    setMappingFormData(DEFAULT_MAPPING_FORM);
    setShowMappingModal(true);
  }, []);

  // Bulk edit setup
  const openBulkEditModal = useCallback(() => {
    const initialStocks: Record<number, { masterStock: number; safetyStock: number }> = {};
    selectedProductIds.forEach((id) => {
      const product = products.find((p) => p.id === id);
      if (product) {
        initialStocks[id] = { masterStock: product.masterStock, safetyStock: product.safetyStock };
      }
    });
    setBulkEditStocks(initialStocks);
    setShowBulkEditModal(true);
  }, [selectedProductIds, products]);

  const handleBulkStockChange = useCallback(
    (productId: number, field: 'masterStock' | 'safetyStock', value: number) => {
      setBulkEditStocks((prev) => ({ ...prev, [productId]: { ...prev[productId], [field]: value } }));
    },
    []
  );

  // Export handler
  const handleExport = useCallback(
    (type: 'excel' | 'csv' | 'template') => {
      if (type === 'template') {
        const templateData = [
          ['Barkod', 'Ürün Adı', 'SKU', 'Ana Stok', 'Güvenlik Stok'],
          ['8690123456789', 'Örnek Ürün', 'SKU-001', 100, 10],
        ];
        const ws = XLSX.utils.aoa_to_sheet(templateData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Şablon');
        XLSX.writeFile(wb, 'urun_sablonu.xlsx');
        return;
      }

      const exportData = sortedProducts.map((product) => ({
        Barkod: product.barcode || '',
        'Ürün Adı': product.name,
        SKU: product.masterSKU || '',
        'Ana Stok': product.masterStock,
        'Güvenlik Stok': product.safetyStock,
        Satılabilir: Math.max(product.masterStock - product.safetyStock, 0),
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Ürünler');
      XLSX.writeFile(wb, `urunler_${new Date().toISOString().split('T')[0]}.${type === 'excel' ? 'xlsx' : 'csv'}`);
    },
    [sortedProducts]
  );

  // Filter modal handlers
  const handleApplyFilters = useCallback(() => setCurrentPage(1), []);
  const handleResetFilters = useCallback(() => {
    setSelectedPlatformFilter(null);
    setStockStatusFilter('all');
    setCurrentPage(1);
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 text-green-500 animate-spin" />
            <p className="text-gray-500">Ürünler yükleniyor...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Toaster position="top-right" />
      <div className="flex flex-col min-h-[calc(100vh-180px)] space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg">
                <Package className="w-7 h-7 text-white" />
              </div>
              <h1 className="text-4xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                Ürünler
              </h1>
            </div>
            <p className="text-slate-600 font-medium ml-1">
              <span className="text-green-600 font-bold">{stats.totalProducts}</span> ürün
              •{" "}
              <span className="text-blue-600 font-bold">{stats.totalStock.toLocaleString('tr-TR')}</span> toplam stok
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowBulkEntryModal(true)}
              title="Birden fazla ürünü hızlıca ekleyin"
              className="group flex items-center gap-2 bg-white border-2 border-green-500 text-green-600 px-5 py-2.5 rounded-xl hover:bg-green-50 hover:shadow-lg hover:scale-105 transition-all duration-200 font-semibold"
            >
              <Layers className="w-5 h-5" />
              <span className="hidden md:inline">Çoklu Giriş</span>
            </button>
            <button
              onClick={() => setShowExcelImportModal(true)}
              title="Excel veya CSV dosyasından ürün aktarın"
              className="group flex items-center gap-2 bg-white border-2 border-blue-500 text-blue-600 px-5 py-2.5 rounded-xl hover:bg-blue-50 hover:shadow-lg hover:scale-105 transition-all duration-200 font-semibold"
            >
              <FileSpreadsheet className="w-5 h-5" />
              <span className="hidden md:inline">Excel</span>
            </button>
            {hasPlatformAccess && (
              <button
                onClick={() => setShowPlatformImportModal(true)}
                title="Trendyol veya Hepsiburada'dan ürün çekin"
                className="group flex items-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-3 rounded-xl hover:shadow-xl hover:scale-105 transition-all duration-200 font-semibold shadow-lg shadow-orange-500/30"
              >
                <Store className="w-5 h-5" />
                <span className="hidden md:inline">Platformdan Çek</span>
              </button>
            )}
          </div>
        </div>

        {products.length === 0 ? (
          <div className="flex-1 flex items-center justify-center min-h-[400px]">
            <EmptyState
              hasPlatformAccess={hasPlatformAccess}
              onBulkEntry={() => setShowBulkEntryModal(true)}
              onExcelImport={() => setShowExcelImportModal(true)}
              onPlatformImport={() => setShowPlatformImportModal(true)}
            />
          </div>
        ) : (
          <>
            <StatsCards stats={stats} loading={loading} />

            <LowStockAlert
              lowStockCount={stats.lowStockCount}
              outOfStockCount={stats.outOfStockCount}
              showLowStockOnly={showLowStockOnly}
              onToggleLowStockOnly={() => setShowLowStockOnly(!showLowStockOnly)}
              onDismiss={() => setShowLowStockAlert(false)}
              visible={showLowStockAlert}
            />

            <SourceFilterTabs
              activeFilter={sourceFilter}
              sourceCounts={sourceCounts}
              hasPlatformAccess={hasPlatformAccess}
              selectedCount={selectedProductIds.length}
              onFilterChange={handleFilterChange}
              onBulkEdit={openBulkEditModal}
              onBulkDelete={() => actions.handleBulkDelete(selectedProductIds, setSelectedProductIds)}
            />

            <ProductsTable
              products={paginatedItems}
              allFilteredProducts={sortedProducts}
              selectedProductIds={selectedProductIds}
              expandedProductId={expandedProductId}
              sortField={sortField}
              sortDirection={sortDirection}
              searchQuery={searchQuery}
              platforms={platforms}
              onSearchChange={handleSearchChange}
              onSort={handleSort}
              onToggleSelection={toggleProductSelection}
              onToggleAll={toggleAllProducts}
              onSelectAllFiltered={selectAllFilteredProducts}
              onExpand={setExpandedProductId}
              onEdit={handleEdit}
              onDelete={actions.handleDelete}
              onSync={actions.handleSync}
              onAddMapping={handleAddMappingClick}
              onOpenFilter={() => setShowFilterModal(true)}
              onExport={handleExport}
            />

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={(items) => { setItemsPerPage(items); setCurrentPage(1); }}
            />
          </>
        )}
      </div>

      {/* Modals */}
      <EditProductModal
        isOpen={showEditModal}
        product={selectedProduct}
        formData={editFormData}
        onClose={() => { setShowEditModal(false); setSelectedProduct(null); }}
        onChange={(data) => setEditFormData((prev) => ({ ...prev, ...data }))}
        onSubmit={(e) => { e.preventDefault(); if (selectedProduct) actions.handleUpdate(selectedProduct, editFormData, setShowEditModal, setSelectedProduct, setEditFormData); }}
      />

      <AddMappingModal
        isOpen={showMappingModal}
        product={selectedProduct}
        platforms={platforms}
        formData={mappingFormData}
        onClose={() => { setShowMappingModal(false); setSelectedProduct(null); }}
        onChange={(data) => setMappingFormData((prev) => ({ ...prev, ...data }))}
        onSubmit={(e) => { e.preventDefault(); if (selectedProduct) actions.handleAddMapping(selectedProduct, mappingFormData, setShowMappingModal, setMappingFormData, setSelectedProduct); }}
      />

      <BulkEntryModal isOpen={showBulkEntryModal} onClose={() => setShowBulkEntryModal(false)} onSubmit={actions.handleBulkEntry} />
      <ExcelImportModal isOpen={showExcelImportModal} onClose={() => setShowExcelImportModal(false)} onImport={actions.handleExcelImport} />

      <PlatformImportModal
        isOpen={showPlatformImportModal}
        platforms={platforms}
        hasTrendyolProducts={hasTrendyolProducts}
        hasHepsiburadaProducts={hasHepsiburadaProducts}
        onClose={() => setShowPlatformImportModal(false)}
        onTrendyolImport={trendyolImport.fetchProducts}
        onHepsiburadaImport={hepsiburadaImport.fetchProducts}
        onTrendyolResync={trendyolImport.resyncProducts}
        onHepsiburadaResync={hepsiburadaImport.resyncProducts}
      />

      <TrendyolImportModal
        isOpen={trendyolImport.isModalOpen}
        products={trendyolImport.products}
        selectedBarcodes={trendyolImport.selectedBarcodes}
        loading={trendyolImport.loading}
        onClose={trendyolImport.closeModal}
        onToggleSelection={trendyolImport.toggleSelection}
        onToggleAll={trendyolImport.toggleAll}
        onImport={trendyolImport.importProducts}
      />

      <HepsiburadaImportModal
        isOpen={hepsiburadaImport.isModalOpen}
        products={hepsiburadaImport.products}
        selectedSkus={hepsiburadaImport.selectedSkus}
        loading={hepsiburadaImport.loading}
        onClose={hepsiburadaImport.closeModal}
        onToggleSelection={hepsiburadaImport.toggleSelection}
        onToggleAll={hepsiburadaImport.toggleAll}
        onImport={hepsiburadaImport.importProducts}
      />

      <BulkEditModal
        isOpen={showBulkEditModal}
        products={products}
        selectedIds={selectedProductIds}
        stocks={bulkEditStocks}
        onClose={() => setShowBulkEditModal(false)}
        onStockChange={handleBulkStockChange}
        onSubmit={() => actions.handleBulkEdit(selectedProductIds, products, bulkEditStocks, setShowBulkEditModal, setSelectedProductIds, setBulkEditStocks)}
      />

      <FilterModal
        isOpen={showFilterModal}
        platforms={platforms}
        selectedPlatform={selectedPlatformFilter}
        stockStatus={stockStatusFilter}
        onClose={() => setShowFilterModal(false)}
        onPlatformChange={setSelectedPlatformFilter}
        onStockStatusChange={setStockStatusFilter}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />
    </Layout>
  );
}
