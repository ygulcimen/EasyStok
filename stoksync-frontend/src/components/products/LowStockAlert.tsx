import { AlertTriangle, X, Eye, EyeOff } from 'lucide-react';
import type { LowStockAlertProps } from './types';

export default function LowStockAlert({
  lowStockCount,
  outOfStockCount,
  showLowStockOnly,
  onToggleLowStockOnly,
  onDismiss,
  visible,
}: LowStockAlertProps) {
  const totalWarnings = lowStockCount + outOfStockCount;

  if (!visible || totalWarnings === 0) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-xl p-4 text-white shadow-lg">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 p-2 rounded-lg">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">Stok Uyarısı</h3>
            <p className="text-white/90 text-sm">
              {outOfStockCount > 0 && (
                <span className="font-medium">{outOfStockCount} ürün tükendi</span>
              )}
              {outOfStockCount > 0 && lowStockCount > 0 && ' ve '}
              {lowStockCount > 0 && (
                <span className="font-medium">{lowStockCount} ürün düşük stokta</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleLowStockOnly}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
              showLowStockOnly
                ? 'bg-white text-orange-600'
                : 'bg-white/20 hover:bg-white/30 text-white'
            }`}
          >
            {showLowStockOnly ? (
              <>
                <EyeOff className="w-4 h-4" />
                <span className="hidden sm:inline">Tümünü Göster</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                <span className="hidden sm:inline">Sadece Uyarıları Göster</span>
              </>
            )}
          </button>
          <button
            onClick={onDismiss}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            title="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
