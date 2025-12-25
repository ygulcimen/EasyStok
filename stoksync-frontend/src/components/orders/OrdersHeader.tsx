import { ShoppingCart, RefreshCw, FileDown } from "lucide-react";

interface OrdersHeaderProps {
  totalOrders: number;
  totalRevenue: number;
  syncing: boolean;
  onSync: () => void;
  onExport: () => void;
  canExport: boolean;
}

export default function OrdersHeader({
  totalOrders,
  totalRevenue,
  syncing,
  onSync,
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
          className="group flex items-center gap-2 bg-white border-2 border-green-500 text-green-600 px-5 py-2.5 rounded-xl hover:bg-green-50 hover:shadow-lg hover:scale-105 transition-all duration-200 font-semibold disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          <FileDown className="w-5 h-5" />
          <span>Excel</span>
        </button>

        <button
          onClick={onSync}
          disabled={syncing}
          className="group flex items-center space-x-2 bg-gradient-to-r from-purple-500 to-blue-600 text-white px-6 py-3 rounded-xl hover:shadow-xl hover:scale-105 transition-all duration-200 font-semibold shadow-lg shadow-purple-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw
            className={`w-5 h-5 ${
              syncing
                ? "animate-spin"
                : "group-hover:rotate-180 transition-transform duration-500"
            }`}
          />
          <span>{syncing ? "Senkronize Ediliyor..." : "Senkronize Et"}</span>
        </button>
      </div>
    </div>
  );
}
