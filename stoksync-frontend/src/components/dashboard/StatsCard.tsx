import { TrendingUp, TrendingDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    label: string;
    isPositive?: boolean;
  };
  subtitle?: string;
  color?: "blue" | "green" | "orange" | "purple";
}

export default function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  subtitle,
  color = "blue",
}: StatsCardProps) {
  const colorStyles = {
    blue: {
      gradient: "from-blue-500/10 via-blue-500/5 to-transparent",
      icon: "from-blue-500 to-blue-600",
      iconBg: "bg-blue-100",
      iconText: "text-blue-600",
      border: "border-slate-200",
    },
    green: {
      gradient: "from-green-500/10 via-green-500/5 to-transparent",
      icon: "from-green-500 to-green-600",
      iconBg: "bg-green-100",
      iconText: "text-green-600",
      border: "border-slate-200",
    },
    orange: {
      gradient: "from-orange-500/10 via-orange-500/5 to-transparent",
      icon: "from-orange-500 to-orange-600",
      iconBg: "bg-orange-100",
      iconText: "text-orange-600",
      border: "border-slate-200",
    },
    purple: {
      gradient: "from-purple-500/10 via-purple-500/5 to-transparent",
      icon: "from-purple-500 to-purple-600",
      iconBg: "bg-purple-100",
      iconText: "text-purple-600",
      border: "border-slate-200",
    },
  };

  const styles = colorStyles[color];

  return (
    <div className={`bg-white rounded-xl border ${styles.border} p-5 shadow-sm hover:shadow-md transition-shadow`}>
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {title}
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1 truncate">
            {value}
          </p>

          {trend && (
            <div className="flex items-center gap-1.5 mt-2">
              <div
                className={`p-0.5 rounded-full ${
                  trend.isPositive ? "bg-green-100" : "bg-red-100"
                }`}
              >
                {trend.isPositive ? (
                  <TrendingUp className="w-3 h-3 text-green-600" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-red-600" />
                )}
              </div>
              <span
                className={`text-xs font-semibold ${
                  trend.isPositive ? "text-green-600" : "text-red-600"
                }`}
              >
                {trend.isPositive ? "+" : ""}
                {trend.value}%
              </span>
              <span className="text-xs text-slate-500">
                {trend.label}
              </span>
            </div>
          )}

          {subtitle && (
            <p className="text-xs text-slate-500 mt-2">
              {subtitle}
            </p>
          )}
        </div>

        <div className={`p-3 rounded-xl ${styles.iconBg} flex-shrink-0 ml-4`}>
          <Icon className={`w-5 h-5 ${styles.iconText}`} />
        </div>
      </div>
    </div>
  );
}
