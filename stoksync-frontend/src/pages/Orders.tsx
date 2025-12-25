import { useState, useEffect } from "react";
import { ordersAPI, platformsAPI } from "../services/api";
import Layout from "../components/layout/Layout";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import type { Order, PlatformConnection } from "../types";

// Import our new components
import OrdersHeader from "../components/orders/OrdersHeader";
import OrdersStats from "../components/orders/OrdersStats";
import OrdersFilters from "../components/orders/OrdersFilters";
import FilterModal from "../components/orders/FilterModal";
import OrdersTable from "../components/orders/OrdersTable";
import OrderDetailsModal from "../components/orders/OrderDetailsModal";
import OrderStatusModal from "../components/orders/OrderStatusModal";
import { getPlatformName } from "../components/orders/orderUtils";

type SortField = "orderNumber" | "orderDate" | "totalAmount" | "customerName" | null;

export default function Orders() {
  // State management
  const [orders, setOrders] = useState<Order[]>([]);
  const [platforms, setPlatforms] = useState<PlatformConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Filter & Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  // Modal state
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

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
      toast.error("❌ Veriler yüklenirken hata oluştu", {
        duration: 3000,
        style: { background: "#EF4444", color: "#fff" },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await ordersAPI.sync();
      toast.success("✅ Sipariş senkronizasyonu başlatıldı!", {
        duration: 3000,
        style: { background: "#10B981", color: "#fff" },
      });
      await loadData();
    } catch (error) {
      console.error("Error syncing orders:", error);
      toast.error("❌ Senkronizasyon başarısız oldu", {
        duration: 3000,
        style: { background: "#EF4444", color: "#fff" },
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleExportToExcel = () => {
    const exportData = filteredAndSortedOrders.map((order) => ({
      "Sipariş No": order.orderNumber,
      Platform: getPlatformName(order.platformType),
      Müşteri: order.customerName,
      "E-posta": order.customerEmail || "-",
      Telefon: order.customerPhone || "-",
      Tarih: new Date(order.orderDate).toLocaleString("tr-TR"),
      Tutar: order.totalAmount,
      Durum: order.status,
      "Ürün Sayısı": order.items?.length || 0,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Siparişler");

    const maxWidth = 30;
    const cols = Object.keys(exportData[0] || {}).map((key) => ({
      wch: Math.min(Math.max(key.length, 10), maxWidth),
    }));
    worksheet["!cols"] = cols;

    XLSX.writeFile(
      workbook,
      `Siparisler_${new Date().toLocaleDateString("tr-TR").replace(/\./g, "-")}.xlsx`
    );

    toast.success("✅ Excel dosyası indirildi!", {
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

  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setShowDetailsModal(true);
  };

  const handleUpdateStatus = (order: Order) => {
    setSelectedOrder(order);
    setShowStatusModal(true);
  };

  const handleStatusUpdate = async (status: "Picking" | "Invoiced", invoiceNumber?: string) => {
    if (!selectedOrder) return;

    // Get Trendyol platform connection
    const trendyolPlatform = platforms.find((p) => p.platformType === "Trendyol");
    if (!trendyolPlatform) {
      toast.error("❌ Trendyol bağlantısı bulunamadı", {
        duration: 3000,
        style: { background: "#EF4444", color: "#fff" },
      });
      return;
    }

    setUpdatingStatus(true);
    try {
      // Prepare request data
      const params: Record<string, string> = {};
      if (status === "Invoiced" && invoiceNumber) {
        params.invoiceNumber = invoiceNumber;
      }

      const requestData = {
        lines: selectedOrder.items?.map((item) => ({
          lineId: item.id || 0,
          quantity: item.quantity,
        })) || [],
        params,
        status,
      };

      // Call the API
      await ordersAPI.trendyol.updatePackageStatus(
        selectedOrder.id,
        trendyolPlatform.id,
        requestData
      );

      toast.success(`✅ Sipariş durumu "${status}" olarak güncellendi!`, {
        duration: 3000,
        style: { background: "#10B981", color: "#fff" },
      });

      // Reload orders
      await loadData();
      setShowStatusModal(false);
      setSelectedOrder(null);
    } catch (error) {
      console.error("Error updating order status:", error);
      toast.error("❌ Durum güncellenirken hata oluştu", {
        duration: 3000,
        style: { background: "#EF4444", color: "#fff" },
      });
    } finally {
      setUpdatingStatus(false);
    }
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

    let aValue: any;
    let bValue: any;

    switch (sortField) {
      case "orderNumber":
        aValue = a.orderNumber;
        bValue = b.orderNumber;
        break;
      case "orderDate":
        aValue = new Date(a.orderDate).getTime();
        bValue = new Date(b.orderDate).getTime();
        break;
      case "totalAmount":
        aValue = a.totalAmount;
        bValue = b.totalAmount;
        break;
      case "customerName":
        aValue = a.customerName.toLowerCase();
        bValue = b.customerName.toLowerCase();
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

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

          {/* Page Header */}
          <OrdersHeader
            totalOrders={totalCount}
            totalRevenue={totalRevenue}
            syncing={syncing}
            onSync={handleSync}
            onExport={handleExportToExcel}
            canExport={filteredAndSortedOrders.length > 0}
          />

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
          {filteredAndSortedOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border-2 border-gray-200 p-12 text-center shadow-lg">
              <p className="text-gray-500 text-lg">
                {hasActiveFilters
                  ? "Filtrelere uygun sipariş bulunamadı"
                  : "Henüz sipariş bulunmuyor"}
              </p>
            </div>
          ) : (
            <>
              <OrdersTable
                orders={filteredAndSortedOrders}
                sortField={sortField}
                sortDirection={sortDirection}
                onSort={handleSort}
                onViewDetails={handleViewDetails}
                onUpdateStatus={handleUpdateStatus}
              />

              {/* Pagination Controls */}
              <div className="bg-white rounded-2xl border-2 border-gray-200 p-4 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-600">Show</span>
                    <select
                      value={itemsPerPage}
                      onChange={(e) => {
                        setItemsPerPage(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <span className="text-sm text-slate-600">
                      entries (Total: {totalCount})
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage(1)}
                      disabled={currentPage === 1}
                      className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      title="First page"
                    >
                      <ChevronsLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      title="Previous page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <span className="px-3 text-sm text-slate-700">
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      title="Next page"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCurrentPage(totalPages)}
                      disabled={currentPage === totalPages}
                      className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      title="Last page"
                    >
                      <ChevronsRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      <FilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        statusFilter={statusFilter}
        platformFilter={platformFilter}
        onStatusFilterChange={setStatusFilter}
        onPlatformFilterChange={setPlatformFilter}
        onApply={() => setShowFilterModal(false)}
      />

      <OrderDetailsModal
        order={selectedOrder}
        isOpen={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedOrder(null);
        }}
      />

      <OrderStatusModal
        order={selectedOrder}
        isOpen={showStatusModal}
        onClose={() => {
          setShowStatusModal(false);
          setSelectedOrder(null);
        }}
        onUpdate={handleStatusUpdate}
        updating={updatingStatus}
      />
    </Layout>
  );
}
