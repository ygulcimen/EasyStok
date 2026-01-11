import { Search, SlidersHorizontal, X } from "lucide-react";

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
    if (statusFilter && statusFilter !== "all") count++;
    if (platformFilter && platformFilter !== "all") count++;
    return count;
  };

  const filterCount = getFilterCount();

  return (
    <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-lg p-4">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search Input */}
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Sipariş numarası veya müşteri adı ile ara..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-slate-200 rounded-full transition-colors"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          )}
        </div>

        {/* Filter Button */}
        <button
          onClick={onOpenFilterModal}
          className={`relative flex items-center gap-2 px-5 py-3 rounded-xl font-semibold transition-all duration-200 ${
            filterCount > 0
              ? 'bg-purple-500 text-white hover:bg-purple-600 shadow-lg shadow-purple-500/30'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-2 border-slate-200'
          }`}
        >
          <SlidersHorizontal className="w-5 h-5" />
          <span>Filtrele</span>
          {filterCount > 0 && (
            <span className="ml-1 bg-white/20 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {filterCount}
            </span>
          )}
        </button>
      </div>

      {/* Active Filters */}
      {hasActiveFilters && (
        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-slate-500">
            Aktif Filtreler:
          </span>

          {statusFilter && statusFilter !== "all" && (
            <div className="flex items-center gap-1.5 bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-sm font-medium">
              <span>Durum: {statusFilter}</span>
              <button
                onClick={onClearFilters}
                className="hover:bg-blue-200 rounded-full p-0.5 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {platformFilter && platformFilter !== "all" && (
            <div className="flex items-center gap-1.5 bg-purple-100 text-purple-700 px-3 py-1.5 rounded-lg text-sm font-medium">
              <span>Platform: {platformFilter}</span>
              <button
                onClick={onClearFilters}
                className="hover:bg-purple-200 rounded-full p-0.5 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={onClearFilters}
            className="text-sm text-red-500 hover:text-red-600 font-semibold hover:underline ml-2 flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            Temizle
          </button>
        </div>
      )}
    </div>
  );
}
