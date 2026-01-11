import type { Product, PlatformConnection, Subscription } from '../../types';

// Source filter type
export type SourceFilter = 'all' | 'platform' | 'manual' | 'import';

// Sort configuration
export type SortField = 'name' | 'masterStock' | 'safetyStock';
export type SortDirection = 'asc' | 'desc';

// Stock status filter
export type StockStatusFilter = 'all' | 'low' | 'out' | 'normal';

// Bulk entry row type
export interface BulkEntryRow {
  id: number;
  barcode: string;
  name: string;
  sku: string;
  stock: number;
  safetyStock: number;
}

// Source counts for filter tabs
export interface SourceCounts {
  all: number;
  platform: number;
  manual: number;
  import: number;
}

// Stats for cards
export interface ProductStats {
  totalProducts: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
}

// Form data types
export interface CreateProductFormData {
  masterSKU: string;
  name: string;
  barcode: string;
  category: string;
  salePrice: number;
  masterStock: number;
  safetyStock: number;
}

export interface EditProductFormData {
  name: string;
  barcode: string;
  category: string;
  salePrice: number;
  masterStock: number;
  safetyStock: number;
}

export interface MappingFormData {
  platformConnectionId: number;
  platformProductId: string;
  platformBarcode: string;
}

// Modal state type for managing all modals
export interface ModalState {
  create: boolean;
  edit: boolean;
  mapping: boolean;
  bulkEntry: boolean;
  excelImport: boolean;
  platformImport: boolean;
  trendyolImport: boolean;
  hepsiburadaImport: boolean;
  bulkEdit: boolean;
  filter: boolean;
}

// Props interfaces for components
export interface StatsCardsProps {
  stats: ProductStats;
  loading?: boolean;
}

export interface LowStockAlertProps {
  lowStockCount: number;
  outOfStockCount: number;
  showLowStockOnly: boolean;
  onToggleLowStockOnly: () => void;
  onDismiss: () => void;
  visible: boolean;
}

export interface SourceFilterTabsProps {
  activeFilter: SourceFilter;
  sourceCounts: SourceCounts;
  hasPlatformAccess: boolean;
  selectedCount: number;
  onFilterChange: (filter: SourceFilter) => void;
  onBulkEdit: () => void;
  onBulkDelete: () => void;
}

export interface ProductsTableProps {
  products: Product[];
  allFilteredProducts: Product[];
  selectedProductIds: number[];
  expandedProductId: number | null;
  sortField: SortField | null;
  sortDirection: SortDirection;
  searchQuery: string;
  platforms: PlatformConnection[];
  onSearchChange: (query: string) => void;
  onSort: (field: SortField) => void;
  onToggleSelection: (productId: number) => void;
  onToggleAll: () => void;
  onSelectAllFiltered: () => void;
  onExpand: (productId: number | null) => void;
  onEdit: (product: Product) => void;
  onDelete: (productId: number) => void;
  onSync: (productId: number) => void;
  onAddMapping: (product: Product) => void;
  onOpenFilter: () => void;
  onExport: (type: 'excel' | 'csv' | 'template') => void;
}

export interface ProductRowProps {
  product: Product;
  isSelected: boolean;
  isExpanded: boolean;
  platforms: PlatformConnection[];
  onToggleSelection: () => void;
  onToggleExpand: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSync: () => void;
  onAddMapping: () => void;
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (items: number) => void;
}

export interface EmptyStateProps {
  hasPlatformAccess: boolean;
  onBulkEntry: () => void;
  onExcelImport: () => void;
  onPlatformImport: () => void;
}

// Modal Props
export interface BulkEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rows: BulkEntryRow[]) => Promise<void>;
}

export interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (file: File) => Promise<void>;
}

export interface PlatformImportModalProps {
  isOpen: boolean;
  platforms: PlatformConnection[];
  onClose: () => void;
  onTrendyolImport: () => void;
  onHepsiburadaImport: () => void;
}

export interface TrendyolImportModalProps {
  isOpen: boolean;
  products: Array<{
    barcode: string;
    title: string;
    stockCode: string;
    quantity: number;
    salePrice: number;
  }>;
  selectedBarcodes: string[];
  loading: boolean;
  onClose: () => void;
  onToggleSelection: (barcode: string) => void;
  onToggleAll: () => void;
  onImport: () => void;
}

export interface HepsiburadaImportModalProps {
  isOpen: boolean;
  products: Array<{
    merchantSku: string;
    productName: string;
    availableStock: number;
    price: number;
  }>;
  selectedSkus: string[];
  loading: boolean;
  onClose: () => void;
  onToggleSelection: (sku: string) => void;
  onToggleAll: () => void;
  onImport: () => void;
}

export interface CreateProductModalProps {
  isOpen: boolean;
  formData: CreateProductFormData;
  onClose: () => void;
  onChange: (data: Partial<CreateProductFormData>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export interface EditProductModalProps {
  isOpen: boolean;
  product: Product | null;
  formData: EditProductFormData;
  onClose: () => void;
  onChange: (data: Partial<EditProductFormData>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export interface AddMappingModalProps {
  isOpen: boolean;
  product: Product | null;
  platforms: PlatformConnection[];
  formData: MappingFormData;
  onClose: () => void;
  onChange: (data: Partial<MappingFormData>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export interface BulkEditModalProps {
  isOpen: boolean;
  products: Product[];
  selectedIds: number[];
  stocks: Record<number, { masterStock: number; safetyStock: number }>;
  onClose: () => void;
  onStockChange: (productId: number, field: 'masterStock' | 'safetyStock', value: number) => void;
  onSubmit: () => void;
}

export interface FilterModalProps {
  isOpen: boolean;
  platforms: PlatformConnection[];
  selectedPlatform: string | null;
  stockStatus: StockStatusFilter;
  onClose: () => void;
  onPlatformChange: (platformId: string | null) => void;
  onStockStatusChange: (status: StockStatusFilter) => void;
  onApply: () => void;
  onReset: () => void;
}

// Context type for products page
export interface ProductsContextType {
  products: Product[];
  platforms: PlatformConnection[];
  subscription: Subscription | null;
  loading: boolean;
  hasPlatformAccess: boolean;
  refreshData: () => Promise<void>;
}
