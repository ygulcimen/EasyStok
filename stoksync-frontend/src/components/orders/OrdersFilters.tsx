import { Search, Filter, X } from "lucide-react";

interface OrdersFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  statusFilter: string;
  platformFilter: string;
  onOpenFilterModal: () => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export default function OrdersFilters({
  searchQuery,
  onSearchChange,
  statusFilter,
  platformFilter,
  onOpenFilterModal,
  onClearFilters,
  hasActiveFilters,
}: OrdersFiltersProps) {
  const getFilterCount = () => {
    let count = 0;
    if (statusFilter) count++;
    if (platformFilter) count++;
    return count;
  };

  return (
    <div className="space-y-3">
      {/* Search and Filter Button Row */}
      <div className="flex items-center gap-3">
        {/* Search Input */}
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Sipariş numarası veya müşteri adı ile ara..."
            className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all shadow-sm"
          />
        </div>

        {/* Filter Button */}
        <button
          onClick={onOpenFilterModal}
          className="relative flex items-center gap-2 bg-white border-2 border-purple-500 text-purple-600 px-5 py-3 rounded-xl hover:bg-purple-50 hover:shadow-lg transition-all duration-200 font-semibold"
        >
          <Filter className="w-5 h-5" />
          <span>Filtrele</span>
          {getFilterCount() > 0 && (
            <span className="absolute -top-2 -right-2 bg-purple-600 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
              {getFilterCount()}
            </span>
          )}
        </button>
      </div>

      {/* Active Filters */}
      {hasActiveFilters && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-gray-600">
            Aktif Filtreler:
          </span>

          {statusFilter && (
            <div className="flex items-center gap-2 bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-sm font-medium">
              <span>Durum: {statusFilter}</span>
              <button
                onClick={() => onClearFilters()}
                className="hover:bg-blue-200 rounded-full p-0.5 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {platformFilter && (
            <div className="flex items-center gap-2 bg-green-100 text-green-700 px-3 py-1.5 rounded-lg text-sm font-medium">
              <span>Platform: {platformFilter}</span>
              <button
                onClick={() => onClearFilters()}
                className="hover:bg-green-200 rounded-full p-0.5 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={onClearFilters}
            className="text-sm text-red-600 hover:text-red-700 font-semibold hover:underline ml-2"
          >
            Tümünü Temizle
          </button>
        </div>
      )}
    </div>
  );
}
