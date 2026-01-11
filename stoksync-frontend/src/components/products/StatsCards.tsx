import { Package, Layers, AlertTriangle, XCircle } from 'lucide-react';
import type { StatsCardsProps } from './types';

export default function StatsCards({ stats, loading }: StatsCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse"
          >
            <div className="h-4 bg-gray-200 rounded w-24 mb-2" />
            <div className="h-8 bg-gray-200 rounded w-16" />
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: 'Toplam Ürün',
      value: stats.totalProducts,
      icon: Package,
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600',
      borderColor: '',
    },
    {
      label: 'Toplam Stok',
      value: stats.totalStock.toLocaleString('tr-TR'),
      icon: Layers,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      borderColor: '',
    },
    {
      label: 'Düşük Stok',
      value: stats.lowStockCount,
      icon: AlertTriangle,
      iconBg: 'bg-orange-100',
      iconColor: 'text-orange-600',
      borderColor: 'border-l-4 border-l-orange-500',
    },
    {
      label: 'Tükenenler',
      value: stats.outOfStockCount,
      icon: XCircle,
      iconBg: 'bg-red-100',
      iconColor: 'text-red-600',
      borderColor: 'border-l-4 border-l-red-500',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`bg-white rounded-xl border border-gray-200 p-4 ${card.borderColor}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">{card.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
              </div>
              <div className={`${card.iconBg} p-3 rounded-lg`}>
                <Icon className={`w-6 h-6 ${card.iconColor}`} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
