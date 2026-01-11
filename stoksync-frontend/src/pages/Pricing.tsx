import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Check, Zap, Sparkles, ArrowRight, X, Menu } from 'lucide-react';

interface Plan {
  id: 'temel' | 'pro';
  name: string;
  price: number;
  description: string;
  icon: typeof Sparkles;
  gradient: string;
  bgGradient: string;
  popular?: boolean;
  highlightFeatures: string[];
}

interface ComparisonFeature {
  text: string;
  temel: boolean;
  pro: boolean;
}

const plans: Plan[] = [
  {
    id: 'temel',
    name: 'Temel',
    price: 149,
    description: 'Instagram saticilari ve kucuk isletmeler icin ideal baslangic paketi',
    icon: Sparkles,
    gradient: 'from-slate-400 to-slate-500',
    bgGradient: 'from-slate-500/10 to-slate-600/10',
    highlightFeatures: [
      'Sinirsiz urun ekleme',
      'Telegram ile stok sorgulama',
      'Stok uyari bildirimleri',
      'Temel raporlar',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 399,
    description: 'Trendyol ve Hepsiburada saticilari icin tam entegrasyon',
    icon: Zap,
    gradient: 'from-blue-500 via-cyan-500 to-blue-600',
    bgGradient: 'from-blue-500/10 to-cyan-500/10',
    popular: true,
    highlightFeatures: [
      'Temel paketteki tum ozellikler',
      'Trendyol & Hepsiburada entegrasyonu',
      'Otomatik stok senkronizasyonu',
      'Siparis yonetimi',
      'Oncelikli destek',
    ],
  },
];

const comparisonFeatures: ComparisonFeature[] = [
  { text: 'Sinirsiz urun', temel: true, pro: true },
  { text: 'Telegram stok yonetimi', temel: true, pro: true },
  { text: 'Stok uyarilari', temel: true, pro: true },
  { text: 'Telegram bildirimleri', temel: true, pro: true },
  { text: 'Stok hareketleri takibi', temel: true, pro: true },
  { text: 'Temel raporlar', temel: true, pro: true },
  { text: 'Trendyol entegrasyonu', temel: false, pro: true },
  { text: 'Hepsiburada entegrasyonu', temel: false, pro: true },
  { text: 'Otomatik stok senkronizasyonu', temel: false, pro: true },
  { text: 'Siparis yonetimi', temel: false, pro: true },
  { text: 'Detayli analizler', temel: false, pro: true },
  { text: 'Oncelikli destek', temel: false, pro: true },
];

export default function Pricing() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectPlan = (planId: string) => {
    navigate(`/register?plan=${planId}`);
  };

  const scrollToSection = (id: string) => {
    navigate('/');
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Navigation - Same as Landing */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-lg border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => navigate('/')}
            >
              <div className="bg-gradient-to-br from-blue-500 to-cyan-600 p-2 rounded-lg">
                <Package className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white">EasyStok</span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              <button
                onClick={() => scrollToSection('features')}
                className="text-slate-400 hover:text-white transition-colors text-sm font-medium"
              >
                Ozellikler
              </button>
              <button
                onClick={() => navigate('/pricing')}
                className="text-white transition-colors text-sm font-medium"
              >
                Fiyatlandirma
              </button>
              <button
                onClick={() => scrollToSection('telegram')}
                className="text-slate-400 hover:text-white transition-colors text-sm font-medium"
              >
                Telegram
              </button>
              <button
                onClick={() => scrollToSection('support')}
                className="text-slate-400 hover:text-white transition-colors text-sm font-medium"
              >
                Destek
              </button>
            </div>

            {/* Auth Buttons */}
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => navigate('/login')}
                className="text-slate-300 hover:text-white px-4 py-2 text-sm font-medium transition-colors"
              >
                Giris Yap
              </button>
              <button
                onClick={() => navigate('/register')}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all"
              >
                Hemen Basla
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden text-slate-400 hover:text-white"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 border-t border-slate-800">
            <div className="px-4 py-4 space-y-3">
              <button
                onClick={() => scrollToSection('features')}
                className="block w-full text-left text-slate-300 hover:text-white py-2 text-sm font-medium"
              >
                Ozellikler
              </button>
              <button
                onClick={() => {
                  navigate('/pricing');
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-left text-white py-2 text-sm font-medium"
              >
                Fiyatlandirma
              </button>
              <button
                onClick={() => scrollToSection('telegram')}
                className="block w-full text-left text-slate-300 hover:text-white py-2 text-sm font-medium"
              >
                Telegram
              </button>
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <button
                  onClick={() => navigate('/login')}
                  className="block w-full text-center text-slate-300 hover:text-white py-2 text-sm font-medium"
                >
                  Giris Yap
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="block w-full bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg text-sm font-medium"
                >
                  Hemen Basla
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-16 relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-500/20 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/15 rounded-full blur-[100px]"></div>
        </div>

        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:60px_60px]"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Isletmeniz Icin Dogru Plani Secin
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            Hemen baslayin, stoklarinizi kontrol altina alin.
          </p>
        </div>
      </section>

      {/* Pricing Cards - 2 Column Layout */}
      <section className="pb-20 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8">
            {plans.map((plan) => {
              const Icon = plan.icon;
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-2xl border ${
                    plan.popular
                      ? 'border-blue-500/50 bg-gradient-to-b from-blue-500/10 to-transparent md:scale-105'
                      : 'border-slate-800 bg-slate-900/50'
                  } p-8 backdrop-blur-sm transition-all hover:border-slate-700 hover:shadow-xl hover:shadow-slate-900/50`}
                >
                  {/* Popular Badge */}
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                      <div className="bg-gradient-to-r from-blue-500 to-cyan-600 text-white text-sm font-semibold px-4 py-1.5 rounded-full shadow-lg">
                        En Populer
                      </div>
                    </div>
                  )}

                  {/* Plan Header */}
                  <div className="text-center mb-6 pt-2">
                    <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${plan.bgGradient} mb-4`}>
                      <Icon className="w-8 h-8" style={{ color: plan.popular ? '#22c55e' : '#64748b' }} />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">{plan.name}</h3>
                    <p className="text-slate-400 text-sm">{plan.description}</p>
                  </div>

                  {/* Price */}
                  <div className="text-center mb-8">
                    <div className="flex items-baseline justify-center gap-1">
                      <span className="text-5xl font-bold text-white">{plan.price}</span>
                      <span className="text-2xl text-white">TL</span>
                      <span className="text-slate-400 text-lg">/ay</span>
                    </div>
                    <p className="text-slate-500 text-sm mt-2">KDV dahil</p>
                  </div>

                  {/* Highlight Features */}
                  <ul className="space-y-3 mb-8">
                    {plan.highlightFeatures.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-3">
                        <div className="w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                          <Check className="w-3 h-3 text-blue-500" />
                        </div>
                        <span className="text-slate-300">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA Button */}
                  <button
                    onClick={() => handleSelectPlan(plan.id)}
                    className={`w-full py-4 px-6 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 group ${
                      plan.popular
                        ? 'bg-gradient-to-r from-blue-500 to-cyan-600 text-white hover:from-blue-600 hover:to-cyan-700 shadow-lg shadow-blue-500/25'
                        : 'bg-slate-800 text-white hover:bg-slate-700 border border-slate-700'
                    }`}
                  >
                    <span>Hemen Basla</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-white text-center mb-8">Detayli Karsilastirma</h2>
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden">
            {/* Table Header */}
            <div className="grid grid-cols-3 bg-slate-800/50 p-4 border-b border-slate-700">
              <div className="text-slate-400 font-medium">Ozellik</div>
              <div className="text-center text-white font-semibold">Temel</div>
              <div className="text-center text-blue-400 font-semibold">Pro</div>
            </div>

            {/* Table Rows */}
            {comparisonFeatures.map((feature, idx) => (
              <div
                key={idx}
                className={`grid grid-cols-3 p-4 ${idx !== comparisonFeatures.length - 1 ? 'border-b border-slate-800' : ''}`}
              >
                <div className="text-slate-300 text-sm md:text-base">{feature.text}</div>
                <div className="flex justify-center">
                  {feature.temel ? (
                    <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center">
                      <Check className="w-4 h-4 text-blue-500" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-slate-700/50 flex items-center justify-center">
                      <X className="w-4 h-4 text-slate-500" />
                    </div>
                  )}
                </div>
                <div className="flex justify-center">
                  {feature.pro ? (
                    <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center">
                      <Check className="w-4 h-4 text-blue-500" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-slate-700/50 flex items-center justify-center">
                      <X className="w-4 h-4 text-slate-500" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-white text-center mb-8">Sikca Sorulan Sorular</h2>
          <div className="space-y-4">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6">
              <h3 className="text-white font-semibold mb-2">Odeme yaptiktan sonra ne oluyor?</h3>
              <p className="text-slate-400">Odemeniz onaylandiktan sonra hesabiniz aninda aktif olur ve tum ozellikleri kullanmaya baslayabilirsiniz.</p>
            </div>
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6">
              <h3 className="text-white font-semibold mb-2">Plan degisikligi yapabilir miyim?</h3>
              <p className="text-slate-400">Evet, istediginiz zaman Temel'den Pro'ya yukseltme yapabilirsiniz. Fark uzerinden odeme alinir.</p>
            </div>
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6">
              <h3 className="text-white font-semibold mb-2">Odeme yontemleri nelerdir?</h3>
              <p className="text-slate-400">Kredi karti ve banka karti ile guvenli odeme yapabilirsiniz. Odemeler Iyzico altyapisi uzerinden islenir.</p>
            </div>
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6">
              <h3 className="text-white font-semibold mb-2">Iptal edebilir miyim?</h3>
              <p className="text-slate-400">Evet, istediginiz zaman aboneliginizi iptal edebilirsiniz. Mevcut donem sonuna kadar hizmet almaya devam edersiniz.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="pb-12">
        <div className="text-center">
          <p className="text-slate-400">
            Sorulariniz mi var?{' '}
            <a href="mailto:destek@easystok.com" className="text-blue-500 hover:text-blue-400 font-medium">
              Bizimle iletisime gecin
            </a>
          </p>
        </div>
      </section>

      {/* Footer - Same as Landing */}
      <footer className="bg-slate-900 border-t border-slate-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-gradient-to-br from-blue-500 to-cyan-600 p-2 rounded-lg">
                  <Package className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white">EasyStok</span>
              </div>
              <p className="text-slate-500 text-sm">
                Telegram'dan stok yonetimi. Bu kadar basit.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Urun</h4>
              <ul className="space-y-2 text-slate-500 text-sm">
                <li>
                  <button
                    onClick={() => scrollToSection('features')}
                    className="hover:text-white transition-colors"
                  >
                    Ozellikler
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/pricing')}
                    className="hover:text-white transition-colors"
                  >
                    Fiyatlandirma
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => scrollToSection('telegram')}
                    className="hover:text-white transition-colors"
                  >
                    Telegram
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Destek</h4>
              <ul className="space-y-2 text-slate-500 text-sm">
                <li>
                  <button
                    onClick={() => scrollToSection('support')}
                    className="hover:text-white transition-colors"
                  >
                    Yardim Merkezi
                  </button>
                </li>
                <li>
                  <a
                    href="https://t.me/EasyStokDestek"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    Telegram Destek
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
                    onClick={() => navigate('/kvkk')}
                    className="hover:text-white transition-colors"
                  >
                    KVKK
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/terms')}
                    className="hover:text-white transition-colors"
                  >
                    Kullanim Kosullari
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-8 pt-8 text-center text-slate-500 text-sm">
            <p>&copy; 2025 EasyStok. Tum haklari saklidir.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
