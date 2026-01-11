import { X } from "lucide-react";

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  statusFilter: string;
  platformFilter: string;
  onStatusFilterChange: (status: string) => void;
  onPlatformFilterChange: (platform: string) => void;
  onApply: () => void;
}

export default function FilterModal({
  isOpen,
  onClose,
  statusFilter,
  platformFilter,
  onStatusFilterChange,
  onPlatformFilterChange,
  onApply,
}: FilterModalProps) {
  if (!isOpen) return null;

  const statusOptions = [
    { value: "all", label: "Tümü" },
    { value: "Created", label: "🆕 Oluşturuldu" },
    { value: "Approved", label: "✓ Onaylandı" },
    { value: "Picking", label: "📦 Hazırlanıyor" },
    { value: "Invoiced", label: "📄 Faturalandı" },
    { value: "Pending", label: "⏳ Bekliyor" },
    { value: "Processing", label: "🔄 İşleniyor" },
    { value: "Shipped", label: "📦 Kargoda" },
    { value: "Delivered", label: "✓ Teslim Edildi" },
    { value: "Cancelled", label: "✕ İptal" },
    { value: "Returned", label: "↩ İade" },
  ];

  const platformOptions = [
    { value: "all", label: "Tüm Platformlar" },
    { value: "Trendyol", label: "Trendyol" },
    { value: "Hepsiburada", label: "HepsiBurada" },
    { value: "N11", label: "N11" },
    { value: "Amazon", label: "Amazon TR" },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100]">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 bg-gradient-to-r from-purple-500 to-blue-600">
          <h2 className="text-2xl font-bold text-white">Filtrele</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Status Filter */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Sipariş Durumu
            </label>
            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Platform Filter */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Platform
            </label>
            <select
              value={platformFilter}
              onChange={(e) => onPlatformFilterChange(e.target.value)}
              className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
            >
              {platformOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 bg-gray-50">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-white border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold"
          >
            İptal
          </button>
          <button
            onClick={() => {
              onApply();
              onClose();
            }}
            className="px-6 py-2.5 bg-gradient-to-r from-purple-500 to-blue-600 text-white rounded-xl hover:shadow-lg transition-all font-semibold"
          >
            Uygula
          </button>
        </div>
      </div>
    </div>
  );
}
