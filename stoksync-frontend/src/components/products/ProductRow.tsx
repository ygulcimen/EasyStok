import { ChevronDown, ChevronUp, Edit, Trash2, RefreshCw, Link2 } from 'lucide-react';
import type { ProductRowProps } from './types';
import { PLATFORM_COLORS } from './constants';

export default function ProductRow({
  product,
  isSelected,
  isExpanded,
  platforms,
  onToggleSelection,
  onToggleExpand,
  onEdit,
  onDelete,
  onSync,
  onAddMapping,
}: ProductRowProps) {
  const isLowStock = product.masterStock <= product.safetyStock && product.masterStock > 0;
  const isOutOfStock = product.masterStock === 0;

  const getStockStatusStyle = () => {
    if (isOutOfStock) return 'bg-red-50 text-red-600 ring-1 ring-red-200';
    if (isLowStock) return 'bg-amber-50 text-amber-600 ring-1 ring-amber-200';
    return 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200';
  };

  const getPlatformName = (connectionId: number) => {
    const platform = platforms.find((p) => p.id === connectionId);
    return platform?.platformType || 'Unknown';
  };

  const getPlatformColor = (platformType: string) => {
    return PLATFORM_COLORS[platformType] || {
      bg: 'bg-slate-50',
      text: 'text-slate-700',
      border: 'border-slate-200',
    };
  };

  return (
    <>
      {/* Main Row */}
      <tr className={`group transition-colors ${isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50/50'}`}>
        {/* Checkbox */}
        <td className="px-4 py-3.5">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onToggleSelection}
            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 focus:ring-offset-0 cursor-pointer"
          />
        </td>

        {/* Product Info */}
        <td className="px-4 py-3.5">
          <div className="flex items-center gap-2">
            {product.mappings.length > 0 && (
              <button
                onClick={onToggleExpand}
                className="p-1 hover:bg-slate-200/50 rounded-lg transition-colors flex-shrink-0"
              >
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
            )}
            <p className="text-sm text-slate-800 font-medium line-clamp-2">{product.name}</p>
          </div>
        </td>

        {/* SKU/Barcode */}
        <td className="px-4 py-3.5">
          <div>
            <p className="text-sm text-slate-700 font-mono">{product.masterSKU || '-'}</p>
            {product.barcode && product.barcode !== product.masterSKU && (
              <p className="text-xs text-slate-400 font-mono mt-0.5">{product.barcode}</p>
            )}
          </div>
        </td>

        {/* Master Stock */}
        <td className="px-4 py-3.5">
          <span className={`inline-flex items-center justify-center min-w-[42px] px-2.5 py-1 rounded-lg text-sm font-semibold ${getStockStatusStyle()}`}>
            {product.masterStock}
          </span>
        </td>

        {/* Safety Stock */}
        <td className="px-4 py-3.5">
          <span className="text-sm text-slate-500 font-medium">{product.safetyStock}</span>
        </td>

        {/* Platforms */}
        <td className="px-4 py-3.5">
          {product.mappings.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {product.mappings.map((mapping) => {
                const platformType = getPlatformName(mapping.platformConnectionId);
                const colors = getPlatformColor(platformType);
                return (
                  <span
                    key={mapping.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg ${colors.bg} ${colors.text} border ${colors.border}`}
                  >
                    {platformType}
                    <span className="font-bold">{mapping.currentStockOnPlatform}</span>
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-slate-400 text-xs italic">Bağlantı yok</span>
          )}
        </td>

        {/* Actions */}
        <td className="px-4 py-3.5">
          <div className="flex items-center justify-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
            <button
              onClick={onEdit}
              className="p-2 hover:bg-blue-100 rounded-lg text-blue-600 transition-colors"
              title="Düzenle"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={onAddMapping}
              className="p-2 hover:bg-orange-100 rounded-lg text-orange-500 transition-colors"
              title="Platform Bağla"
            >
              <Link2 className="w-4 h-4" />
            </button>
            {product.mappings.length > 0 && (
              <button
                onClick={onSync}
                className="p-2 hover:bg-emerald-100 rounded-lg text-emerald-600 transition-colors"
                title="Senkronize Et"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onDelete}
              className="p-2 hover:bg-red-100 rounded-lg text-red-500 transition-colors"
              title="Sil"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>

      {/* Expanded Row - Platform Mappings */}
      {isExpanded && product.mappings.length > 0 && (
        <tr className="bg-gradient-to-r from-slate-50 to-slate-100/30">
          <td colSpan={7} className="px-4 py-4">
            <div className="ml-8">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Platform Detayları</p>
              <div className="grid gap-2.5">
                {product.mappings.map((mapping) => {
                  const platformType = getPlatformName(mapping.platformConnectionId);
                  const colors = getPlatformColor(platformType);
                  return (
                    <div
                      key={mapping.id}
                      className={`flex items-center justify-between p-4 rounded-xl ${colors.bg} ${colors.border} border shadow-sm`}
                    >
                      <div className="flex items-center gap-4">
                        <span className={`font-semibold ${colors.text}`}>{platformType}</span>
                        <span className="text-xs text-slate-500 font-mono bg-white/50 px-2 py-0.5 rounded">
                          {mapping.platformBarcode}
                        </span>
                      </div>
                      <div className="flex items-center gap-8">
                        <div className="text-center">
                          <p className="text-xs text-slate-500 mb-0.5">Ayrılan</p>
                          <p className={`text-lg font-bold ${colors.text}`}>{mapping.allocatedStock}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 mb-0.5">Platformda</p>
                          <p className={`text-lg font-bold ${colors.text}`}>
                            {mapping.currentStockOnPlatform}
                          </p>
                        </div>
                        {mapping.lastSyncedAt && (
                          <div className="text-right">
                            <p className="text-xs text-slate-500 mb-0.5">Son Senkron</p>
                            <p className="text-sm text-slate-600 font-medium">
                              {new Date(mapping.lastSyncedAt).toLocaleString('tr-TR', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
