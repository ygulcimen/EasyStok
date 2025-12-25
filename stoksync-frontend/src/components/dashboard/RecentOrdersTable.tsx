import { useNavigate } from "react-router-dom";
import { ArrowRight, ShoppingBag } from "lucide-react";
import Badge from "../ui/Badge";
import PlatformIcon from "../ui/PlatformIcon";
import type { Order } from "../../types";

interface RecentOrdersTableProps {
  orders: Order[];
}

export default function RecentOrdersTable({ orders }: RecentOrdersTableProps) {
  const navigate = useNavigate();

  const getStatusBadge = (status: string) => {
    const statusMap: Record<
      string,
      { variant: "success" | "warning" | "info" | "danger"; label: string }
    > = {
      Approved: { variant: "success", label: "✓ Onaylandı" },
      Pending: { variant: "warning", label: "⏳ Bekliyor" },
      Shipped: { variant: "info", label: "📦 Kargoda" },
      Delivered: { variant: "success", label: "✓ Teslim Edildi" },
      Cancelled: { variant: "danger", label: "✕ İptal" },
    };

    const statusInfo = statusMap[status] || {
      variant: "default" as const,
      label: status,
    };
    return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
  };

  const getPlatformName = (platformType: string) => {
    const platforms: Record<string, string> = {
      Trendyol: "Trendyol",
      Hepsiburada: "HepsiBurada",
      N11: "N11",
      Amazon: "Amazon TR",
    };
    return platforms[platformType] || platformType;
  };

  return (
    <div className="relative bg-white rounded-2xl border border-gray-200/50 p-8 shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-purple-500/5 via-blue-500/5 to-transparent rounded-full blur-3xl -z-10"></div>

      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl shadow-lg shadow-purple-500/30">
            <ShoppingBag className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">Son Siparişler</h3>
        </div>
        <button
          onClick={() => navigate("/orders")}
          className="group flex items-center space-x-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-purple-500 to-blue-600 rounded-xl shadow-lg shadow-purple-500/30 hover:shadow-xl hover:scale-105 transition-all duration-200"
        >
          <span>Tümünü Gör</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-gray-200">
              <th className="text-left text-xs font-bold text-gray-600 uppercase tracking-wider pb-4">
                Sipariş No
              </th>
              <th className="text-left text-xs font-bold text-gray-600 uppercase tracking-wider pb-4">
                Platform
              </th>
              <th className="text-left text-xs font-bold text-gray-600 uppercase tracking-wider pb-4">
                Müşteri
              </th>
              <th className="text-right text-xs font-bold text-gray-600 uppercase tracking-wider pb-4">
                Tutar
              </th>
              <th className="text-center text-xs font-bold text-gray-600 uppercase tracking-wider pb-4">
                Durum
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.slice(0, 5).map((order) => (
              <tr
                key={order.id}
                className="group hover:bg-gradient-to-r hover:from-purple-50/50 hover:to-blue-50/50 cursor-pointer transition-all duration-200"
                onClick={() => navigate("/orders")}
              >
                <td className="py-4 text-sm font-bold text-gray-900 group-hover:text-purple-600 transition-colors">
                  #{order.orderNumber}
                </td>
                <td className="py-4">
                  <div className="flex items-center space-x-2">
                    <PlatformIcon platformId={order.platformType} size="sm" variant="initial" />
                    <span className="text-sm font-medium text-gray-700">
                      {getPlatformName(order.platformType)}
                    </span>
                  </div>
                </td>
                <td className="py-4 text-sm font-medium text-gray-700">
                  {order.customerName}
                </td>
                <td className="py-4 text-sm font-bold text-gray-900 text-right">
                  ₺
                  {order.totalAmount.toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                  })}
                </td>
                <td className="py-4 text-center">
                  {getStatusBadge(order.status)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {orders.length === 0 && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
              <ShoppingBag className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500 text-sm font-medium">Henüz sipariş bulunmuyor</p>
          </div>
        )}
      </div>
    </div>
  );
}
