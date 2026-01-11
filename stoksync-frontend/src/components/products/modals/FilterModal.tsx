import ModalWrapper from './ModalWrapper';
import type { StockStatusFilter } from '../types';
import type { PlatformConnection } from '../../../types';

interface FilterModalProps {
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

export default function FilterModal({
  isOpen,
  platforms,
  selectedPlatform,
  stockStatus,
  onClose,
  onPlatformChange,
  onStockStatusChange,
  onApply,
  onReset,
}: FilterModalProps) {
  const activePlatforms = platforms.filter((p) => p.isActive);

  const stockStatusOptions: Array<{ value: StockStatusFilter; label: string }> = [
    { value: 'all', label: 'Tümü' },
    { value: 'normal', label: 'Normal Stok' },
    { value: 'low', label: 'Düşük Stok' },
    { value: 'out', label: 'Tükendi' },
  ];

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Filtrele"
      headerGradient="from-gray-600 to-gray-700"
      size="sm"
      footer={
        <div className="flex items-center justify-between">
          <button
            onClick={onReset}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Sıfırla
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              İptal
            </button>
            <button
              onClick={() => {
                onApply();
                onClose();
              }}
              className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              Uygula
            </button>
          </div>
        </div>
      }
    >
      <div className="p-6 space-y-6">
        {/* Platform Filter */}
        {activePlatforms.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Platform</label>
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer">
                <input
                  type="radio"
                  name="platform"
                  checked={selectedPlatform === null}
                  onChange={() => onPlatformChange(null)}
                  className="w-4 h-4 text-green-600 focus:ring-green-500"
                />
                <span className="text-gray-900">Tüm Platformlar</span>
              </label>
              {activePlatforms.map((platform) => (
                <label
                  key={platform.id}
                  className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="platform"
                    checked={selectedPlatform === platform.id.toString()}
                    onChange={() => onPlatformChange(platform.id.toString())}
                    className="w-4 h-4 text-green-600 focus:ring-green-500"
                  />
                  <span className="text-gray-900">{platform.platformType}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Stock Status Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">Stok Durumu</label>
          <div className="space-y-2">
            {stockStatusOptions.map((option) => (
              <label
                key={option.value}
                className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer"
              >
                <input
                  type="radio"
                  name="stockStatus"
                  checked={stockStatus === option.value}
                  onChange={() => onStockStatusChange(option.value)}
                  className="w-4 h-4 text-green-600 focus:ring-green-500"
                />
                <span className="text-gray-900">{option.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
}
