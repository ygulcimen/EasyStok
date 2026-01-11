import type { BulkEntryRow, CreateProductFormData, EditProductFormData, MappingFormData, ModalState } from './types';

// Default form values
export const DEFAULT_CREATE_FORM: CreateProductFormData = {
  masterSKU: '',
  name: '',
  barcode: '',
  category: '',
  salePrice: 0,
  masterStock: 0,
  safetyStock: 5,
};

export const DEFAULT_EDIT_FORM: EditProductFormData = {
  name: '',
  barcode: '',
  category: '',
  salePrice: 0,
  masterStock: 0,
  safetyStock: 0,
};

export const DEFAULT_MAPPING_FORM: MappingFormData = {
  platformConnectionId: 0,
  platformProductId: '',
  platformBarcode: '',
};

export const DEFAULT_MODAL_STATE: ModalState = {
  create: false,
  edit: false,
  mapping: false,
  bulkEntry: false,
  excelImport: false,
  platformImport: false,
  trendyolImport: false,
  hepsiburadaImport: false,
  bulkEdit: false,
  filter: false,
};

// Create initial bulk entry rows
export const createInitialBulkRows = (): BulkEntryRow[] => [
  { id: 1, barcode: '', name: '', sku: '', stock: 0, safetyStock: 0 },
  { id: 2, barcode: '', name: '', sku: '', stock: 0, safetyStock: 0 },
  { id: 3, barcode: '', name: '', sku: '', stock: 0, safetyStock: 0 },
  { id: 4, barcode: '', name: '', sku: '', stock: 0, safetyStock: 0 },
  { id: 5, barcode: '', name: '', sku: '', stock: 0, safetyStock: 0 },
];

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

// SweetAlert2 dark theme config
export const SWAL_DARK_THEME = {
  background: '#1e293b',
  color: '#fff',
};

// Toast styles
export const TOAST_SUCCESS_STYLE = {
  background: '#1e293b',
  color: '#fff',
  borderLeft: '4px solid #22c55e',
};

export const TOAST_ERROR_STYLE = {
  background: '#1e293b',
  color: '#fff',
  borderLeft: '4px solid #ef4444',
};

// Platform colors
export const PLATFORM_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  Trendyol: {
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
  },
  Hepsiburada: {
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
  },
};

// Turkish labels
export const LABELS = {
  // Stats
  totalProducts: 'Toplam Ürün',
  totalStock: 'Toplam Stok',
  lowStock: 'Düşük Stok',
  outOfStock: 'Tükenenler',

  // Table headers
  product: 'Ürün',
  skuBarcode: 'SKU/Barkod',
  platformStock: 'Platform Stok',
  masterStock: 'Ana Stok',
  safetyStock: 'Güv. Stok',
  sellable: 'Satılabilir',
  actions: 'İşlemler',

  // Filters
  all: 'Tümü',
  platform: 'Platform',
  manual: 'Manuel',
  imported: 'İçe Aktarılan',

  // Actions
  bulkEntry: 'Çoklu Giriş',
  excelImport: 'Excel\'den Aktar',
  platformImport: 'Platformdan Çek',
  pullProducts: 'Ürünleri Çek',
  bulkEdit: 'Toplu Düzenle',
  bulkDelete: 'Toplu Sil',

  // Status
  connected: 'Bağlı',
  notConnected: 'Bağlı Değil',

  // Buttons
  cancel: 'İptal',
  save: 'Kaydet',
  add: 'Ekle',
  delete: 'Sil',
  edit: 'Düzenle',
  sync: 'Senkronize Et',
  import: 'İçe Aktar',
  export: 'Dışa Aktar',
  addRow: 'Satır Ekle',
  addProducts: 'Ürünleri Ekle',
  selectAll: 'Tümünü Seç',

  // Messages
  uniqueBarcodeWarning: 'Önemli: Her ürünün barkodu benzersiz (unique) olmalıdır. Aynı barkod ile birden fazla ürün eklenemez.',
  noPlatformConnection: 'Platform Bağlantısı Yok',
  connectPlatform: 'Platform Bağla',
};
