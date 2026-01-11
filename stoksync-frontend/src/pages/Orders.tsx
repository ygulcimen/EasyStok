import { useState, useEffect, useCallback } from "react";
import { ordersAPI, platformsAPI } from "../services/api";
import Layout from "../components/layout/Layout";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2, ShoppingCart, RefreshCw, Calendar, Store } from "lucide-react";
import type { Order, PlatformConnection } from "../types";

// Import our new components
import OrdersHeader from "../components/orders/OrdersHeader";
import OrdersStats from "../components/orders/OrdersStats";
import OrdersFilters from "../components/orders/OrdersFilters";
import FilterModal from "../components/orders/FilterModal";
import OrdersTable from "../components/orders/OrdersTable";
import { getPlatformName } from "../components/orders/orderUtils";

type SortField = "orderDate" | "totalAmount" | null;
type SortDirection = "asc" | "desc";

export default function Orders() {
  // State management
  const [orders, setOrders] = useState<Order[]>([]);
  const [platforms, setPlatforms] = useState<PlatformConnection[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  // Modal state
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Initial sync state
  const [syncing, setSyncing] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Stats from API (REAL totals, not just current page)
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);

  useEffect(() => {
    loadData();
  }, [currentPage, itemsPerPage]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ordersResponse, platformsData] = await Promise.all([
        ordersAPI.getAll(currentPage, itemsPerPage),
        platformsAPI.getAll(),
      ]);
      // Extract orders and pagination data from paginated response
      setOrders(ordersResponse.data);
      setTotalCount(ordersResponse.totalCount);
      setTotalPages(ordersResponse.totalPages);
      setTotalRevenue(ordersResponse.totalRevenue);
      setPendingOrdersCount(ordersResponse.pendingOrdersCount);
      setPlatforms(platformsData);
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Veriler yuklenirken hata olustu", {
        duration: 3000,
        style: { background: "#EF4444", color: "#fff" },
      });
    } finally {
      setLoading(false);
    }
  };

  // Initial sync - fetch last 30 days of orders without affecting stock
  const handleInitialSync = async () => {
    if (platforms.length === 0) {
      toast.error("Once bir platform baglamaniz gerekiyor", {
        duration: 3000,
        style: { background: "#EF4444", color: "#fff" },
      });
      return;
    }

    setSyncing(true);
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);

      const result = await ordersAPI.sync({
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString(),
        skipStockProcessing: true, // Don't affect stock - just fetch for display
      });

      toast.success(`${result.syncedCount} siparis senkronize edildi!`, {
        duration: 4000,
        style: { background: "#10B981", color: "#fff" },
      });

      // Reload orders
      await loadData();
    } catch (error) {
      console.error("Error syncing orders:", error);
      toast.error("Siparisler senkronize edilirken hata olustu", {
        duration: 3000,
        style: { background: "#EF4444", color: "#fff" },
      });
    } finally {
      setSyncing(false);
    }
  };

  // 3-state sorting: asc -> desc -> unsorted
  const handleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      if (sortDirection === "asc") {
        // asc -> desc
        setSortDirection("desc");
      } else {
        // desc -> unsorted (clear sort)
        setSortField(null);
        setSortDirection("asc");
      }
    } else {
      // New field - start with ascending
      setSortField(field);
      setSortDirection("asc");
    }
  }, [sortField, sortDirection]);

  const handleExportToExcel = () => {
    const exportData = filteredAndSortedOrders.map((order) => ({
      "Siparis No": order.orderNumber,
      Platform: getPlatformName(order.platformType),
      Musteri: order.customerName,
      "E-posta": order.customerEmail || "-",
      Telefon: order.customerPhone || "-",
      Tarih: new Date(order.orderDate).toLocaleString("tr-TR"),
      Tutar: order.totalAmount,
      "Platform Durumu": order.status,
      "Stok Durumu": order.internalStatus,
      "Urun Sayisi": order.items?.length || 0,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Siparisler");

    const maxWidth = 30;
    const cols = Object.keys(exportData[0] || {}).map((key) => ({
      wch: Math.min(Math.max(key.length, 10), maxWidth),
    }));
    worksheet["!cols"] = cols;

    XLSX.writeFile(
      workbook,
      `Siparisler_${new Date().toLocaleDateString("tr-TR").replace(/\./g, "-")}.xlsx`
    );

    toast.success("Excel dosyasi indirildi!", {
      duration: 3000,
      style: { background: "#10B981", color: "#fff" },
    });
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setPlatformFilter("all");
    setSortField(null);
    setSortDirection("asc");
  };

  // Filtering logic
  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    const matchesPlatform = platformFilter === "all" || order.platformType === platformFilter;

    return matchesSearch && matchesStatus && matchesPlatform;
  });

  // Sorting logic
  const filteredAndSortedOrders = [...filteredOrders].sort((a, b) => {
    if (!sortField) return 0;

    let aValue: number;
    let bValue: number;

    switch (sortField) {
      case "orderDate":
        aValue = new Date(a.orderDate).getTime();
        bValue = new Date(b.orderDate).getTime();
        break;
      case "totalAmount":
        aValue = a.totalAmount;
        bValue = b.totalAmount;
        break;
      default:
        return 0;
    }

    if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
    if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  // Calculate stats
  const hasActiveFilters =
    searchQuery !== "" || statusFilter !== "all" || platformFilter !== "all";

  // Calculate pagination info
  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalCount);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
            <p className="text-gray-500">Siparisler yukleniyor...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col min-h-[calc(100vh-180px)] space-y-6">
        {/* Page Header */}
        <OrdersHeader
          totalOrders={totalCount}
          totalRevenue={totalRevenue}
          onExport={handleExportToExcel}
          canExport={filteredAndSortedOrders.length > 0}
        />

        {orders.length === 0 && !hasActiveFilters ? (
          // Empty state when no orders at all
          <div className="flex-1 flex items-center justify-center min-h-[400px]">
            <div className="text-center max-w-md">
              <div className="w-20 h-20 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <ShoppingCart className="w-10 h-10 text-purple-500" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">Henuz siparis yok</h3>

              {platforms.length > 0 ? (
                <>
                  <p className="text-slate-500 mb-6">
                    Bagli platformlarinizdan son 1 ayin siparislerini cekmek icin asagidaki butona tiklayin.
                    Bu islem stok seviyelerinizi etkilemez.
                  </p>

                  {/* Connected platforms info */}
                  <div className="flex items-center justify-center gap-2 mb-6">
                    {platforms.map((p) => (
                      <span
                        key={p.id}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          p.platformType === 'Trendyol'
                            ? 'bg-orange-100 text-orange-700'
                            : p.platformType === 'Hepsiburada'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <Store className="w-3.5 h-3.5" />
                        {p.platformType}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={handleInitialSync}
                    disabled={syncing}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold rounded-xl shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {syncing ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Senkronize Ediliyor...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-5 h-5" />
                        Ilk Senkronizasyonu Baslat
                      </>
                    )}
                  </button>

                  <p className="text-xs text-slate-400 mt-4">
                    <Calendar className="w-3.5 h-3.5 inline mr-1" />
                    Bundan sonra siparisler her 15 dakikada bir otomatik olarak senkronize edilecektir.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-slate-500 mb-6">
                    Siparisleri gormek icin once bir e-ticaret platformu baglamaniz gerekiyor.
                  </p>
                  <a
                    href="/platforms"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold rounded-xl shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 hover:scale-[1.02] transition-all"
                  >
                    <Store className="w-5 h-5" />
                    Platform Bagla
                  </a>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <OrdersStats
              totalOrders={totalCount}
              pendingOrders={pendingOrdersCount}
              totalRevenue={totalRevenue}
            />

            {/* Filters */}
            <OrdersFilters
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              statusFilter={statusFilter}
              platformFilter={platformFilter}
              onOpenFilterModal={() => setShowFilterModal(true)}
              onClearFilters={handleClearFilters}
              hasActiveFilters={hasActiveFilters}
            />

            {/* Orders Table */}
            <OrdersTable
              orders={filteredAndSortedOrders}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
            />

            {/* Pagination Controls */}
            {totalCount > 0 && (
              <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-lg p-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  {/* Left: Items per page selector */}
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-500">Sayfa basina</span>
                    <select
                      value={itemsPerPage}
                      onChange={(e) => {
                        setItemsPerPage(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="px-3 py-2 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <span className="text-sm text-slate-500">
                      <span className="font-semibold text-slate-700">{startItem}-{endItem}</span> / {totalCount} siparis
                    </span>
                  </div>

                  {/* Right: Pagination buttons */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage(1)}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      title="Ilk sayfa"
                    >
                      <ChevronsLeft className="w-5 h-5 text-slate-600" />
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      title="Onceki sayfa"
                    >
                      <ChevronLeft className="w-5 h-5 text-slate-600" />
                    </button>

                    {/* Page numbers */}
                    <div className="flex items-center gap-1 px-2">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum: number;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                              currentPage === pageNum
                                ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/30'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages || totalPages === 0}
                      className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      title="Sonraki sayfa"
                    >
                      <ChevronRight className="w-5 h-5 text-slate-600" />
                    </button>
                    <button
                      onClick={() => setCurrentPage(totalPages)}
                      disabled={currentPage === totalPages || totalPages === 0}
                      className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      title="Son sayfa"
                    >
                      <ChevronsRight className="w-5 h-5 text-slate-600" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Filter Modal */}
      <FilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        statusFilter={statusFilter}
        platformFilter={platformFilter}
        onStatusFilterChange={setStatusFilter}
        onPlatformFilterChange={setPlatformFilter}
        onApply={() => setShowFilterModal(false)}
      />
    </Layout>
  );
}
