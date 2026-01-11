import { useState, useEffect, useMemo, useRef } from 'react';
import { stockMovementsAPI, productsAPI } from '../services/api';
import Layout from '../components/layout/Layout';
import {
  Search,
  Calendar,
  Monitor,
  MessageCircle,
  RefreshCw,
  ShoppingBag,
  Package,
  Plus,
  Minus,
  ArrowRight,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Clock
} from 'lucide-react';

interface StockMovement {
  id: number;
  productId: number;
  productName: string;
  productSKU: string;
  previousStock: number;
  newStock: number;
  change: number;
  source: string;
  sourceDisplay: string;
  note: string | null;
  createdAt: string;
}

interface Summary {
  totalMovements: number;
  totalAdded: number;
  totalRemoved: number;
  webMovements: number;
  whatsAppMovements: number;
  syncMovements: number;
  orderMovements: number;
}

interface Product {
  id: number;
  name: string;
  masterSKU: string;
  masterStock: number;
  safetyStock: number;
}

export default function Movements() {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [sourceFilter, setSourceFilter] = useState<string>('');
  const [productSearch, setProductSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);

  // Products for search
  const [products, setProducts] = useState<Product[]>([]);
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [selectedProductInfo, setSelectedProductInfo] = useState<Product | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowProductDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    loadMovements();
  }, [page, sourceFilter, selectedProductId, startDate, endDate]);

  const loadProducts = async () => {
    try {
      const data = await productsAPI.getAll();
      setProducts(data.map((p: any) => ({
        id: p.id,
        name: p.name,
        masterSKU: p.masterSKU,
        masterStock: p.masterStock,
        safetyStock: p.safetyStock
      })));
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  const loadMovements = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        pageSize: 25,
      };

      if (sourceFilter) params.source = sourceFilter;
      if (selectedProductId) params.productId = selectedProductId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const data = await stockMovementsAPI.getAll(params);
      setMovements(data.movements);
      setSummary(data.summary);
      setTotalPages(data.totalPages);
      setTotalCount(data.totalCount);
    } catch (error) {
      console.error('Failed to load movements:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    if (!productSearch) return products.slice(0, 10);
    const search = productSearch.toLowerCase();
    return products
      .filter(p =>
        p.name.toLowerCase().includes(search) ||
        p.masterSKU.toLowerCase().includes(search)
      )
      .slice(0, 10);
  }, [products, productSearch]);

  const clearFilters = () => {
    setSourceFilter('');
    setProductSearch('');
    setSelectedProductId(null);
    setSelectedProductInfo(null);
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const hasActiveFilters = sourceFilter || selectedProductId || startDate || endDate;

  const getSourceConfig = (source: string) => {
    switch (source) {
      case 'web':
        return {
          icon: Monitor,
          bg: 'bg-blue-100',
          text: 'text-blue-700',
          border: 'border-blue-200',
          label: 'Web Panel'
        };
      case 'whatsapp':
        return {
          icon: MessageCircle,
          bg: 'bg-green-100',
          text: 'text-green-700',
          border: 'border-green-200',
          label: 'WhatsApp'
        };
      case 'sync':
        return {
          icon: RefreshCw,
          bg: 'bg-purple-100',
          text: 'text-purple-700',
          border: 'border-purple-200',
          label: 'Senkron'
        };
      case 'order':
        return {
          icon: ShoppingBag,
          bg: 'bg-orange-100',
          text: 'text-orange-700',
          border: 'border-orange-200',
          label: 'Siparis'
        };
      case 'trendyol_order':
        return {
          icon: ShoppingBag,
          bg: 'bg-orange-100',
          text: 'text-orange-700',
          border: 'border-orange-200',
          label: 'Trendyol Siparis'
        };
      case 'hepsiburada_order':
        return {
          icon: ShoppingBag,
          bg: 'bg-purple-100',
          text: 'text-purple-700',
          border: 'border-purple-200',
          label: 'Hepsiburada Siparis'
        };
      default:
        return {
          icon: Package,
          bg: 'bg-gray-100',
          text: 'text-gray-700',
          border: 'border-gray-200',
          label: 'Manuel'
        };
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Az once';
    if (diffMins < 60) return `${diffMins} dk once`;
    if (diffHours < 24) return `${diffHours} saat once`;
    if (diffDays < 7) return `${diffDays} gun once`;

    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDateShort = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Group movements by date
  const groupedMovements = useMemo(() => {
    const groups: { [key: string]: StockMovement[] } = {};
    movements.forEach(m => {
      const date = new Date(m.createdAt).toLocaleDateString('tr-TR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      if (!groups[date]) groups[date] = [];
      groups[date].push(m);
    });
    return groups;
  }, [movements]);

  if (loading && movements.length === 0) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                <Clock className="w-7 h-7 text-white" />
              </div>
              <h1 className="text-4xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                Hareketlerim
              </h1>
            </div>
            <p className="text-slate-600 font-medium ml-1">
              <span className="text-blue-600 font-bold">{summary?.totalMovements || 0}</span> hareket
              •{" "}
              <span className="text-green-600 font-bold">+{summary?.totalAdded || 0}</span> eklenen
              •{" "}
              <span className="text-red-600 font-bold">-{summary?.totalRemoved || 0}</span> cikan
            </p>
          </div>
          <button
            onClick={loadMovements}
            className="group flex items-center space-x-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl hover:shadow-xl hover:scale-105 transition-all duration-200 font-semibold shadow-lg shadow-blue-500/30"
          >
            <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
            <span>Yenile</span>
          </button>
        </div>

        {/* Stats Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="group relative bg-white rounded-2xl border border-gray-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-gray-500/10 to-transparent rounded-full blur-2xl"></div>
              <div className="flex items-center justify-between relative z-10">
                <div>
                  <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Toplam Hareket</p>
                  <p className="text-3xl font-extrabold text-gray-900 mt-2">{summary.totalMovements}</p>
                </div>
                <div className="bg-gradient-to-br from-gray-500 to-gray-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                  <Clock className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>

            <div className="group relative bg-white rounded-2xl border border-green-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-green-500/10 to-transparent rounded-full blur-2xl"></div>
              <div className="flex items-center justify-between relative z-10">
                <div>
                  <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Toplam Eklenen</p>
                  <p className="text-3xl font-extrabold text-green-600 mt-2">+{summary.totalAdded}</p>
                </div>
                <div className="bg-gradient-to-br from-green-500 to-green-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>

            <div className="group relative bg-white rounded-2xl border border-red-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-red-500/10 to-transparent rounded-full blur-2xl"></div>
              <div className="flex items-center justify-between relative z-10">
                <div>
                  <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Toplam Cikan</p>
                  <p className="text-3xl font-extrabold text-red-600 mt-2">-{summary.totalRemoved}</p>
                </div>
                <div className="bg-gradient-to-br from-red-500 to-red-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                  <TrendingDown className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>

            <div className="group relative bg-white rounded-2xl border border-orange-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-500/10 to-transparent rounded-full blur-2xl"></div>
              <div className="flex items-center justify-between relative z-10">
                <div>
                  <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Siparis Kaynakli</p>
                  <p className="text-3xl font-extrabold text-orange-600 mt-2">{summary.orderMovements}</p>
                </div>
                <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                  <ShoppingBag className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Selected Product Card - Shows when filtered */}
        {selectedProductId && selectedProductInfo && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border-2 border-blue-200 p-5 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white rounded-xl shadow-sm flex items-center justify-center">
                <Package className="w-7 h-7 text-blue-600" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-900 text-lg">{selectedProductInfo.masterSKU}</span>
                  <span className="text-gray-400">|</span>
                  <span className="text-gray-600">{selectedProductInfo.name}</span>
                </div>
                <div className="flex items-center gap-4 mt-1 text-sm">
                  <span className="text-gray-500">
                    Mevcut Stok: <span className="font-semibold text-gray-900">{selectedProductInfo.masterStock}</span>
                  </span>
                  <span className="text-gray-500">
                    Guvenlik: <span className="font-medium">{selectedProductInfo.safetyStock}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search & Filters */}
        <div className="bg-white rounded-2xl border-2 border-gray-200 p-5 shadow-lg">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Product Search */}
            <div className="flex-1 relative" ref={searchRef}>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Urun ara (SKU veya isim)..."
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setShowProductDropdown(true);
                    if (!e.target.value) {
                      setSelectedProductId(null);
                      setSelectedProductInfo(null);
                    }
                  }}
                  onFocus={() => setShowProductDropdown(true)}
                  className={`w-full pl-10 pr-10 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    selectedProductId
                      ? 'border-blue-300 bg-blue-50'
                      : 'border-gray-200'
                  }`}
                />
                {selectedProductId && (
                  <button
                    onClick={() => {
                      setProductSearch('');
                      setSelectedProductId(null);
                      setSelectedProductInfo(null);
                      setPage(1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 bg-gray-400 hover:bg-gray-600 text-white rounded-full flex items-center justify-center transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Product Dropdown */}
              {showProductDropdown && filteredProducts.length > 0 && !selectedProductId && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                  {filteredProducts.map(product => (
                    <button
                      key={product.id}
                      onClick={() => {
                        setSelectedProductId(product.id);
                        setSelectedProductInfo(product);
                        setProductSearch(`${product.masterSKU} - ${product.name}`);
                        setShowProductDropdown(false);
                        setPage(1);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-blue-50 flex items-center gap-3 border-b border-gray-100 last:border-0"
                    >
                      <Package className="w-5 h-5 text-gray-400" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">{product.masterSKU}</span>
                          <span className="text-gray-500">{product.name}</span>
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          Stok: {product.masterStock} | Guvenlik: {product.safetyStock}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Filters Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2.5 border rounded-lg transition-colors ${
                showFilters || (hasActiveFilters && !selectedProductId)
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span>Filtrele</span>
              {(sourceFilter || startDate || endDate) && (
                <span className="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full">!</span>
              )}
            </button>
          </div>

          {/* Expanded Filters */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Source Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Kaynak</label>
                  <select
                    value={sourceFilter}
                    onChange={(e) => {
                      setSourceFilter(e.target.value);
                      setPage(1);
                    }}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Tum Kaynaklar</option>
                    <option value="web">Web Panel</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="order">Siparis</option>
                    <option value="sync">Senkron</option>
                  </select>
                </div>

                {/* Start Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Baslangic Tarihi</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setPage(1);
                      }}
                      className="w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* End Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Bitis Tarihi</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        setPage(1);
                      }}
                      className="w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Clear Filters */}
                <div className="flex items-end">
                  {hasActiveFilters && (
                    <button
                      onClick={clearFilters}
                      className="w-full px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <X className="w-4 h-4" />
                      <span>Temizle</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Timeline View */}
        <div className="bg-white rounded-2xl border-2 border-gray-200 shadow-lg overflow-hidden">
          {movements.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-1">Henuz hareket yok</h3>
              <p className="text-gray-500">
                {hasActiveFilters
                  ? 'Bu filtrelere uygun hareket bulunamadi'
                  : 'Stok degisiklikleri burada gorunecek'}
              </p>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                >
                  Filtreleri Temizle
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Results info */}
              <div className="px-6 py-3 bg-slate-50 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-600">
                    <span className="font-bold text-slate-900">{totalCount}</span> hareket
                    {selectedProductId && selectedProductInfo && (
                      <span className="ml-1">
                        (<span className="text-blue-600 font-semibold">{selectedProductInfo.masterSKU}</span> icin)
                      </span>
                    )}
                  </span>
                  {hasActiveFilters && (
                    <button
                      onClick={clearFilters}
                      className="text-xs text-slate-500 hover:text-red-600 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <X className="w-3 h-3" />
                      Filtreleri temizle
                    </button>
                  )}
                </div>
                <span className="text-xs text-slate-400">
                  Sayfa {page} / {totalPages}
                </span>
              </div>

              {/* Timeline */}
              <div className="divide-y divide-gray-100">
                {Object.entries(groupedMovements).map(([date, dateMovements]) => (
                  <div key={date}>
                    {/* Date Header */}
                    <div className="px-6 py-2 bg-gray-50 sticky top-0">
                      <span className="text-sm font-medium text-gray-700">{date}</span>
                    </div>

                    {/* Movements for this date */}
                    {dateMovements.map((movement, idx) => {
                      const sourceConfig = getSourceConfig(movement.source);
                      const SourceIcon = sourceConfig.icon;
                      const isPositive = movement.change > 0;

                      return (
                        <div
                          key={movement.id}
                          className="px-6 py-4 hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex items-start gap-4">
                            {/* Source Icon */}
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${sourceConfig.bg}`}>
                              <SourceIcon className={`w-5 h-5 ${sourceConfig.text}`} />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  {/* Product info */}
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-semibold text-gray-900">{movement.productSKU}</span>
                                    <span className="text-gray-400">-</span>
                                    <span className="text-gray-600 truncate">{movement.productName}</span>
                                  </div>

                                  {/* Source & Note */}
                                  <div className="flex items-center gap-2 text-sm">
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${sourceConfig.bg} ${sourceConfig.text}`}>
                                      {sourceConfig.label}
                                    </span>
                                    {movement.note && (
                                      <span className="text-gray-500">{movement.note}</span>
                                    )}
                                  </div>
                                </div>

                                {/* Change & Time */}
                                <div className="text-right flex-shrink-0">
                                  <div className={`flex items-center gap-1 text-lg font-bold ${
                                    isPositive ? 'text-green-600' : 'text-red-600'
                                  }`}>
                                    {isPositive ? (
                                      <Plus className="w-4 h-4" />
                                    ) : (
                                      <Minus className="w-4 h-4" />
                                    )}
                                    {Math.abs(movement.change)}
                                  </div>
                                  <div className="text-xs text-gray-400 mt-1">
                                    {formatDate(movement.createdAt)}
                                  </div>
                                </div>
                              </div>

                              {/* Stock flow visualization */}
                              <div className="mt-2 flex items-center gap-2 text-sm">
                                <span className="text-gray-500">{movement.previousStock}</span>
                                <ArrowRight className="w-4 h-4 text-gray-400" />
                                <span className="font-semibold text-gray-900">{movement.newStock}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 bg-slate-50 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-sm text-slate-600">
                    Sayfa <span className="font-semibold text-slate-900">{page}</span> / {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage(Math.max(1, page - 1))}
                      disabled={page === 1}
                      className="flex items-center gap-1 px-4 py-2 border-2 border-slate-300 rounded-xl text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white hover:border-slate-400 transition-all"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Onceki
                    </button>
                    <button
                      onClick={() => setPage(Math.min(totalPages, page + 1))}
                      disabled={page === totalPages}
                      className="flex items-center gap-1 px-4 py-2 border-2 border-slate-300 rounded-xl text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white hover:border-slate-400 transition-all"
                    >
                      Sonraki
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
