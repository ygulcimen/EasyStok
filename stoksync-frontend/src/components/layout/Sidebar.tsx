import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  Package,
  ShoppingCart,
  Link2,
  Settings,
  LogOut,
  Sparkles,
  Bell,
  HelpCircle,
  MessageCircle,
  Mail,
  X,
  ExternalLink,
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

const bottomNav: NavItem[] = [
  { icon: Settings, label: "Ayarlar", path: "/settings" },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [helpModalOpen, setHelpModalOpen] = useState(false);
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

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="w-[280px] bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex flex-col h-screen fixed left-0 top-0 shadow-2xl">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-transparent pointer-events-none"></div>

      {/* Logo */}
      <div className="relative p-6 border-b border-slate-700/50">
        <div className="flex items-center space-x-3">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl blur opacity-50 group-hover:opacity-100 transition duration-300"></div>
            <div className="relative bg-gradient-to-br from-green-500 to-emerald-600 p-2.5 rounded-xl shadow-lg">
              <Package className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-green-400 via-emerald-400 to-green-400 bg-clip-text text-transparent">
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
      <nav className="flex-1 px-4 py-6 space-y-2 relative">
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
                      ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/30"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                  }
                `}
              >
                {active && (
                  <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl blur opacity-50"></div>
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

      {/* Bottom Navigation */}
      <div className="relative px-4 py-4 border-t border-slate-700/50 space-y-2">
        {bottomNav.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`
                group w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200
                ${
                  active
                    ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/30"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                }
              `}
            >
              <Icon className={`w-5 h-5 ${active ? "" : "group-hover:scale-110 transition-transform"}`} />
              <span>{item.label}</span>
            </button>
          );
        })}

        {/* Help Button */}
        <button
          onClick={() => setHelpModalOpen(true)}
          className="group w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold text-green-400 hover:text-white hover:bg-green-500/20 border border-green-500/20 hover:border-green-500/40 transition-all duration-200"
        >
          <HelpCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
          <span>Yardım & Destek</span>
        </button>

        <button
          onClick={handleLogout}
          className="group w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-400 hover:text-white hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 transition-all duration-200"
        >
          <LogOut className="w-5 h-5 group-hover:scale-110 transition-transform" />
          <span>Çıkış</span>
        </button>
      </div>

      {/* Help Modal - rendered via portal to escape sidebar positioning */}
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
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <HelpCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Yardım & Destek</h2>
                    <p className="text-green-100 text-sm">Size nasıl yardımcı olabiliriz?</p>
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
              {/* WhatsApp Support */}
              <a
                href="https://wa.me/905XXXXXXXXX"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors group"
              >
                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                  <MessageCircle className="w-6 h-6 text-green-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-white">WhatsApp Destek</h3>
                  <p className="text-sm text-slate-400">Anında yardım alın</p>
                </div>
                <ExternalLink className="w-5 h-5 text-slate-500 group-hover:text-green-400 transition-colors" />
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
              <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-xl p-4 border border-green-500/20">
                <p className="text-sm text-slate-300">
                  <span className="text-green-400 font-semibold">Ortalama yanıt süresi:</span> 2 saatten az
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
    </div>
  );
}
