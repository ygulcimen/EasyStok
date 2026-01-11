import { useState, useEffect, useRef } from "react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { Bell, Settings, Crown, Sparkles, Zap, ChevronRight, Home, Package, ShoppingCart, Link2, AlertTriangle, LogOut, HelpCircle, MessageCircle, Mail, ExternalLink, X, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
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
  '/movements': { title: 'Hareketlerim', icon: Package },
  '/platforms': { title: 'Platformlar', icon: Link2 },
  '/alerts': { title: 'Uyarılar', icon: AlertTriangle },
  '/settings': { title: 'Ayarlar', icon: Settings },
};

export default function Header() {
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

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

        {/* User with Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center space-x-3 pl-1 hover:bg-slate-50 rounded-xl p-2 transition-colors"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user.firstName || "Kullanıcı"} {user.lastName || ""}
              </p>
              <p className="text-xs text-slate-500">{user.email || ""}</p>
            </div>
            <div className="relative">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-md ring-2 ring-white">
                <span className="text-white font-bold text-sm">
                  {user.firstName?.charAt(0) || "K"}
                </span>
              </div>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50">
              <Link
                to="/settings"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Settings className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium">Ayarlar</span>
              </Link>

              <button
                onClick={() => {
                  setDropdownOpen(false);
                  setHelpModalOpen(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <HelpCircle className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium">Yardım & Destek</span>
              </button>

              <div className="border-t border-slate-100 my-2"></div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm font-medium">Çıkış Yap</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Help Modal */}
      {helpModalOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setHelpModalOpen(false)}
          />

          {/* Modal */}
          <div className="relative bg-slate-900 rounded-2xl shadow-2xl border border-slate-700 w-full max-w-md mx-4 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-cyan-600 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <HelpCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Yardım & Destek</h2>
                    <p className="text-blue-100 text-sm">Size nasıl yardımcı olabiliriz?</p>
                  </div>
                </div>
                <button
                  onClick={() => setHelpModalOpen(false)}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              {/* Telegram Support */}
              <a
                href="https://t.me/EasyStokDestek"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors group"
              >
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <MessageCircle className="w-6 h-6 text-blue-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-white">Telegram Destek</h3>
                  <p className="text-sm text-slate-400">Anında yardım alın</p>
                </div>
                <ExternalLink className="w-5 h-5 text-slate-500 group-hover:text-blue-400 transition-colors" />
              </a>

              {/* Email Support */}
              <a
                href="mailto:destek@easystok.com"
                className="flex items-center gap-4 p-4 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors group"
              >
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Mail className="w-6 h-6 text-blue-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-white">E-posta Destek</h3>
                  <p className="text-sm text-slate-400">destek@easystok.com</p>
                </div>
                <ExternalLink className="w-5 h-5 text-slate-500 group-hover:text-blue-400 transition-colors" />
              </a>

              {/* Response Time Info */}
              <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-xl p-4 border border-blue-500/20">
                <p className="text-sm text-slate-300">
                  <span className="text-blue-400 font-semibold">Ortalama yanıt süresi:</span> 2 saatten az
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  İşletme planında 7/24 öncelikli destek
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-800/50 border-t border-slate-700">
              <p className="text-center text-sm text-slate-500">
                Sorununuz çözülene kadar yanınızdayız
              </p>
            </div>
          </div>
        </div>,
        document.body
      )}
    </header>
  );
}
