import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import type { Order } from "../../types";
import OrderRow from "./OrderRow";

type SortField = "orderNumber" | "orderDate" | "totalAmount" | "customerName" | null;

interface OrdersTableProps {
  orders: Order[];
  sortField: SortField;
  sortDirection: "asc" | "desc";
  onSort: (field: SortField) => void;
  onViewDetails: (order: Order) => void;
  onUpdateStatus: (order: Order) => void;
}

export default function OrdersTable({
  orders,
  sortField,
  sortDirection,
  onSort,
  onViewDetails,
  onUpdateStatus,
}: OrdersTableProps) {
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-4 h-4" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="w-4 h-4" />
    ) : (
      <ArrowDown className="w-4 h-4" />
    );
  };

  return (
    <div className="overflow-x-auto rounded-xl border-2 border-gray-200 shadow-lg">
      <table className="min-w-full bg-white">
        <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
          <tr>
            {/* Order Number */}
            <th className="p-4 text-left">
              <button
                onClick={() => onSort("orderNumber")}
                className="flex items-center gap-2 font-bold text-gray-700 hover:text-purple-600 transition-colors"
              >
                <span>Sipariş No</span>
                {getSortIcon("orderNumber")}
              </button>
            </th>

            {/* Platform */}
            <th className="p-4 text-left font-bold text-gray-700">Platform</th>

            {/* Order Date */}
            <th className="p-4 text-left">
              <button
                onClick={() => onSort("orderDate")}
                className="flex items-center gap-2 font-bold text-gray-700 hover:text-purple-600 transition-colors"
              >
                <span>Sipariş Tarihi</span>
                {getSortIcon("orderDate")}
              </button>
            </th>

            {/* Customer Name */}
            <th className="p-4 text-left">
              <button
                onClick={() => onSort("customerName")}
                className="flex items-center gap-2 font-bold text-gray-700 hover:text-purple-600 transition-colors"
              >
                <span>Müşteri</span>
                {getSortIcon("customerName")}
              </button>
            </th>

            {/* Total Amount */}
            <th className="p-4 text-right">
              <button
                onClick={() => onSort("totalAmount")}
                className="flex items-center justify-end gap-2 font-bold text-gray-700 hover:text-purple-600 transition-colors w-full"
              >
                <span>Toplam</span>
                {getSortIcon("totalAmount")}
              </button>
            </th>

            {/* Status */}
            <th className="p-4 text-center font-bold text-gray-700">Durum</th>

            {/* Actions */}
            <th className="p-4 text-center font-bold text-gray-700">İşlemler</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {orders.length === 0 ? (
            <tr>
              <td colSpan={7} className="p-8 text-center text-gray-500">
                Sipariş bulunamadı
              </td>
            </tr>
          ) : (
            orders.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                onViewDetails={onViewDetails}
                onUpdateStatus={onUpdateStatus}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
