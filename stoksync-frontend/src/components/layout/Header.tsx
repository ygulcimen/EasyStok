import { useState, useEffect } from "react";
import { useLocation, Link } from "react-router-dom";
import { Bell, Settings, Crown, Sparkles, Zap, ChevronRight, Home, Package, ShoppingCart, Link2, AlertTriangle } from "lucide-react";
import { userAPI } from "../../services/api";

interface SubscriptionInfo {
  planType: string;
  status: string;
}

// Page titles and breadcrumbs
const pageConfig: Record<string, { title: string; icon: typeof Home; parent?: string }> = {
  '/dashboard': { title: 'Dashboard', icon: Home },
  '/products': { title: 'Ürünler', icon: Package },
  '/orders': { title: 'Siparişler', icon: ShoppingCart },
  '/platforms': { title: 'Platformlar', icon: Link2 },
  '/alerts': { title: 'Uyarılar', icon: AlertTriangle },
  '/settings': { title: 'Ayarlar', icon: Settings },
};

export default function Header() {
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const location = useLocation();

  const userStr = localStorage.getItem("user");
  let user: any = {};

  try {
    if (userStr && userStr !== "undefined" && userStr !== "null") {
      user = JSON.parse(userStr);
    }
  } catch (error) {
    console.error("Error parsing user data:", error);
  }

  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const sub = await userAPI.getSubscription();
        setSubscription({ planType: sub.planType, status: sub.status });
      } catch (error) {
        console.error("Error fetching subscription:", error);
      }
    };
    fetchSubscription();
  }, []);

  const currentPage = pageConfig[location.pathname];
  const PageIcon = currentPage?.icon || Home;

  const getPlanBadge = () => {
    if (!subscription) return null;

    const planConfig: Record<string, { icon: typeof Crown; gradient: string; label: string; bgClass: string }> = {
      'Isletme': {
        icon: Crown,
        gradient: 'from-amber-400 via-yellow-500 to-orange-500',
        bgClass: 'bg-amber-50 border-amber-200',
        label: 'İşletme'
      },
      'Pro': {
        icon: Zap,
        gradient: 'from-purple-500 via-violet-500 to-indigo-500',
        bgClass: 'bg-purple-50 border-purple-200',
        label: 'Pro'
      },
      'Temel': {
        icon: Sparkles,
        gradient: 'from-slate-400 to-slate-500',
        bgClass: 'bg-slate-50 border-slate-200',
        label: 'Temel'
      },
    };

    const config = planConfig[subscription.planType] || planConfig['Temel'];
    const Icon = config.icon;

    return (
      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r ${config.gradient} text-white text-xs font-semibold shadow-sm`}>
        <Icon className="w-3.5 h-3.5" />
        <span>{config.label}</span>
      </div>
    );
  };

  return (
    <header className="bg-white/95 backdrop-blur-xl border-b border-slate-200/60 h-16 flex items-center justify-between px-6 fixed top-0 right-0 left-[280px] z-40 shadow-sm">
      {/* Left side - Breadcrumb / Page Title */}
      <div className="flex items-center space-x-3">
        {/* Page Icon */}
        <div className="p-2 bg-gradient-to-br from-slate-100 to-slate-50 rounded-lg border border-slate-200/60">
          <PageIcon className="w-5 h-5 text-slate-600" />
        </div>

        {/* Breadcrumb */}
        <div className="flex items-center space-x-2">
          <Link to="/dashboard" className="text-slate-400 hover:text-slate-600 text-sm font-medium transition-colors">
            Ana Sayfa
          </Link>
          <ChevronRight className="w-4 h-4 text-slate-300" />
          <span className="text-slate-800 font-semibold text-sm">
            {currentPage?.title || 'Sayfa'}
          </span>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center space-x-1">
        {/* Notifications */}
        <button className="relative p-2.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all duration-200 group">
          <Bell className="w-5 h-5 group-hover:scale-110 transition-transform" />
          {/* Notification badge */}
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>

        {/* Settings */}
        <Link to="/settings" className="p-2.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all duration-200 group">
          <Settings className="w-5 h-5 group-hover:rotate-45 transition-transform duration-300" />
        </Link>

        {/* Divider */}
        <div className="w-px h-8 bg-slate-200 mx-2"></div>

        {/* Subscription Badge */}
        {getPlanBadge()}

        {/* Divider */}
        <div className="w-px h-8 bg-slate-200 mx-2"></div>

        {/* User */}
        <div className="flex items-center space-x-3 pl-1">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">
              {user.firstName || "Kullanıcı"} {user.lastName || ""}
            </p>
            <p className="text-xs text-slate-500">{user.email || ""}</p>
          </div>
          <div className="relative group cursor-pointer">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-md ring-2 ring-white group-hover:ring-blue-100 transition-all">
              <span className="text-white font-bold text-sm">
                {user.firstName?.charAt(0) || "K"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
