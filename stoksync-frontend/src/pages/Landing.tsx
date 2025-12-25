import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  MessageCircle,
  Zap,
  Bell,
  Shield,
  BarChart3,
  Menu,
  X,
  Check,
  ArrowRight,
  ChevronRight,
  Headphones,
  Mail,
  Phone,
  Clock,
} from "lucide-react";

export default function Landing() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Navigation - Supabase Style */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-lg border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-2 rounded-lg">
                <Package className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white">EasyStok</span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              <button
                onClick={() => scrollToSection("features")}
                className="text-slate-400 hover:text-white transition-colors text-sm font-medium"
              >
                Özellikler
              </button>
              <button
                onClick={() => scrollToSection("pricing")}
                className="text-slate-400 hover:text-white transition-colors text-sm font-medium"
              >
                Fiyatlandırma
              </button>
              <button
                onClick={() => scrollToSection("whatsapp")}
                className="text-slate-400 hover:text-white transition-colors text-sm font-medium"
              >
                WhatsApp
              </button>
              <button
                onClick={() => scrollToSection("support")}
                className="text-slate-400 hover:text-white transition-colors text-sm font-medium"
              >
                Destek
              </button>
            </div>

            {/* Auth Buttons */}
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => navigate("/login")}
                className="text-slate-300 hover:text-white px-4 py-2 text-sm font-medium transition-colors"
              >
                Giriş Yap
              </button>
              <button
                onClick={() => navigate("/pricing")}
                className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all"
              >
                Hemen Başla
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden text-slate-400 hover:text-white"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 border-t border-slate-800">
            <div className="px-4 py-4 space-y-3">
              <button
                onClick={() => scrollToSection("features")}
                className="block w-full text-left text-slate-300 hover:text-white py-2 text-sm font-medium"
              >
                Özellikler
              </button>
              <button
                onClick={() => scrollToSection("pricing")}
                className="block w-full text-left text-slate-300 hover:text-white py-2 text-sm font-medium"
              >
                Fiyatlandırma
              </button>
              <button
                onClick={() => scrollToSection("whatsapp")}
                className="block w-full text-left text-slate-300 hover:text-white py-2 text-sm font-medium"
              >
                WhatsApp
              </button>
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <button
                  onClick={() => navigate("/login")}
                  className="block w-full text-center text-slate-300 hover:text-white py-2 text-sm font-medium"
                >
                  Giriş Yap
                </button>
                <button
                  onClick={() => navigate("/pricing")}
                  className="block w-full bg-green-600 hover:bg-green-500 text-white py-2 rounded-lg text-sm font-medium"
                >
                  Hemen Başla
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-green-500/20 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-emerald-500/15 rounded-full blur-[100px]"></div>
        </div>

        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(34,197,94,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(34,197,94,0.03)_1px,transparent_1px)] bg-[size:60px_60px]"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-2 rounded-full text-sm font-medium mb-8">
              <MessageCircle className="w-4 h-4" />
              Türkiye'nin İlk WhatsApp-Native Stok Yönetimi
            </div>

            {/* Headline */}
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
              WhatsApp'tan
              <br />
              <span className="bg-gradient-to-r from-green-400 via-emerald-400 to-green-400 bg-clip-text text-transparent">
                Stok Yönet
              </span>
            </h1>

            <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
              Mesaj at, stoğunu güncelle. Platform entegrasyonu, akıllı uyarılar
              ve detaylı raporlar - hepsi tek platformda.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate("/pricing")}
                className="bg-green-600 hover:bg-green-500 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all shadow-lg shadow-green-500/25 flex items-center justify-center gap-2 group"
              >
                Planları İncele
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <a
                href="https://wa.me/905XXXXXXXXX?text=Merhaba!%20EasyStok%20hakkında%20bilgi%20almak%20istiyorum."
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#25D366] hover:bg-[#20BD5A] text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all shadow-lg shadow-green-500/25 flex items-center justify-center gap-2 group"
              >
                <MessageCircle className="w-5 h-5" />
                WhatsApp'tan Başla
              </a>
            </div>

            {/* Trust Indicators */}
            <div className="mt-12 flex flex-wrap justify-center gap-8 text-slate-500 text-sm">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                Kolay kurulum
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                Anında başlat
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                İstediğin zaman iptal et
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WhatsApp Demo Section */}
      <section id="whatsapp" className="py-20 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left - Content */}
            <div>
              <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 text-green-400 px-3 py-1 rounded-full text-sm font-medium mb-6">
                <MessageCircle className="w-4 h-4" />
                WhatsApp Entegrasyonu
              </div>

              <h2 className="text-4xl font-bold text-white mb-6">
                Mesaj At, Stok Güncelle
              </h2>

              <p className="text-lg text-slate-400 mb-8">
                Uygulama açmaya gerek yok. WhatsApp'tan mesaj at, stoğunuzu
                anında güncelleyin. Trendyol ve Hepsiburada ile otomatik
                senkronize olur.
              </p>

              <div className="space-y-4">
                {[
                  { cmd: "stok NIKE-001", desc: "Stok durumunu sorgula" },
                  { cmd: "stok NIKE-001 +10", desc: "10 adet stok ekle" },
                  { cmd: "stok NIKE-001 -5", desc: "5 adet stok düş" },
                  { cmd: "stoklar", desc: "Düşük stoklu ürünleri listele" },
                ].map((item, index) => (
                  <div key={index} className="flex items-center gap-4">
                    <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center text-green-400 font-bold text-sm">
                      {index + 1}
                    </div>
                    <div>
                      <code className="text-green-400 font-mono text-sm bg-slate-800 px-2 py-1 rounded">
                        {item.cmd}
                      </code>
                      <span className="text-slate-500 ml-3 text-sm">
                        {item.desc}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right - WhatsApp Mockup */}
            <div className="relative">
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-3xl p-6 border border-slate-700/50 max-w-sm mx-auto">
                {/* Phone Header */}
                <div className="bg-green-600 text-white p-4 rounded-t-2xl -mx-6 -mt-6 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                      <Package className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-semibold">EasyStok Bot</p>
                      <p className="text-xs text-green-100">online</p>
                    </div>
                  </div>
                </div>

                {/* Chat Messages */}
                <div className="space-y-3">
                  <div className="flex justify-end">
                    <div className="bg-green-600 text-white px-4 py-2 rounded-2xl rounded-tr-md text-sm max-w-[80%]">
                      stok NIKE-001 +50
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="bg-slate-700 text-white px-4 py-2 rounded-2xl rounded-tl-md text-sm max-w-[80%]">
                      <p className="text-green-400 font-medium">
                        Stok Güncellendi!
                      </p>
                      <p className="text-slate-300 mt-1">Nike Air Max 90</p>
                      <p className="text-slate-400 text-xs mt-1">
                        Önceki: 48 → Yeni: 98
                      </p>
                      <p className="text-slate-400 text-xs">
                        Trendyol: Senkronize
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="bg-green-600 text-white px-4 py-2 rounded-2xl rounded-tr-md text-sm max-w-[80%]">
                      stoklar
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="bg-slate-700 text-white px-4 py-2 rounded-2xl rounded-tl-md text-sm max-w-[80%]">
                      <p className="text-yellow-400 font-medium">
                        Düşük Stoklar (2)
                      </p>
                      <p className="text-slate-300 mt-1 text-xs">
                        ADID-002: 3 adet
                      </p>
                      <p className="text-slate-300 text-xs">PUMA-005: 5 adet</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Neden EasyStok?
            </h2>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
              Rakiplerden farkımız: Basitlik ve erişebilirlik
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: MessageCircle,
                title: "WhatsApp Entegrasyonu",
                desc: "Uygulama açmaya gerek yok. WhatsApp'tan mesaj at, stoğunu güncelle.",
              },
              {
                icon: Zap,
                title: "Otomatik Senkronizasyon",
                desc: "Trendyol ve Hepsiburada ile otomatik stok senkronizasyonu.",
              },
              {
                icon: Bell,
                title: "Akıllı Uyarılar",
                desc: 'Stok bitmeden önce uyarı al. "3 gün sonra tükenebilir" bildirimleri.',
              },
              {
                icon: Package,
                title: "Platform Bağımsız",
                desc: "Platform entegrasyonu olmadan da kullanabilirsin. Instagram satıcısı mısın? Sorun değil!",
              },
              {
                icon: BarChart3,
                title: "Detaylı Raporlar",
                desc: "Satış analizleri, stok hareketleri ve tahminler tek panelde.",
              },
              {
                icon: Shield,
                title: "KVKK Uyumlu",
                desc: "AES-256 şifreleme, güvenli altyapı. Verileriniz güvende.",
              },
            ].map((feature, index) => (
              <div
                key={index}
                className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 hover:border-green-500/30 transition-all group"
              >
                <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-green-500/20 transition-colors">
                  <feature.icon className="w-6 h-6 text-green-500" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-slate-400">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Target Audience */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Kimler İçin?</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              {
                emoji: "🛒",
                title: "Pazar Yeri",
                desc: "Trendyol, Hepsiburada",
              },
              {
                emoji: "📱",
                title: "Instagram",
                desc: "Sosyal medya satıcıları",
              },
              {
                emoji: "🏪",
                title: "Fiziksel Mağaza",
                desc: "Butikler, dükkanlar",
              },
              {
                emoji: "☕",
                title: "Kafe & Restoran",
                desc: "Gıda işletmeleri",
              },
            ].map((item, index) => (
              <div
                key={index}
                className="bg-slate-800/30 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 text-center hover:border-green-500/30 transition-all"
              >
                <div className="text-4xl mb-3">{item.emoji}</div>
                <h3 className="text-lg font-semibold text-white mb-1">
                  {item.title}
                </h3>
                <p className="text-slate-500 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Basit Fiyatlandirma
            </h2>
            <p className="text-xl text-slate-400">
              Aylik ode, istedigin zaman iptal et
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Temel */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50">
              <h3 className="text-xl font-bold text-white mb-2">Temel</h3>
              <div className="text-4xl font-bold text-white mb-1">
                ₺149
                <span className="text-lg text-slate-500 font-normal">/ay</span>
              </div>
              <p className="text-slate-500 mb-6">
                Platform entegrasyonu olmadan
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  "WhatsApp stok yonetimi",
                  "Sinirsiz urun",
                  "Dusuk stok uyarilari",
                  "Temel raporlar",
                  "E-posta destegi",
                ].map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-slate-300 text-sm"
                  >
                    <Check className="w-4 h-4 text-green-500" />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate("/register?plan=Temel")}
                className="w-full bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-xl font-semibold transition-all"
              >
                Basla
              </button>
            </div>

            {/* Pro */}
            <div className="bg-gradient-to-b from-green-500/10 to-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border-2 border-green-500/50 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                En Populer
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Pro</h3>
              <div className="text-4xl font-bold text-white mb-1">
                ₺399
                <span className="text-lg text-slate-500 font-normal">/ay</span>
              </div>
              <p className="text-slate-500 mb-6">
                Trendyol + Hepsiburada entegrasyonu
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  "Temel'deki her sey",
                  "Trendyol entegrasyonu",
                  "Hepsiburada entegrasyonu",
                  "Otomatik senkronizasyon",
                  "Excel disa aktarma",
                  "Oncelikli destek",
                ].map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-slate-300 text-sm"
                  >
                    <Check className="w-4 h-4 text-green-500" />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate("/register?plan=Pro")}
                className="w-full bg-green-600 hover:bg-green-500 text-white py-3 rounded-xl font-semibold transition-all shadow-lg shadow-green-500/25"
              >
                Basla
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Support Section */}
      <section id="support" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Headphones className="w-4 h-4" />
              7/24 Destek
            </div>
            <h2 className="text-4xl font-bold text-white mb-4">
              Her Zaman Yanınızda
            </h2>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
              Sorularınız mı var? Teknik bir problem mi yaşıyorsunuz? Ekibimiz
              size yardımcı olmak için hazır.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {/* WhatsApp Support */}
            <a
              href="https://wa.me/905XXXXXXXXX"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50 hover:border-green-500/50 transition-all group text-center"
            >
              <div className="w-16 h-16 bg-green-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:bg-green-500/20 transition-colors">
                <MessageCircle className="w-8 h-8 text-green-500" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                WhatsApp Destek
              </h3>
              <p className="text-slate-400 mb-4">
                En hızlı iletişim yolu. Anında yanıt alın.
              </p>
              <span className="text-green-400 font-medium flex items-center justify-center gap-2">
                Mesaj Gönder
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </a>

            {/* Email Support */}
            <a
              href="mailto:destek@easystok.com"
              className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50 hover:border-green-500/50 transition-all group text-center"
            >
              <div className="w-16 h-16 bg-green-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:bg-green-500/20 transition-colors">
                <Mail className="w-8 h-8 text-green-500" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                E-posta Destek
              </h3>
              <p className="text-slate-400 mb-4">
                Detaylı sorularınız için bize yazın.
              </p>
              <span className="text-green-400 font-medium">
                destek@easystok.com
              </span>
            </a>

            {/* Response Time */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50 text-center">
              <div className="w-16 h-16 bg-green-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-green-500" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                Hızlı Yanıt
              </h3>
              <p className="text-slate-400 mb-4">Ortalama yanıt süremiz</p>
              <span className="text-3xl font-bold text-green-400">
                &lt; 2 saat
              </span>
            </div>
          </div>

          {/* Support Promise */}
          <div className="mt-12 bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-2xl p-8 border border-green-500/20 max-w-3xl mx-auto">
            <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
              <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <Headphones className="w-10 h-10 text-green-400" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white mb-2">
                  Memnuniyet Garantisi
                </h3>
                <p className="text-slate-400">
                  Herhangi bir sorun yaşadığınızda, sorununuz çözülene kadar
                  yanınızda olacağız. İşletme planında 7/24 öncelikli destek ile
                  anında yardım alın.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-3xl p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.1)_1px,transparent_1px)] bg-[size:30px_30px]"></div>
            <div className="relative z-10">
              <h2 className="text-4xl font-bold text-white mb-4">
                Stok Yönetimini Kolaylaştır
              </h2>
              <p className="text-xl text-green-100 mb-8">
                İşletmenize uygun planı seçin ve hemen başlatın.
              </p>
              <button
                onClick={() => navigate("/pricing")}
                className="bg-white text-green-600 px-8 py-4 rounded-xl text-lg font-semibold hover:bg-gray-100 transition-all shadow-lg inline-flex items-center gap-2 group"
              >
                Planları İncele
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-2 rounded-lg">
                  <Package className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white">EasyStok</span>
              </div>
              <p className="text-slate-500 text-sm">
                WhatsApp'tan stok yönetimi. Bu kadar basit.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Ürün</h4>
              <ul className="space-y-2 text-slate-500 text-sm">
                <li>
                  <button
                    onClick={() => scrollToSection("features")}
                    className="hover:text-white transition-colors"
                  >
                    Özellikler
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => scrollToSection("pricing")}
                    className="hover:text-white transition-colors"
                  >
                    Fiyatlandırma
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => scrollToSection("whatsapp")}
                    className="hover:text-white transition-colors"
                  >
                    WhatsApp
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Destek</h4>
              <ul className="space-y-2 text-slate-500 text-sm">
                <li>
                  <button
                    onClick={() => scrollToSection("support")}
                    className="hover:text-white transition-colors"
                  >
                    Yardım Merkezi
                  </button>
                </li>
                <li>
                  <a
                    href="https://wa.me/905XXXXXXXXX"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    WhatsApp Destek
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:destek@easystok.com"
                    className="hover:text-white transition-colors"
                  >
                    destek@easystok.com
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Yasal</h4>
              <ul className="space-y-2 text-slate-500 text-sm">
                <li>
                  <button
                    onClick={() => navigate("/kvkk")}
                    className="hover:text-white transition-colors"
                  >
                    KVKK
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate("/terms")}
                    className="hover:text-white transition-colors"
                  >
                    Kullanım Koşulları
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-8 pt-8 text-center text-slate-500 text-sm">
            <p>&copy; 2025 EasyStok. Tüm hakları saklıdır.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
