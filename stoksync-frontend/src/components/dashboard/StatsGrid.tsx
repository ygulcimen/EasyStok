import { Package, ShoppingCart, TrendingUp, AlertCircle } from "lucide-react";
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
        icon={AlertCircle}
        subtitle="Düşük stok"
        color="orange"
      />
    </div>
  );
}
