import { TrendingUp, TrendingDown } from "lucide-react";
import { Link } from "react-router-dom";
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
  color?: "blue" | "green" | "orange" | "purple" | "red";
  actionLink?: string;
  actionLabel?: string;
  urgent?: boolean;
}

export default function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  subtitle,
  color = "blue",
  actionLink,
  actionLabel,
  urgent = false,
}: StatsCardProps) {
  const colorStyles = {
    blue: {
      gradient: "from-blue-500/10 via-blue-500/5 to-transparent",
      icon: "from-blue-500 to-blue-600",
      iconBg: "bg-blue-100",
      iconText: "text-blue-600",
      border: "border-slate-200",
      bg: "bg-white",
    },
    green: {
      gradient: "from-green-500/10 via-green-500/5 to-transparent",
      icon: "from-green-500 to-green-600",
      iconBg: "bg-green-100",
      iconText: "text-green-600",
      border: "border-slate-200",
      bg: "bg-white",
    },
    orange: {
      gradient: "from-orange-500/10 via-orange-500/5 to-transparent",
      icon: "from-orange-500 to-orange-600",
      iconBg: "bg-orange-100",
      iconText: "text-orange-600",
      border: "border-slate-200",
      bg: "bg-white",
    },
    purple: {
      gradient: "from-purple-500/10 via-purple-500/5 to-transparent",
      icon: "from-purple-500 to-purple-600",
      iconBg: "bg-purple-100",
      iconText: "text-purple-600",
      border: "border-slate-200",
      bg: "bg-white",
    },
    red: {
      gradient: "from-red-500/10 via-red-500/5 to-transparent",
      icon: "from-red-500 to-red-600",
      iconBg: "bg-red-100",
      iconText: "text-red-600",
      border: "border-red-200",
      bg: "bg-red-50",
    },
  };

  const styles = colorStyles[color];

  return (
    <div className={`${styles.bg} rounded-xl border ${styles.border} p-5 shadow-sm hover:shadow-md transition-shadow ${urgent ? 'ring-2 ring-red-400 ring-offset-2' : ''}`}>
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-semibold uppercase tracking-wider ${urgent ? 'text-red-600' : 'text-slate-500'}`}>
            {title}
          </p>
          <p className={`text-2xl font-bold mt-1 truncate ${urgent ? 'text-red-700' : 'text-slate-900'}`}>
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
            <p className={`text-xs mt-2 ${urgent ? 'text-red-600 font-medium' : 'text-slate-500'}`}>
              {subtitle}
            </p>
          )}

          {actionLink && actionLabel && (
            <Link
              to={actionLink}
              className={`inline-flex items-center gap-1 mt-3 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                urgent
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {actionLabel}
              <span>→</span>
            </Link>
          )}
        </div>

        <div className={`p-3 rounded-xl ${styles.iconBg} flex-shrink-0 ml-4 ${urgent ? 'animate-pulse' : ''}`}>
          <Icon className={`w-5 h-5 ${styles.iconText}`} />
        </div>
      </div>
    </div>
  );
}
