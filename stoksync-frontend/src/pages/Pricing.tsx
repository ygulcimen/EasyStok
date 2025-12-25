import { useNavigate } from 'react-router-dom';
import { Package, Check, Zap, Sparkles, ArrowRight } from 'lucide-react';

interface PlanFeature {
  text: string;
  included: boolean;
}

interface Plan {
  id: 'temel' | 'pro';
  name: string;
  price: number;
  description: string;
  icon: typeof Sparkles;
  gradient: string;
  bgGradient: string;
  popular?: boolean;
  features: PlanFeature[];
}

const plans: Plan[] = [
  {
    id: 'temel',
    name: 'Temel',
    price: 149,
    description: 'Instagram saticilari ve kucuk isletmeler icin',
    icon: Sparkles,
    gradient: 'from-slate-400 to-slate-500',
    bgGradient: 'from-slate-500/10 to-slate-600/10',
    features: [
      { text: 'Sinirsiz urun', included: true },
      { text: 'WhatsApp stok yonetimi', included: true },
      { text: 'Dusuk stok uyarilari', included: true },
      { text: 'Temel raporlar', included: true },
      { text: 'Manuel urun ekleme', included: true },
      { text: 'E-posta destegi', included: true },
      { text: 'Platform entegrasyonu', included: false },
      { text: 'Otomatik stok senkronizasyonu', included: false },
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 399,
    description: 'Trendyol ve Hepsiburada saticilari icin',
    icon: Zap,
    gradient: 'from-green-500 via-emerald-500 to-green-600',
    bgGradient: 'from-green-500/10 to-emerald-500/10',
    popular: true,
    features: [
      { text: 'Sinirsiz urun', included: true },
      { text: 'WhatsApp stok yonetimi', included: true },
      { text: 'Dusuk stok uyarilari', included: true },
      { text: 'Detayli raporlar', included: true },
      { text: 'Trendyol entegrasyonu', included: true },
      { text: 'Hepsiburada entegrasyonu', included: true },
      { text: 'Otomatik stok senkronizasyonu', included: true },
      { text: 'Excel disa aktarma', included: true },
      { text: 'Oncelikli destek', included: true },
    ],
  },
];

export default function Pricing() {
  const navigate = useNavigate();

  const handleSelectPlan = (planId: string) => {
    navigate(`/register?plan=${planId}`);
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => navigate('/')}
          >
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-2.5 rounded-xl">
              <Package className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">EasyStok</span>
          </div>
          <button
            onClick={() => navigate('/login')}
            className="text-slate-300 hover:text-white transition-colors font-medium"
          >
            Giriş Yap
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-16 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            İşletmeniz İçin Doğru Planı Seçin
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            Her ölçekteki işletme için esnek fiyatlandırma. İhtiyacınıza uygun planı seçin ve hemen başlayın.
          </p>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="max-w-5xl mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-3 gap-5">
          {plans.map((plan) => {
            const Icon = plan.icon;
            return (
              <div
                key={plan.id}
                className={`relative rounded-xl border ${
                  plan.popular
                    ? 'border-green-500/50 bg-gradient-to-b from-green-500/10 to-transparent'
                    : 'border-slate-800 bg-slate-900/50'
                } p-5 backdrop-blur-sm transition-all hover:border-slate-700 hover:shadow-xl hover:shadow-slate-900/50`}
              >
                {/* Popular Badge */}
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-lg">
                      En Popüler
                    </div>
                  </div>
                )}

                {/* Plan Header */}
                <div className="text-center mb-5">
                  <div className={`inline-flex p-2.5 rounded-lg bg-gradient-to-br ${plan.bgGradient} mb-3`}>
                    <Icon className={`w-6 h-6 bg-gradient-to-r ${plan.gradient} bg-clip-text`} style={{ color: plan.popular ? '#22c55e' : plan.id === 'isletme' ? '#f59e0b' : '#64748b' }} />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
                  <p className="text-slate-400 text-xs">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="text-center mb-5">
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-4xl font-bold text-white">₺{plan.price}</span>
                    <span className="text-slate-400 text-sm">/ay</span>
                  </div>
                  <p className="text-slate-500 text-xs mt-1">KDV dahil</p>
                </div>

                {/* Features */}
                <ul className="space-y-2.5 mb-5">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <div className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
                        feature.included
                          ? 'bg-green-500/20 text-green-500'
                          : 'bg-slate-700/50 text-slate-600'
                      }`}>
                        <Check className="w-2.5 h-2.5" />
                      </div>
                      <span className={`text-sm ${feature.included ? 'text-slate-300' : 'text-slate-600'}`}>
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <button
                  onClick={() => handleSelectPlan(plan.id)}
                  className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 group ${
                    plan.popular
                      ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 shadow-lg shadow-green-500/25'
                      : 'bg-slate-800 text-white hover:bg-slate-700 border border-slate-700'
                  }`}
                >
                  <span>Hemen Başla</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            );
          })}
        </div>

        {/* FAQ or Additional Info */}
        <div className="mt-16 text-center">
          <p className="text-slate-400">
            Sorularınız mı var?{' '}
            <a href="mailto:destek@easystok.com" className="text-green-500 hover:text-green-400 font-medium">
              Bizimle iletişime geçin
            </a>
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-slate-500 text-sm">
            © 2025 EasyStok. Tüm hakları saklıdır.
          </p>
        </div>
      </footer>
    </div>
  );
}
