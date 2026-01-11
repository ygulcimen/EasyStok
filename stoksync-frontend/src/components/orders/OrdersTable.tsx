import { ArrowUpDown, ArrowUp, ArrowDown, ShoppingCart } from "lucide-react";
import type { Order } from "../../types";
import OrderRow from "./OrderRow";

type SortField = "orderDate" | "totalAmount" | null;

interface OrdersTableProps {
  orders: Order[];
  sortField: SortField;
  sortDirection: "asc" | "desc";
  onSort: (field: SortField) => void;
}

export default function OrdersTable({
  orders,
  sortField,
  sortDirection,
  onSort,
}: OrdersTableProps) {
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="w-3.5 h-3.5 text-purple-400" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-purple-400" />
    );
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800">
              {/* Expand Icon Column */}
              <th className="px-4 py-4 w-12">
                <span className="sr-only">Genişlet</span>
              </th>

              {/* Platform */}
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-white uppercase tracking-wider">
                  Platform
                </span>
              </th>

              {/* Order Date */}
              <th className="px-4 py-4 text-left">
                <button
                  onClick={() => onSort("orderDate")}
                  className="group flex items-center gap-2 text-xs font-semibold text-white uppercase tracking-wider hover:text-purple-300 transition-colors"
                >
                  <span>Tarih</span>
                  {getSortIcon("orderDate")}
                </button>
              </th>

              {/* Total Amount */}
              <th className="px-4 py-4 text-right">
                <button
                  onClick={() => onSort("totalAmount")}
                  className="group flex items-center justify-end gap-2 text-xs font-semibold text-white uppercase tracking-wider hover:text-purple-300 transition-colors w-full"
                >
                  <span>Tutar</span>
                  {getSortIcon("totalAmount")}
                </button>
              </th>

              {/* Platform Status */}
              <th className="px-4 py-4 text-center">
                <span className="text-xs font-semibold text-white uppercase tracking-wider">
                  Platform Durumu
                </span>
              </th>

              {/* Internal Status */}
              <th className="px-4 py-4 text-center">
                <span className="text-xs font-semibold text-white uppercase tracking-wider">
                  Stok Durumu
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12">
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
                      <ShoppingCart className="w-8 h-8 text-slate-400" />
                    </div>
                    <p className="text-slate-500 font-medium">Sipariş bulunamadı</p>
                    <p className="text-slate-400 text-sm mt-1">Filtreleri değiştirmeyi deneyin</p>
                  </div>
                </td>
              </tr>
            ) : (
              orders.map((order, index) => (
                <OrderRow
                  key={order.id}
                  order={order}
                  index={index}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
