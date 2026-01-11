import { ShoppingCart, FileDown } from "lucide-react";

interface OrdersHeaderProps {
  totalOrders: number;
  totalRevenue: number;
  onExport: () => void;
  canExport: boolean;
}

export default function OrdersHeader({
  totalOrders,
  totalRevenue,
  onExport,
  canExport,
}: OrdersHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="flex items-center space-x-3 mb-2">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl shadow-lg">
            <ShoppingCart className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-4xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
            Siparişler
          </h1>
        </div>
        <p className="text-slate-600 font-medium ml-1">
          <span className="text-purple-600 font-bold">{totalOrders}</span> sipariş
          •{" "}
          <span className="text-green-600 font-bold">
            ₺
            {(totalRevenue || 0).toLocaleString("tr-TR", {
              minimumFractionDigits: 2,
            })}
          </span>{" "}
          toplam
        </p>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={onExport}
          disabled={!canExport}
          className="group flex items-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl hover:shadow-xl hover:scale-105 transition-all duration-200 font-semibold shadow-lg shadow-green-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          <FileDown className="w-5 h-5" />
          <span>Excel İndir</span>
        </button>
      </div>
    </div>
  );
}
