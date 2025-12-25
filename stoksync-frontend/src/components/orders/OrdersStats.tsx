import { ShoppingCart, RefreshCw } from "lucide-react";

interface OrdersStatsProps {
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
}

export default function OrdersStats({
  totalOrders,
  pendingOrders,
  totalRevenue,
}: OrdersStatsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Total Orders */}
      <div className="group relative bg-white rounded-2xl border border-blue-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-transparent rounded-full blur-2xl"></div>
        <div className="flex items-center justify-between relative z-10">
          <div>
            <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">
              Toplam Sipariş
            </p>
            <p className="text-3xl font-extrabold text-gray-900 mt-2">
              {totalOrders}
            </p>
          </div>
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
            <ShoppingCart className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      {/* Pending Orders */}
      <div className="group relative bg-white rounded-2xl border border-orange-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-500/10 to-transparent rounded-full blur-2xl"></div>
        <div className="flex items-center justify-between relative z-10">
          <div>
            <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">
              Bekleyen Sipariş
            </p>
            <p className="text-3xl font-extrabold text-orange-600 mt-2">
              {pendingOrders}
            </p>
          </div>
          <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
            <RefreshCw className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      {/* Total Revenue */}
      <div className="group relative bg-white rounded-2xl border border-green-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-green-500/10 to-transparent rounded-full blur-2xl"></div>
        <div className="flex items-center justify-between relative z-10">
          <div>
            <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">
              Toplam Gelir
            </p>
            <p className="text-3xl font-extrabold text-green-600 mt-2">
              ₺
              {(totalRevenue || 0).toLocaleString("tr-TR", {
                minimumFractionDigits: 0,
              })}
            </p>
          </div>
          <div className="bg-gradient-to-br from-green-500 to-green-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform flex items-center justify-center">
            <span className="text-2xl text-white font-bold">₺</span>
          </div>
        </div>
      </div>
    </div>
  );
}
