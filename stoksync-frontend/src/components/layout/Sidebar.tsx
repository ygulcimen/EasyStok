import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  Package,
  ShoppingCart,
  Link2,
  Sparkles,
  Bell,
  Activity,
} from "lucide-react";
import { userAPI } from "../../services/api";
import type { Subscription } from "../../types";

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  requiresPlatformAccess?: boolean;
}

const navigation: NavItem[] = [
  { icon: Home, label: "Özet", path: "/dashboard" },
  { icon: Package, label: "Ürünler", path: "/products" },
  { icon: Activity, label: "Hareketlerim", path: "/movements" },
  { icon: ShoppingCart, label: "Siparişler", path: "/orders", requiresPlatformAccess: true },
  { icon: Bell, label: "Uyarılar", path: "/alerts" },
  { icon: Link2, label: "Platformlar", path: "/platforms", requiresPlatformAccess: true },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [subscription, setSubscription] = useState<Subscription | null>(null);

  useEffect(() => {
    const loadSubscription = async () => {
      try {
        const data = await userAPI.getSubscription();
        setSubscription(data);
      } catch (error) {
        console.error("Error loading subscription:", error);
      }
    };
    loadSubscription();
  }, []);

  const hasPlatformAccess = subscription?.hasPlatformAccess ?? false;

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="w-[280px] bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex flex-col h-screen fixed left-0 top-0 shadow-2xl">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-transparent pointer-events-none"></div>

      {/* Logo */}
      <div className="relative p-6 border-b border-slate-700/50 shrink-0">
        <div className="flex items-center space-x-3">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-xl blur opacity-50 group-hover:opacity-100 transition duration-300"></div>
            <div className="relative bg-gradient-to-br from-blue-500 to-cyan-600 p-2.5 rounded-xl shadow-lg">
              <Package className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
              EasyStok
            </h1>
            <p className="text-xs text-slate-400 font-medium flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Stok Yönetimi
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2 relative overflow-y-auto min-h-0">
        {navigation
          .filter((item) => !item.requiresPlatformAccess || hasPlatformAccess)
          .map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`
                  group relative w-full flex items-center space-x-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all duration-200
                  ${
                    active
                      ? "bg-gradient-to-r from-blue-500 to-cyan-600 text-white shadow-lg shadow-blue-500/30"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                  }
                `}
              >
                {active && (
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-xl blur opacity-50"></div>
                )}
                <Icon className={`w-5 h-5 relative z-10 ${active ? "" : "group-hover:scale-110 transition-transform"}`} />
                <span className="relative z-10">{item.label}</span>
                {active && (
                  <div className="absolute right-4 w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
                )}
              </button>
            );
          })}
      </nav>
    </div>
  );
}
