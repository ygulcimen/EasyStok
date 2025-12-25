import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { productsAPI, platformsAPI, userAPI } from "../services/api";
import { trendyolApi, type TrendyolProduct } from "../services/trendyolApi";
import {
  Package, Plus, RefreshCw, Trash2, Search, ChevronDown, ChevronUp, Edit,
  CheckSquare, Square, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  AlertTriangle, X, Upload, FileDown, Filter, ArrowUpDown, ArrowUp, ArrowDown,
  Store, HandCoins, Link2, Layers, ShoppingBag, Barcode, Cloud, Clock
} from "lucide-react";
import * as XLSX from 'xlsx';
import Layout from "../components/layout/Layout";
import Card from "../components/ui/Card";
import type { Product, PlatformConnection, ProductSource, Subscription } from "../types";
import toast, { Toaster } from 'react-hot-toast';
import Swal from 'sweetalert2';

// Source filter tabs
type SourceFilter = 'all' | 'platform' | 'manual' | 'import';

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [platforms, setPlatforms] = useState<PlatformConnection[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  // Derived state for feature access
  const hasPlatformAccess = subscription?.hasPlatformAccess ?? false;
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMappingModal, setShowMappingModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [expandedProductId, setExpandedProductId] = useState<number | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showTrendyolImportModal, setShowTrendyolImportModal] = useState(false);
  const [trendyolProducts, setTrendyolProducts] = useState<TrendyolProduct[]>([]);
  const [selectedTrendyolProducts, setSelectedTrendyolProducts] = useState<string[]>([]);
  const [importingFromTrendyol, setImportingFromTrendyol] = useState(false);
  const [, setSyncingStock] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [showBulkEditModal, setShowBulkEditModal] = useState(false);
  const [bulkEditStocks, setBulkEditStocks] = useState<Record<number, number>>({});
  const [bulkEditMode, setBulkEditMode] = useState<'setValue' | 'addRemove'>('setValue');
  const [bulkAmount, setBulkAmount] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [showLowStockAlert, setShowLowStockAlert] = useState(true);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [sortField, setSortField] = useState<'name' | 'masterStock' | 'safetyStock' | 'sellable' | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedPlatformFilter, setSelectedPlatformFilter] = useState<string | null>(null);
  const [stockStatusFilter, setStockStatusFilter] = useState<'all' | 'low' | 'out' | 'normal'>('all');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');

  // Form data for creating new product
  const [formData, setFormData] = useState({
    masterSKU: "",
    name: "",
    barcode: "",
    category: "",
    salePrice: 0,
    masterStock: 0,
    safetyStock: 5,
  });
  const [editFormData, setEditFormData] = useState({
    name: "",
    barcode: "",
    category: "",
    salePrice: 0,
    masterStock: 0,
    safetyStock: 0,
  });
  const [mappingData, setMappingData] = useState({
    platformConnectionId: 0,
    platformProductId: "",
    platformBarcode: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [productsData, platformsData, subscriptionData] = await Promise.all([
        productsAPI.getAll(),
        platformsAPI.getAll(),
        userAPI.getSubscription(),
      ]);
      setProducts(productsData);
      setPlatforms(platformsData);
      setSubscription(subscriptionData);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Helper functions for stock analysis
  const getLowStockProducts = () => {
    return products.filter(p => {
      const sellable = Math.max(p.masterStock - p.safetyStock, 0);
      return sellable <= p.safetyStock && sellable > 0;
    });
  };

  const getOutOfStockProducts = () => {
    return products.filter(p => {
      const sellable = Math.max(p.masterStock - p.safetyStock, 0);
      return sellable === 0;
    });
  };

  // Get counts by source
  const getSourceCounts = () => {
    const counts = {
      all: products.length,
      platform: products.filter(p => (p.source || 'platform') === 'platform' && p.mappings.length > 0).length,
      manual: products.filter(p => (p.source || 'platform') === 'manual' || ((p.source || 'platform') === 'platform' && p.mappings.length === 0)).length,
      import: products.filter(p => (p.source || 'platform') === 'import').length,
    };
    return counts;
  };

  // Get the most recent sync time from connected platforms
  const getLastSyncTime = () => {
    const activePlatforms = platforms.filter(p => p.isActive && p.lastSyncAt);
    if (activePlatforms.length === 0) return null;

    const sortedPlatforms = activePlatforms.sort((a, b) =>
      new Date(b.lastSyncAt!).getTime() - new Date(a.lastSyncAt!).getTime()
    );

    return sortedPlatforms[0].lastSyncAt;
  };

  // Format relative time (e.g., "5 dakika önce")
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;
    if (diffHours < 24) return `${diffHours} saat önce`;
    return `${diffDays} gün önce`;
  };

  // Quick update handler with toast notifications
  const handleQuickUpdate = async (productId: number, stockChange: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const newStock = product.masterStock + stockChange;

    if (newStock < 0) {
      toast.error('Stok negatif olamaz!', {
        duration: 4000,
        style: {
          background: '#1e293b',
          color: '#fff',
          borderLeft: '4px solid #ef4444',
        },
      });
      return;
    }

    try {
      await productsAPI.update(productId, {
        name: product.name,
        masterStock: newStock,
        safetyStock: product.safetyStock,
      });

      // Update local state immediately
      setProducts(products.map(p =>
        p.id === productId ? { ...p, masterStock: newStock } : p
      ));

      toast.success('Stok güncellendi!', {
        duration: 3000,
        style: {
          background: '#1e293b',
          color: '#fff',
          borderLeft: '4px solid #22c55e',
        },
      });

      // Refresh data after 2 seconds
      setTimeout(() => loadData(), 2000);
    } catch (error) {
      console.error('Quick update error:', error);
      toast.error('Güncelleme başarısız', {
        duration: 4000,
        style: {
          background: '#1e293b',
          color: '#fff',
          borderLeft: '4px solid #ef4444',
        },
      });
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await productsAPI.create({
        ...formData,
        source: 'manual',
      });
      setShowCreateModal(false);
      setFormData({ masterSKU: "", name: "", barcode: "", category: "", salePrice: 0, masterStock: 0, safetyStock: 5 });
      toast.success('Ürün başarıyla oluşturuldu!', {
        duration: 3000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #22c55e' },
      });
      loadData();
    } catch (error) {
      console.error("Error creating product:", error);
      toast.error('Ürün oluşturulurken bir hata oluştu', {
        duration: 4000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
      });
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      const response = await productsAPI.update(selectedProduct.id, editFormData);
      setShowEditModal(false);
      setSelectedProduct(null);
      setEditFormData({ name: "", barcode: "", category: "", salePrice: 0, masterStock: 0, safetyStock: 0 });

      if (response.syncedToPlatforms) {
        toast.success('Ürün güncellendi ve platformlara senkronize edildi!', {
          duration: 3000,
          style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #22c55e' },
        });
      } else {
        toast.success('Ürün güncellendi!', {
          duration: 3000,
          style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #22c55e' },
        });
      }

      loadData();
    } catch (error) {
      console.error("Error updating product:", error);
      toast.error('Ürün güncellenirken bir hata oluştu', {
        duration: 4000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
      });
    }
  };

  const handleDelete = async (id: number) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Emin misiniz?',
      text: 'Bu ürünü silmek istediğinize emin misiniz?',
      background: '#1e293b',
      color: '#fff',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Evet, Sil',
      cancelButtonText: 'İptal',
    });

    if (result.isConfirmed) {
      try {
        await productsAPI.delete(id);
        toast.success('Ürün silindi', {
          duration: 3000,
          style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #22c55e' },
        });
        loadData();
      } catch (error) {
        console.error("Error deleting product:", error);
        toast.error('Ürün silinirken bir hata oluştu', {
          duration: 4000,
          style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
        });
      }
    }
  };

  const handleSync = async (id: number) => {
    try {
      await productsAPI.sync(id);
      toast.success('Stok senkronizasyonu başlatıldı!', {
        duration: 3000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #22c55e' },
      });
      loadData();
    } catch (error) {
      console.error("Error syncing product:", error);
      toast.error('Senkronizasyon başlatılırken bir hata oluştu', {
        duration: 4000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
      });
    }
  };

  const handleAddMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      await productsAPI.addMapping(selectedProduct.id, mappingData);
      setShowMappingModal(false);
      setMappingData({
        platformConnectionId: 0,
        platformProductId: "",
        platformBarcode: "",
      });
      setSelectedProduct(null);
      loadData();
    } catch (error) {
      console.error("Error adding mapping:", error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Platform bağlantısı eklenirken bir hata oluştu',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    }
  };

  // Check if platform has been imported before
  const hasPlatformProducts = (platformType: string) => {
    return products.some(p => p.mappings.some(m => m.platformType === platformType));
  };

  const handleFetchTrendyolProducts = async () => {
    const trendyolConnection = platforms.find(p => p.platformType === "Trendyol" && p.isActive);

    if (!trendyolConnection) {
      toast.error("Aktif Trendyol bağlantısı bulunamadı", {
        duration: 4000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
      });
      return;
    }

    try {
      setImportingFromTrendyol(true);
      setShowImportModal(false);
      const response = await trendyolApi.fetchProducts(trendyolConnection.id);
      setTrendyolProducts(response.products);
      setShowTrendyolImportModal(true);
    } catch (error) {
      console.error("Error fetching Trendyol products:", error);
      toast.error("Trendyol ürünleri getirilirken hata oluştu", {
        duration: 4000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
      });
    } finally {
      setImportingFromTrendyol(false);
    }
  };

  // Refresh platform products - just sync stock updates without showing import modal
  const handleRefreshPlatform = async (platformType: string) => {
    const connection = platforms.find(p => p.platformType === platformType && p.isActive);

    if (!connection) {
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: `Aktif ${platformType} bağlantısı bulunamadı`,
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
      return;
    }

    try {
      // Show loading toast
      const loadingToast = toast.loading(`${platformType} ürünleri yenileniyor...`, {
        style: { background: '#1e293b', color: '#fff' },
      });

      // Import all products from platform (this will update existing ones)
      if (platformType === "Trendyol") {
        await trendyolApi.importProducts(connection.id);
      }
      // Add other platforms here when implemented

      await loadData();

      toast.dismiss(loadingToast);

      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: `${platformType} ürünleri başarıyla yenilendi!`,
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
        timer: 2500,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error("Error refreshing platform:", error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Yenileme sırasında hata oluştu',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    }
  };

  const handleImportTrendyolProducts = async () => {
    const trendyolConnection = platforms.find(p => p.platformType === "Trendyol" && p.isActive);

    if (!trendyolConnection) {
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Aktif Trendyol bağlantısı bulunamadı',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
      return;
    }

    try {
      setImportingFromTrendyol(true);
      const response = await trendyolApi.importProducts(
        trendyolConnection.id,
        selectedTrendyolProducts.length > 0 ? selectedTrendyolProducts : undefined
      );

      toast.success(response.message, {
        duration: 3000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #22c55e' },
      });
      setShowTrendyolImportModal(false);
      setSelectedTrendyolProducts([]);
      setTrendyolProducts([]);
      loadData();
    } catch (error) {
      console.error("Error importing Trendyol products:", error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Ürünler içe aktarılırken hata oluştu',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    } finally {
      setImportingFromTrendyol(false);
    }
  };

  // Reserved for future Trendyol stock sync feature
  const handleSyncStockToTrendyol = async () => {
    const trendyolConnection = platforms.find(p => p.platformType === "Trendyol" && p.isActive);

    if (!trendyolConnection) {
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Aktif Trendyol bağlantısı bulunamadı',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
      return;
    }

    const result = await Swal.fire({
      icon: 'question',
      title: 'Emin misiniz?',
      text: 'Tüm ürünlerin stokları Trendyol\'a gönderilecek. Devam etmek istiyor musunuz?',
      background: '#1e293b',
      color: '#fff',
      showCancelButton: true,
      confirmButtonColor: '#22c55e',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Evet, gönder',
      cancelButtonText: 'İptal',
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      setSyncingStock(true);
      const response = await trendyolApi.syncStock(trendyolConnection.id);
      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: response.message,
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
      loadData();
    } catch (error) {
      console.error("Error syncing stock:", error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Stok senkronizasyonu sırasında hata oluştu',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    } finally {
      setSyncingStock(false);
    }
  };
  // Suppress unused variable warning (for future use)
  void handleSyncStockToTrendyol;

  const toggleTrendyolProductSelection = (barcode: string) => {
    setSelectedTrendyolProducts(prev =>
      prev.includes(barcode)
        ? prev.filter(b => b !== barcode)
        : [...prev, barcode]
    );
  };

  const toggleProductSelection = (productId: number) => {
    setSelectedProductIds(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const toggleAllProducts = () => {
    if (selectedProductIds.length === filteredProducts.length) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(filteredProducts.map(p => p.id));
    }
  };

  const openBulkEditModal = () => {
    const initialStocks: Record<number, number> = {};
    selectedProductIds.forEach(id => {
      const product = products.find(p => p.id === id);
      if (product) {
        initialStocks[id] = product.masterStock;
      }
    });
    setBulkEditStocks(initialStocks);
    setBulkEditMode('setValue');
    setBulkAmount(0);
    setShowBulkEditModal(true);
  };

  const handleBulkEdit = async () => {
    if (selectedProductIds.length === 0) {
      toast.error('Lütfen en az bir ürün seçin', {
        duration: 4000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
      });
      return;
    }

    // Check for negative stock in addRemove mode
    if (bulkEditMode === 'addRemove') {
      const hasNegative = selectedProductIds.some(productId => {
        const product = products.find(p => p.id === productId);
        return product && (product.masterStock + bulkAmount) < 0;
      });

      if (hasNegative) {
        toast.error('Bazı ürünlerin stoku negatif olacak! İşlem iptal edildi.', {
          duration: 4000,
          style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
        });
        return;
      }
    }

    try {
      let successCount = 0;
      let failCount = 0;

      for (const productId of selectedProductIds) {
        const product = products.find(p => p.id === productId);
        if (!product) continue;

        let newStock: number;
        if (bulkEditMode === 'addRemove') {
          newStock = product.masterStock + bulkAmount;
        } else {
          newStock = bulkEditStocks[productId] ?? product.masterStock;
        }

        if (newStock < 0) {
          failCount++;
          continue;
        }

        try {
          await productsAPI.update(productId, {
            name: product.name,
            masterStock: newStock,
            safetyStock: product.safetyStock,
          });
          successCount++;
        } catch (error) {
          console.error(`Error updating product ${productId}:`, error);
          failCount++;
        }
      }

      setShowBulkEditModal(false);
      setSelectedProductIds([]);
      setBulkEditStocks({});
      setBulkAmount(0);

      if (failCount === 0) {
        toast.success(`${successCount} ürün güncellendi!`, {
          duration: 3000,
          style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #22c55e' },
        });
      } else {
        toast.error(`${successCount} ürün güncellendi, ${failCount} ürün başarısız oldu`, {
          duration: 4000,
          style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
        });
      }
      loadData();
    } catch (error) {
      console.error("Error in bulk edit:", error);
      toast.error('Toplu düzenleme sırasında hata oluştu', {
        duration: 4000,
        style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #ef4444' },
      });
    }
  };

  // Sorting handler
  const handleSort = (field: 'name' | 'masterStock' | 'safetyStock' | 'sellable') => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Excel export handler
  const handleExportToExcel = () => {
    const exportData = filteredProducts.map(product => {
      const sellable = Math.max(product.masterStock - product.safetyStock, 0);
      return {
        'SKU': product.masterSKU,
        'Ürün Adı': product.name,
        'Barkod': product.barcode || '-',
        'Kategori': product.category || '-',
        'Kaynak': getSourceLabel(product.source || 'platform'),
        'Ana Stok': product.masterStock,
        'Güvenlik Stoğu': product.safetyStock,
        'Satılabilir': sellable,
        'Platformlar': product.mappings.map(m => m.platformType).join(', ') || '-',
        'Oluşturma Tarihi': new Date(product.createdAt).toLocaleDateString('tr-TR'),
        'Güncelleme Tarihi': new Date(product.updatedAt).toLocaleDateString('tr-TR'),
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Ürünler');

    // Set column widths
    const maxWidth = 30;
    const cols = Object.keys(exportData[0] || {}).map(key => ({
      wch: Math.min(Math.max(key.length, 10), maxWidth)
    }));
    worksheet['!cols'] = cols;

    XLSX.writeFile(workbook, `Urunler_${new Date().toLocaleDateString('tr-TR').replace(/\./g, '-')}.xlsx`);

    toast.success('Excel dosyası indirildi!', {
      duration: 3000,
      style: { background: '#1e293b', color: '#fff', borderLeft: '4px solid #22c55e' },
    });
  };

  // Get source label for display
  const getSourceLabel = (source: ProductSource | string): string => {
    switch (source) {
      case 'platform': return 'Platform';
      case 'manual': return 'Manuel';
      case 'import': return 'İçe Aktarılan';
      default: return 'Platform';
    }
  };

  // Get source badge style
  const getSourceBadge = (product: Product) => {
    const source = product.source || 'platform';
    const hasPlatformMapping = product.mappings.length > 0;

    if (hasPlatformMapping) {
      return {
        label: 'Platform',
        bg: 'bg-orange-100',
        text: 'text-orange-700',
        icon: Store,
      };
    }

    switch (source) {
      case 'manual':
        return {
          label: 'Manuel',
          bg: 'bg-green-100',
          text: 'text-green-700',
          icon: HandCoins,
        };
      case 'import':
        return {
          label: 'İçe Aktarılan',
          bg: 'bg-blue-100',
          text: 'text-blue-700',
          icon: Upload,
        };
      default:
        return {
          label: 'Manuel',
          bg: 'bg-green-100',
          text: 'text-green-700',
          icon: HandCoins,
        };
    }
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSelectedPlatformFilter(null);
    setStockStatusFilter('all');
    setShowLowStockOnly(false);
    setSearchQuery('');
    setSortField(null);
    setSortDirection('asc');
    setSourceFilter('all');
  };

  // Check if any filters are active
  const hasActiveFilters = selectedPlatformFilter !== null || stockStatusFilter !== 'all' || showLowStockOnly || searchQuery !== '' || sourceFilter !== 'all';

  // Filter products based on search and filters
  let filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.masterSKU.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.barcode && product.barcode.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Apply source filter
  if (sourceFilter !== 'all') {
    filteredProducts = filteredProducts.filter(product => {
      const source = product.source || 'platform';
      const hasPlatformMapping = product.mappings.length > 0;

      if (sourceFilter === 'platform') {
        return hasPlatformMapping;
      } else if (sourceFilter === 'manual') {
        return !hasPlatformMapping && (source === 'manual' || source === 'platform');
      } else if (sourceFilter === 'import') {
        return source === 'import';
      }
      return true;
    });
  }

  // Apply platform filter
  if (selectedPlatformFilter) {
    filteredProducts = filteredProducts.filter(product =>
      product.mappings.some(m => m.platformType === selectedPlatformFilter)
    );
  }

  // Apply stock status filter
  if (stockStatusFilter !== 'all') {
    filteredProducts = filteredProducts.filter(product => {
      const sellable = Math.max(product.masterStock - product.safetyStock, 0);
      if (stockStatusFilter === 'out') return sellable === 0;
      if (stockStatusFilter === 'low') return sellable > 0 && sellable <= product.safetyStock;
      if (stockStatusFilter === 'normal') return sellable > product.safetyStock;
      return true;
    });
  }

  // Apply low stock filter if enabled
  if (showLowStockOnly) {
    filteredProducts = filteredProducts.filter(product => {
      const sellable = Math.max(product.masterStock - product.safetyStock, 0);
      return sellable <= product.safetyStock;
    });
  }

  // Apply sorting
  if (sortField) {
    filteredProducts = [...filteredProducts].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      if (sortField === 'sellable') {
        aValue = Math.max(a.masterStock - a.safetyStock, 0);
        bValue = Math.max(b.masterStock - b.safetyStock, 0);
      } else if (sortField === 'name') {
        aValue = a.name.toLowerCase();
        bValue = b.name.toLowerCase();
      } else {
        aValue = a[sortField];
        bValue = b[sortField];
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      } else {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      }
    });
  }

  // Pagination logic
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

  // Reset to first page when search query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, showLowStockOnly, sourceFilter]);

  // Calculate stats
  const totalStock = products.reduce((sum, p) => sum + p.masterStock, 0);
  const lowStockCount = getLowStockProducts().length;
  const outOfStockCount = getOutOfStockProducts().length;
  const sourceCounts = getSourceCounts();

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Toaster position="top-right" />
      <div className="space-y-6">
        {/* Quick Actions Bar */}
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Ürün</span>
          </button>
          {platforms.filter(p => p.isActive).length > 0 && (
            <button
              onClick={() => setShowImportModal(true)}
              disabled={importingFromTrendyol}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all shadow-sm disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              <span>{importingFromTrendyol ? "Yükleniyor..." : "Platformdan Al"}</span>
            </button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Toplam Ürün</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{products.length}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <Package className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Toplam Stok</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{totalStock.toLocaleString('tr-TR')}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <Layers className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border-l-4 border-orange-500 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-orange-600 uppercase tracking-wider">Düşük Stok</p>
                <p className="text-2xl font-bold text-orange-600 mt-1">{lowStockCount}</p>
              </div>
              <div className="bg-orange-100 p-3 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border-l-4 border-red-500 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-red-600 uppercase tracking-wider">Tükenenler</p>
                <p className="text-2xl font-bold text-red-600 mt-1">{outOfStockCount}</p>
              </div>
              <div className="bg-red-100 p-3 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Status Cards Row - Warning & Sync Side by Side */}
        {(showLowStockAlert && (lowStockCount > 0 || outOfStockCount > 0)) || (hasPlatformAccess && (sourceFilter === 'all' || sourceFilter === 'platform')) ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Low Stock Alert Card */}
            {showLowStockAlert && (lowStockCount > 0 || outOfStockCount > 0) && (
              <div className="bg-gradient-to-br from-orange-50 via-orange-50 to-red-50 border border-orange-200 p-4 rounded-xl shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    <div className="flex items-center justify-center w-10 h-10 bg-orange-100 rounded-full">
                      <AlertTriangle className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-orange-900">
                        {lowStockCount + outOfStockCount} ürün dikkat gerektiriyor
                      </p>
                      <p className="text-sm text-orange-700 mt-1">
                        {outOfStockCount > 0 && <span className="font-medium text-red-600">{outOfStockCount} tükendi</span>}
                        {outOfStockCount > 0 && lowStockCount > 0 && ' • '}
                        {lowStockCount > 0 && <span>{lowStockCount} düşük stokta</span>}
                      </p>
                      <button
                        onClick={() => setShowLowStockOnly(!showLowStockOnly)}
                        className="text-sm text-orange-600 hover:text-orange-800 mt-2 font-medium flex items-center gap-1"
                      >
                        {showLowStockOnly ? '← Tüm Ürünleri Göster' : 'Sadece Uyarıları Göster →'}
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowLowStockAlert(false)}
                    className="text-orange-400 hover:text-orange-600 p-1 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Auto Sync Status Card - Only for Pro/İşletme users with platform access */}
            {hasPlatformAccess && (sourceFilter === 'all' || sourceFilter === 'platform') && (
              <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 border border-blue-200 p-4 rounded-xl shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-full">
                    <Cloud className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    {sourceCounts.platform > 0 ? (
                      <>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-blue-900">Otomatik Senkronizasyon</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                            Aktif
                          </span>
                        </div>
                        <p className="text-sm text-blue-700 mt-1">
                          {sourceCounts.platform} platform ürünü otomatik güncelleniyor
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-blue-600">
                          <span className="flex items-center gap-1">
                            <RefreshCw className="w-3 h-3" />
                            Her 15 dk
                          </span>
                          {getLastSyncTime() && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Son: {formatRelativeTime(getLastSyncTime()!)}
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-blue-900">Platform Senkronizasyonu</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                            Pro
                          </span>
                        </div>
                        <p className="text-sm text-blue-700 mt-1">
                          Platform bağlayarak stok senkronizasyonunu başlatın
                        </p>
                        <button
                          onClick={() => window.location.href = '/platforms'}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <Store className="w-3.5 h-3.5" />
                          Platform Bağla
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* Source Filter Tabs */}
        <div className="bg-white rounded-xl border border-slate-200 p-1.5 shadow-sm">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setSourceFilter('all')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                sourceFilter === 'all'
                  ? 'bg-green-500 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Tümü</span>
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                sourceFilter === 'all' ? 'bg-white/20' : 'bg-slate-200'
              }`}>
                {sourceCounts.all}
              </span>
            </button>

            {/* Platform tab - only for Pro/İşletme users */}
            {hasPlatformAccess && (
              <button
                onClick={() => setSourceFilter('platform')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  sourceFilter === 'platform'
                    ? 'bg-orange-500 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Store className="w-4 h-4" />
                <span>Platform</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  sourceFilter === 'platform' ? 'bg-white/20' : 'bg-slate-200'
                }`}>
                  {sourceCounts.platform}
                </span>
              </button>
            )}

            <button
              onClick={() => setSourceFilter('manual')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                sourceFilter === 'manual'
                  ? 'bg-green-500 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <HandCoins className="w-4 h-4" />
              <span>Manuel</span>
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                sourceFilter === 'manual' ? 'bg-white/20' : 'bg-slate-200'
              }`}>
                {sourceCounts.manual}
              </span>
            </button>

            {sourceCounts.import > 0 && (
              <button
                onClick={() => setSourceFilter('import')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  sourceFilter === 'import'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>İçe Aktarılan</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  sourceFilter === 'import' ? 'bg-white/20' : 'bg-slate-200'
                }`}>
                  {sourceCounts.import}
                </span>
              </button>
            )}

            <div className="flex-1" />

            {/* Bulk Edit Button */}
            {selectedProductIds.length > 0 && (
              <button
                onClick={openBulkEditModal}
                className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-purple-500 rounded-lg hover:bg-purple-600 transition-all"
              >
                <Edit className="w-4 h-4" />
                <span>Toplu Düzenle ({selectedProductIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Products Table */}
        {filteredProducts.length === 0 ? (
          <Card className="p-12 text-center">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {searchQuery || showLowStockOnly || sourceFilter !== 'all' ? "Ürün bulunamadı" : "Henüz ürün yok"}
            </h3>
            <p className="text-gray-600 mb-6">
              {searchQuery || showLowStockOnly || sourceFilter !== 'all'
                ? "Arama kriterlerinize uygun ürün bulunamadı"
                : "İlk ürününüzü ekleyerek başlayın"}
            </p>
            {!searchQuery && !showLowStockOnly && sourceFilter === 'all' && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                Ürün Ekle
              </button>
            )}
          </Card>
        ) : (
          <div className="relative bg-white rounded-2xl border border-slate-200/50 shadow-lg overflow-hidden">
            {/* Search Input with Filter and Export */}
            <div className="p-4 border-b border-slate-200 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Ürün adı, SKU veya barkod ile ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all text-sm"
                  />
                </div>

                {/* Filter Button */}
                <button
                  onClick={() => setShowFilterModal(true)}
                  className={`relative flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all ${
                    hasActiveFilters
                      ? 'bg-green-600 text-white shadow-md hover:bg-green-700'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Filter className="w-4 h-4" />
                  <span>Filtrele</span>
                  {hasActiveFilters && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                      {[selectedPlatformFilter, stockStatusFilter !== 'all', showLowStockOnly, searchQuery, sourceFilter !== 'all'].filter(Boolean).length}
                    </span>
                  )}
                </button>

                {/* Export to Excel Button */}
                <button
                  onClick={handleExportToExcel}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-green-700 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-all"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Excel</span>
                </button>
              </div>

              {/* Active Filters Display */}
              {hasActiveFilters && (
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <span className="text-xs text-slate-600 font-medium">Aktif Filtreler:</span>

                  {searchQuery && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                      Arama: "{searchQuery}"
                      <button onClick={() => setSearchQuery('')} className="hover:bg-green-200 rounded-full p-0.5">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  {sourceFilter !== 'all' && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
                      Kaynak: {sourceFilter === 'platform' ? 'Platform' : sourceFilter === 'manual' ? 'Manuel' : 'İçe Aktarılan'}
                      <button onClick={() => setSourceFilter('all')} className="hover:bg-emerald-200 rounded-full p-0.5">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  {selectedPlatformFilter && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-orange-100 text-orange-700 text-xs font-medium rounded-full">
                      Platform: {selectedPlatformFilter}
                      <button onClick={() => setSelectedPlatformFilter(null)} className="hover:bg-orange-200 rounded-full p-0.5">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  {stockStatusFilter !== 'all' && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">
                      Durum: {stockStatusFilter === 'low' ? 'Düşük Stok' : stockStatusFilter === 'out' ? 'Tükendi' : 'Normal'}
                      <button onClick={() => setStockStatusFilter('all')} className="hover:bg-purple-200 rounded-full p-0.5">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  {showLowStockOnly && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                      Sadece Uyarılar
                      <button onClick={() => setShowLowStockOnly(false)} className="hover:bg-red-200 rounded-full p-0.5">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  <button
                    onClick={handleClearFilters}
                    className="text-xs text-slate-600 hover:text-slate-900 underline font-medium ml-2"
                  >
                    Tümünü Temizle
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
                    <th className="text-center text-[10px] font-semibold text-slate-600 uppercase tracking-wide p-2 w-10">
                      <button
                        onClick={toggleAllProducts}
                        className="hover:bg-slate-200 p-0.5 rounded transition-colors"
                      >
                        {selectedProductIds.length === filteredProducts.length && filteredProducts.length > 0 ? (
                          <CheckSquare className="w-4 h-4 text-green-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                    </th>
                    <th className="text-left text-[10px] font-semibold text-slate-600 uppercase tracking-wide p-2 w-[250px]">
                      <button
                        onClick={() => handleSort('name')}
                        className="flex items-center gap-1 hover:text-slate-900 transition-colors"
                      >
                        <span>Ürün</span>
                        {sortField === 'name' ? (
                          sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-40" />
                        )}
                      </button>
                    </th>
                    <th className="text-left text-[10px] font-semibold text-slate-600 uppercase tracking-wide p-2 w-24">
                      SKU
                    </th>
                    <th className="text-center text-[10px] font-semibold text-slate-600 uppercase tracking-wide p-2 w-20">
                      Kaynak
                    </th>
                    <th className="text-center text-[10px] font-semibold text-slate-600 uppercase tracking-wide p-2 w-20">
                      <button
                        onClick={() => handleSort('masterStock')}
                        className="flex items-center gap-1 hover:text-slate-900 transition-colors mx-auto"
                      >
                        <span>Ana Stok</span>
                        {sortField === 'masterStock' ? (
                          sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-40" />
                        )}
                      </button>
                    </th>
                    <th className="text-center text-[10px] font-semibold text-slate-600 uppercase tracking-wide p-2 w-20">
                      <button
                        onClick={() => handleSort('safetyStock')}
                        className="flex items-center gap-1 hover:text-slate-900 transition-colors mx-auto"
                      >
                        <span>Güvenlik</span>
                        {sortField === 'safetyStock' ? (
                          sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-40" />
                        )}
                      </button>
                    </th>
                    <th className="text-center text-[10px] font-semibold text-slate-600 uppercase tracking-wide p-2 w-24">
                      <button
                        onClick={() => handleSort('sellable')}
                        className="flex items-center gap-1 hover:text-slate-900 transition-colors mx-auto"
                      >
                        <span>Satılabilir</span>
                        {sortField === 'sellable' ? (
                          sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-40" />
                        )}
                      </button>
                    </th>
                    <th className="text-center text-[10px] font-semibold text-slate-600 uppercase tracking-wide p-2 w-24">
                      Platform
                    </th>
                    <th className="text-center text-[10px] font-semibold text-slate-600 uppercase tracking-wide p-2 w-40">
                      İşlemler
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedProducts.map((product) => {
                    const sellableStock = Math.max(
                      product.masterStock - product.safetyStock,
                      0
                    );
                    const isLowStock = sellableStock <= product.safetyStock;
                    const isOutOfStock = sellableStock === 0;
                    const isExpanded = expandedProductId === product.id;
                    const sourceBadge = getSourceBadge(product);
                    const SourceIcon = sourceBadge.icon;

                    return (
                      <>
                        <tr
                          key={product.id}
                          className={`group hover:bg-gradient-to-r hover:from-green-50/30 hover:to-emerald-50/30 transition-all duration-200 ${
                            isOutOfStock ? 'bg-red-50/30' : isLowStock ? 'bg-orange-50/30' : ''
                          }`}
                        >
                          <td className="p-2 text-center">
                            <button
                              onClick={() => toggleProductSelection(product.id)}
                              className="hover:bg-slate-200 p-0.5 rounded transition-colors"
                            >
                              {selectedProductIds.includes(product.id) ? (
                                <CheckSquare className="w-4 h-4 text-green-600" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400" />
                              )}
                            </button>
                          </td>
                          <td className="p-2">
                            <div className="flex items-center space-x-2">
                              <div className={`p-1.5 rounded ${
                                isOutOfStock ? 'bg-red-100' : isLowStock ? 'bg-orange-100' : 'bg-green-100'
                              }`}>
                                <Package className={`w-4 h-4 ${
                                  isOutOfStock ? 'text-red-600' : isLowStock ? 'text-orange-600' : 'text-green-600'
                                }`} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 text-xs leading-tight max-w-[220px] truncate">
                                  {product.name}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  {product.barcode && (
                                    <span className="text-[10px] text-slate-400 font-mono">{product.barcode}</span>
                                  )}
                                  {product.mappings.length > 0 && (
                                    <button
                                      onClick={() => setExpandedProductId(isExpanded ? null : product.id)}
                                      className="text-[10px] text-green-600 hover:text-green-800 flex items-center gap-0.5"
                                    >
                                      {product.mappings.length} platform
                                      {isExpanded ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-2">
                            <span className="font-mono text-[11px] text-gray-600">
                              {product.masterSKU}
                            </span>
                          </td>
                          <td className="p-2 text-center">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${sourceBadge.bg} ${sourceBadge.text}`}>
                              <SourceIcon className="w-3 h-3" />
                              {sourceBadge.label}
                            </span>
                          </td>
                          <td className="p-2 text-center">
                            <span className="text-xs font-semibold text-gray-900">
                              {product.masterStock}
                            </span>
                          </td>
                          <td className="p-2 text-center">
                            <span className="text-xs text-gray-600">
                              {product.safetyStock}
                            </span>
                          </td>
                          <td className="p-2 text-center">
                            <span
                              className={`text-xs font-bold px-2 py-0.5 rounded ${
                                isOutOfStock
                                  ? "bg-red-100 text-red-700"
                                  : isLowStock
                                    ? "bg-orange-100 text-orange-700"
                                    : "bg-green-100 text-green-700"
                              }`}
                            >
                              {sellableStock}
                            </span>
                          </td>
                          <td className="p-2 text-center">
                            {product.mappings.length > 0 ? (
                              <div className="flex flex-col items-center gap-0.5">
                                {product.mappings.map((mapping) => (
                                  <span
                                    key={mapping.id}
                                    className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                                      mapping.platformType === "Trendyol"
                                        ? "bg-orange-100 text-orange-700"
                                        : "bg-purple-100 text-purple-700"
                                    }`}
                                  >
                                    {mapping.platformType}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400">-</span>
                            )}
                          </td>
                          <td className="p-2">
                            <div className="flex items-center justify-end space-x-1">
                              {/* Quick Action Buttons */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleQuickUpdate(product.id, -1);
                                }}
                                className="px-2 py-1 text-xs font-semibold text-red-600 bg-red-50 rounded hover:bg-red-100 transition-colors"
                                title="1 adet azalt"
                              >
                                -1
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleQuickUpdate(product.id, 10);
                                }}
                                className="px-2 py-1 text-xs font-semibold text-green-600 bg-green-50 rounded hover:bg-green-100 transition-colors"
                                title="10 adet ekle"
                              >
                                +10
                              </button>

                              {/* Divider */}
                              <div className="w-px h-5 bg-slate-200 mx-1" />

                              {/* Action Icons */}
                              <button
                                onClick={() => {
                                  setSelectedProduct(product);
                                  setEditFormData({
                                    name: product.name,
                                    barcode: product.barcode || "",
                                    category: product.category || "",
                                    salePrice: product.salePrice || 0,
                                    masterStock: product.masterStock,
                                    safetyStock: product.safetyStock,
                                  });
                                  setShowEditModal(true);
                                }}
                                className="p-1.5 text-slate-500 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                                title="Düzenle"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              {product.mappings.length > 0 && (
                                <button
                                  onClick={() => handleSync(product.id)}
                                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                  title="Senkronize Et"
                                >
                                  <RefreshCw className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setSelectedProduct(product);
                                  setShowMappingModal(true);
                                }}
                                className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded transition-colors"
                                title="Platform Bağla"
                              >
                                <Link2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(product.id)}
                                className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Sil"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {/* Expanded Platform Details */}
                        {isExpanded && product.mappings.length > 0 && (
                          <tr key={`${product.id}-expanded`} className="bg-slate-50/50">
                            <td colSpan={9} className="p-3">
                              <div className="pl-8 space-y-2">
                                <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-2">Platform Detayları</p>
                                {product.mappings.map((mapping) => (
                                  <div key={mapping.id} className="flex items-center justify-between bg-white rounded-lg p-2 border border-slate-200">
                                    <div className="flex items-center gap-3">
                                      <span className={`text-xs font-semibold px-2 py-1 rounded ${
                                        mapping.platformType === "Trendyol"
                                          ? "bg-orange-100 text-orange-700"
                                          : "bg-purple-100 text-purple-700"
                                      }`}>
                                        {mapping.platformType}
                                      </span>
                                      <div className="text-xs text-slate-600">
                                        <span className="font-medium">Platform ID:</span> {mapping.platformProductId}
                                      </div>
                                      {mapping.platformBarcode && (
                                        <div className="text-xs text-slate-600">
                                          <span className="font-medium">Barkod:</span> {mapping.platformBarcode}
                                        </div>
                                      )}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                      Platform Stok: <span className="font-semibold text-slate-700">{mapping.currentStockOnPlatform}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-600">
                    {startIndex + 1}-{Math.min(endIndex, filteredProducts.length)} / {filteredProducts.length} ürün
                  </span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="p-1.5 text-slate-600 hover:bg-slate-200 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setCurrentPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-1.5 text-slate-600 hover:bg-slate-200 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <span className="px-3 py-1 text-xs font-medium text-slate-700">
                    {currentPage} / {totalPages}
                  </span>

                  <button
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 text-slate-600 hover:bg-slate-200 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 text-slate-600 hover:bg-slate-200 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Product Modal */}
      {showCreateModal && createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <Plus className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Yeni Ürün Ekle</h2>
                    <p className="text-green-100 text-sm">Manuel ürün oluştur</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-white/80 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Ürün Adı <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <ShoppingBag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 text-sm"
                      placeholder="Ürün adını girin"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    SKU <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.masterSKU}
                    onChange={(e) => setFormData({ ...formData, masterSKU: e.target.value.toUpperCase() })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 text-sm font-mono"
                    placeholder="URUN-001"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Barkod
                  </label>
                  <div className="relative">
                    <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={formData.barcode}
                      onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 text-sm font-mono"
                      placeholder="8690123456789"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 text-sm"
                    placeholder="Kategori"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Satış Fiyatı (₺)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.salePrice || ''}
                    onChange={(e) => setFormData({ ...formData, salePrice: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 text-sm"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Mevcut Stok <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.masterStock}
                    onChange={(e) => setFormData({ ...formData, masterStock: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 text-sm"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Güvenlik Stoğu
                  </label>
                  <input
                    type="number"
                    value={formData.safetyStock}
                    onChange={(e) => setFormData({ ...formData, safetyStock: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 text-sm"
                    min="0"
                  />
                  <p className="text-xs text-slate-500 mt-1">Bu stok altına düşünce uyarı alırsınız</p>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-md"
                >
                  Ürün Ekle
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Product Modal */}
      {showEditModal && selectedProduct && createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <Edit className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Ürün Düzenle</h2>
                    <p className="text-blue-100 text-sm truncate max-w-[250px]">{selectedProduct.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedProduct(null);
                  }}
                  className="text-white/80 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Ürün Adı
                  </label>
                  <input
                    type="text"
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Barkod
                  </label>
                  <input
                    type="text"
                    value={editFormData.barcode}
                    onChange={(e) => setEditFormData({ ...editFormData, barcode: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={editFormData.category}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Ana Stok
                  </label>
                  <input
                    type="number"
                    value={editFormData.masterStock}
                    onChange={(e) => setEditFormData({ ...editFormData, masterStock: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-sm"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Güvenlik Stoğu
                  </label>
                  <input
                    type="number"
                    value={editFormData.safetyStock}
                    onChange={(e) => setEditFormData({ ...editFormData, safetyStock: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-sm"
                    min="0"
                  />
                </div>
              </div>

              {selectedProduct.mappings.length > 0 && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                  <p className="text-xs text-orange-700">
                    <strong>Not:</strong> Bu ürün {selectedProduct.mappings.map(m => m.platformType).join(', ')} platformlarına bağlı. Stok değişiklikleri otomatik senkronize edilecek.
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedProduct(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all shadow-md"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Mapping Modal */}
      {showMappingModal && selectedProduct && createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <Link2 className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Platform Bağla</h2>
                    <p className="text-purple-100 text-sm truncate max-w-[200px]">{selectedProduct.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowMappingModal(false);
                    setSelectedProduct(null);
                  }}
                  className="text-white/80 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleAddMapping} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Platform
                </label>
                <select
                  value={mappingData.platformConnectionId}
                  onChange={(e) => setMappingData({ ...mappingData, platformConnectionId: parseInt(e.target.value) })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 text-sm"
                  required
                >
                  <option value={0}>Platform Seçin</option>
                  {platforms.filter(p => p.isActive).map((platform) => (
                    <option key={platform.id} value={platform.id}>
                      {platform.platformType}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Platform Ürün ID
                </label>
                <input
                  type="text"
                  value={mappingData.platformProductId}
                  onChange={(e) => setMappingData({ ...mappingData, platformProductId: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Platform Barkod
                </label>
                <input
                  type="text"
                  value={mappingData.platformBarcode}
                  onChange={(e) => setMappingData({ ...mappingData, platformBarcode: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 text-sm"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowMappingModal(false);
                    setSelectedProduct(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 text-sm font-semibold text-white bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg hover:from-purple-600 hover:to-purple-700 transition-all shadow-md"
                >
                  Bağla
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Bulk Edit Modal */}
      {showBulkEditModal && createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <Edit className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Toplu Stok Düzenle</h2>
                    <p className="text-purple-100 text-sm">{selectedProductIds.length} ürün seçildi</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowBulkEditModal(false)}
                  className="text-white/80 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex gap-2">
                <button
                  onClick={() => setBulkEditMode('setValue')}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                    bulkEditMode === 'setValue'
                      ? 'bg-purple-100 text-purple-700 border-2 border-purple-500'
                      : 'bg-slate-100 text-slate-600 border-2 border-transparent'
                  }`}
                >
                  Değer Belirle
                </button>
                <button
                  onClick={() => setBulkEditMode('addRemove')}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                    bulkEditMode === 'addRemove'
                      ? 'bg-purple-100 text-purple-700 border-2 border-purple-500'
                      : 'bg-slate-100 text-slate-600 border-2 border-transparent'
                  }`}
                >
                  Ekle / Çıkar
                </button>
              </div>

              {bulkEditMode === 'addRemove' ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Stok Değişimi
                  </label>
                  <input
                    type="number"
                    value={bulkAmount}
                    onChange={(e) => setBulkAmount(parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 text-sm"
                    placeholder="Pozitif ekler, negatif çıkarır"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Örn: 10 ekler, -5 çıkarır
                  </p>
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-2">
                  {selectedProductIds.map(id => {
                    const product = products.find(p => p.id === id);
                    if (!product) return null;
                    return (
                      <div key={id} className="flex items-center justify-between bg-slate-50 rounded-lg p-2">
                        <span className="text-sm text-slate-700 truncate max-w-[200px]">{product.name}</span>
                        <input
                          type="number"
                          value={bulkEditStocks[id] ?? product.masterStock}
                          onChange={(e) => setBulkEditStocks({ ...bulkEditStocks, [id]: parseInt(e.target.value) || 0 })}
                          className="w-20 px-2 py-1 border border-slate-200 rounded text-sm text-center"
                          min="0"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  onClick={() => setShowBulkEditModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  İptal
                </button>
                <button
                  onClick={handleBulkEdit}
                  className="px-6 py-2 text-sm font-semibold text-white bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg hover:from-purple-600 hover:to-purple-700 transition-all shadow-md"
                >
                  Güncelle
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Import Modal */}
      {showImportModal && createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <Upload className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-lg font-bold text-white">Platformdan İçe Aktar</h2>
                </div>
                <button
                  onClick={() => setShowImportModal(false)}
                  className="text-white/80 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {platforms.filter(p => p.isActive).map((platform) => (
                <div key={platform.id} className="border border-slate-200 rounded-xl p-4 hover:border-orange-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        platform.platformType === "Trendyol" ? "bg-orange-100" : "bg-purple-100"
                      }`}>
                        <Store className={`w-5 h-5 ${
                          platform.platformType === "Trendyol" ? "text-orange-600" : "text-purple-600"
                        }`} />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{platform.platformType}</p>
                        <p className="text-xs text-slate-500">
                          {hasPlatformProducts(platform.platformType) ? 'Ürünler mevcut' : 'Henüz ürün yok'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {hasPlatformProducts(platform.platformType) && (
                        <button
                          onClick={() => {
                            setShowImportModal(false);
                            handleRefreshPlatform(platform.platformType);
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-orange-600 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors"
                        >
                          Yenile
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (platform.platformType === "Trendyol") {
                            handleFetchTrendyolProducts();
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-orange-500 rounded-lg hover:bg-orange-600 transition-colors"
                      >
                        İçe Aktar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Trendyol Import Modal */}
      {showTrendyolImportModal && createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <Store className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Trendyol Ürünleri</h2>
                    <p className="text-orange-100 text-sm">{trendyolProducts.length} ürün bulundu</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowTrendyolImportModal(false);
                    setTrendyolProducts([]);
                    setSelectedTrendyolProducts([]);
                  }}
                  className="text-white/80 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-2">
                {trendyolProducts.map((product) => (
                  <div
                    key={product.barcode}
                    className={`border rounded-lg p-3 cursor-pointer transition-all ${
                      selectedTrendyolProducts.includes(product.barcode)
                        ? 'border-orange-500 bg-orange-50'
                        : 'border-slate-200 hover:border-orange-300'
                    }`}
                    onClick={() => toggleTrendyolProductSelection(product.barcode)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {selectedTrendyolProducts.includes(product.barcode) ? (
                          <CheckSquare className="w-5 h-5 text-orange-600" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-400" />
                        )}
                        <div>
                          <p className="font-medium text-slate-900 text-sm">{product.title}</p>
                          <p className="text-xs text-slate-500">Barkod: {product.barcode}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900">Stok: {product.quantity}</p>
                        <p className="text-xs text-slate-500">₺{product.salePrice.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 px-6 py-4 bg-slate-50">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600">
                  {selectedTrendyolProducts.length > 0
                    ? `${selectedTrendyolProducts.length} ürün seçildi`
                    : 'Tümü içe aktarılacak'}
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowTrendyolImportModal(false);
                      setTrendyolProducts([]);
                      setSelectedTrendyolProducts([]);
                    }}
                    className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    İptal
                  </button>
                  <button
                    onClick={handleImportTrendyolProducts}
                    disabled={importingFromTrendyol}
                    className="px-6 py-2 text-sm font-semibold text-white bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all shadow-md disabled:opacity-50"
                  >
                    {importingFromTrendyol ? 'İçe Aktarılıyor...' : 'İçe Aktar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Filter Modal */}
      {showFilterModal && createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-gradient-to-r from-slate-700 to-slate-800 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <Filter className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-lg font-bold text-white">Filtreler</h2>
                </div>
                <button
                  onClick={() => setShowFilterModal(false)}
                  className="text-white/80 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Platform</label>
                <select
                  value={selectedPlatformFilter || ''}
                  onChange={(e) => setSelectedPlatformFilter(e.target.value || null)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 text-sm"
                >
                  <option value="">Tümü</option>
                  <option value="Trendyol">Trendyol</option>
                  <option value="Hepsiburada">Hepsiburada</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Stok Durumu</label>
                <select
                  value={stockStatusFilter}
                  onChange={(e) => setStockStatusFilter(e.target.value as any)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 text-sm"
                >
                  <option value="all">Tümü</option>
                  <option value="normal">Normal</option>
                  <option value="low">Düşük Stok</option>
                  <option value="out">Tükendi</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  onClick={handleClearFilters}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Temizle
                </button>
                <button
                  onClick={() => setShowFilterModal(false)}
                  className="px-6 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-md"
                >
                  Uygula
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </Layout>
  );
}
