import { Package, ShoppingCart, TrendingUp, AlertTriangle } from "lucide-react";
import StatsCard from "./StatsCard";

interface StatsGridProps {
  stats: {
    totalProducts: number;
    todayOrders: number;
    monthlySales: number;
    stockAlerts: number;
  };
}

export default function StatsGrid({ stats }: StatsGridProps) {
  // Calculate if stock alerts are urgent (more than 20% of products)
  const alertPercentage = stats.totalProducts > 0
    ? Math.round((stats.stockAlerts / stats.totalProducts) * 100)
    : 0;
  const isUrgent = stats.stockAlerts > 0 && alertPercentage >= 20;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatsCard
        title="Toplam Ürün"
        value={stats.totalProducts}
        icon={Package}
        trend={{ value: 12, label: "bu ay", isPositive: true }}
        color="blue"
      />

      <StatsCard
        title="Bugün Sipariş"
        value={stats.todayOrders}
        icon={ShoppingCart}
        subtitle={`${Math.floor(stats.todayOrders * 0.6)} bekliyor`}
        color="green"
      />

      <StatsCard
        title="Bu Ay Satış"
        value={`₺${stats.monthlySales.toLocaleString("tr-TR")}`}
        icon={TrendingUp}
        trend={{ value: 23, label: "vs geçen ay", isPositive: true }}
        color="purple"
      />

      <StatsCard
        title="Stok Uyarı"
        value={stats.stockAlerts}
        icon={AlertTriangle}
        subtitle={isUrgent ? `%${alertPercentage} ürün düşük stokta!` : "Düşük stok"}
        color={isUrgent ? "red" : "orange"}
        urgent={isUrgent}
        actionLink="/alerts"
        actionLabel="Hemen İncele"
      />
    </div>
  );
}
