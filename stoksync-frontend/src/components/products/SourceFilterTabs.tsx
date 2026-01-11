import { Store, HandCoins, Upload, Layers, Edit, Trash2 } from 'lucide-react';
import type { SourceFilterTabsProps, SourceFilter } from './types';

export default function SourceFilterTabs({
  activeFilter,
  sourceCounts,
  hasPlatformAccess,
  selectedCount,
  onFilterChange,
  onBulkEdit,
  onBulkDelete,
}: SourceFilterTabsProps) {
  const tabs: Array<{
    id: SourceFilter;
    label: string;
    count: number;
    icon: typeof Store;
    show: boolean;
    activeColor: string;
    hoverColor: string;
  }> = [
    {
      id: 'all',
      label: 'Tümü',
      count: sourceCounts.all,
      icon: Layers,
      show: true,
      activeColor: 'bg-green-500 text-white',
      hoverColor: 'hover:bg-green-50 hover:text-green-700',
    },
    {
      id: 'platform',
      label: 'Platform',
      count: sourceCounts.platform,
      icon: Store,
      show: hasPlatformAccess,
      activeColor: 'bg-orange-500 text-white',
      hoverColor: 'hover:bg-orange-50 hover:text-orange-700',
    },
    {
      id: 'manual',
      label: 'Manuel',
      count: sourceCounts.manual,
      icon: HandCoins,
      show: true,
      activeColor: 'bg-green-500 text-white',
      hoverColor: 'hover:bg-green-50 hover:text-green-700',
    },
    {
      id: 'import',
      label: 'İçe Aktarılan',
      count: sourceCounts.import,
      icon: Upload,
      show: sourceCounts.import > 0,
      activeColor: 'bg-blue-500 text-white',
      hoverColor: 'hover:bg-blue-50 hover:text-blue-700',
    },
  ];

  const visibleTabs = tabs.filter((tab) => tab.show);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-1">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeFilter === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onFilterChange(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? tab.activeColor
                    : `text-gray-600 ${tab.hoverColor}`
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs ${
                    isActive ? 'bg-white/20' : 'bg-gray-100'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bulk Action Buttons */}
        {selectedCount > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">
              {selectedCount} ürün seçildi
            </span>
            <button
              onClick={onBulkEdit}
              className="flex items-center gap-2 px-3 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors"
            >
              <Edit className="w-4 h-4" />
              <span className="hidden sm:inline">Toplu Düzenle</span>
            </button>
            <button
              onClick={onBulkDelete}
              className="flex items-center gap-2 px-3 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Toplu Sil</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
