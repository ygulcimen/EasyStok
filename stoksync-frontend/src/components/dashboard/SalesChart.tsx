import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { TrendingUp, DollarSign, ShoppingBag } from "lucide-react";

interface SalesChartProps {
  data: Array<{
    day: string;
    sales: number;
  }>;
}

export default function SalesChart({ data }: SalesChartProps) {
  const totalSales = data.reduce((sum, item) => sum + item.sales, 0);
  const totalOrders = data.length > 0 ? Math.floor(totalSales / 350) : 0;

  return (
    <div className="relative bg-white rounded-2xl border border-gray-200/50 p-8 shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-transparent rounded-full blur-3xl -z-10"></div>

      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-2.5 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-lg shadow-blue-500/30">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900">
              Satış Trendi
            </h3>
          </div>

          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <DollarSign className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Toplam Satış</p>
                <p className="text-xl font-bold text-gray-900">
                  ₺{totalSales.toLocaleString("tr-TR")}
                </p>
              </div>
            </div>

            <div className="h-10 w-px bg-gray-200"></div>

            <div className="flex items-center space-x-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <ShoppingBag className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Toplam Sipariş</p>
                <p className="text-xl font-bold text-gray-900">{totalOrders}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button className="px-4 py-2 text-sm font-semibold text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors duration-200">
            7 Gün
          </button>
          <button className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl shadow-lg shadow-blue-500/30 hover:shadow-xl transition-all duration-200">
            30 Gün
          </button>
        </div>
      </div>

      <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl p-4 border border-gray-100">
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                <stop offset="50%" stopColor="#8B5CF6" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
            <XAxis
              dataKey="day"
              stroke="#9CA3AF"
              style={{ fontSize: "13px", fontWeight: "600" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#9CA3AF"
              style={{ fontSize: "13px", fontWeight: "600" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `₺${(value / 1000).toFixed(0)}k`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#FFFFFF",
                border: "none",
                borderRadius: "12px",
                boxShadow: "0 10px 40px -10px rgba(0, 0, 0, 0.2)",
                padding: "12px 16px",
              }}
              labelStyle={{
                fontWeight: "700",
                color: "#111827",
                marginBottom: "4px",
              }}
              formatter={(value: number) => [
                `₺${value.toLocaleString("tr-TR")}`,
                "Satış",
              ]}
              itemStyle={{
                color: "#3B82F6",
                fontWeight: "600",
              }}
            />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="url(#colorSales)"
              strokeWidth={3}
              fill="url(#colorSales)"
              animationDuration={1000}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
