import { Eye, Package } from "lucide-react";
import Badge from "../ui/Badge";
import type { Order } from "../../types";
import { getPlatformName, getStatusConfig, canUpdateTrendyolStatus } from "./orderUtils";

interface OrderRowProps {
  order: Order;
  onViewDetails: (order: Order) => void;
  onUpdateStatus: (order: Order) => void;
}

export default function OrderRow({
  order,
  onViewDetails,
  onUpdateStatus,
}: OrderRowProps) {
  const statusConfig = getStatusConfig(order.status);
  const showTrendyolActions = canUpdateTrendyolStatus(order);

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      {/* Order Number */}
      <td className="p-4">
        <p className="font-bold text-gray-900">{order.orderNumber}</p>
      </td>

      {/* Platform */}
      <td className="p-4">
        <span className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-700 rounded-lg text-sm font-semibold">
          {getPlatformName(order.platformType)}
        </span>
      </td>

      {/* Order Date */}
      <td className="p-4">
        <p className="text-gray-600">
          {new Date(order.orderDate).toLocaleDateString("tr-TR", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </td>

      {/* Customer Name */}
      <td className="p-4">
        <p className="text-gray-900 font-medium">{order.customerName}</p>
      </td>

      {/* Total Amount */}
      <td className="p-4 text-right">
        <p className="font-bold text-green-600">
          ₺
          {order.totalAmount.toLocaleString("tr-TR", {
            minimumFractionDigits: 2,
          })}
        </p>
      </td>

      {/* Status */}
      <td className="p-4 text-center">
        <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
      </td>

      {/* Actions */}
      <td className="p-4">
        <div className="flex items-center justify-center gap-2">
          {/* View Details Button */}
          <button
            onClick={() => onViewDetails(order)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:shadow-md hover:scale-105"
            title="Detayları Gör"
          >
            <Eye className="w-4 h-4" />
            <span>Detay</span>
          </button>

          {/* Trendyol Update Status Button */}
          {showTrendyolActions && (
            <button
              onClick={() => onUpdateStatus(order)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-lg transition-all duration-200 hover:shadow-md hover:scale-105"
              title="Durum Güncelle"
            >
              <Package className="w-4 h-4" />
              <span>Güncelle</span>
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
