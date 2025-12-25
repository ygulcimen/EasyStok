import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { paymentAPI } from '../services/api';
import { CreditCard, Shield, Lock, AlertCircle, Loader2, CheckCircle, Package, Sparkles, Zap, Crown } from 'lucide-react';

const planDetails: Record<string, { name: string; price: number; icon: typeof Sparkles; gradient: string; features: string[] }> = {
  temel: {
    name: 'Temel',
    price: 299,
    icon: Sparkles,
    gradient: 'from-slate-400 to-slate-500',
    features: [
      '1 Pazaryeri Entegrasyonu',
      '100 Ürün',
      'Temel Stok Senkronizasyonu',
      'Email Destek',
    ],
  },
  pro: {
    name: 'Pro',
    price: 499,
    icon: Zap,
    gradient: 'from-purple-500 to-indigo-500',
    features: [
      '2 Pazaryeri (Trendyol + Hepsiburada)',
      '1,000 Ürün',
      'Gelişmiş Stok Yönetimi',
      'Sipariş Yönetimi',
      'WhatsApp Bildirimleri',
      'Öncelikli Destek',
    ],
  },
  isletme: {
    name: 'İşletme',
    price: 749,
    icon: Crown,
    gradient: 'from-amber-400 to-orange-500',
    features: [
      'Sınırsız Pazaryeri',
      'Sınırsız Ürün',
      'Tüm Pro Özellikleri',
      'Çoklu Kullanıcı',
      'API Erişimi',
      '7/24 Destek',
    ],
  },
};

export default function Checkout() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const urlPlanType = searchParams.get('plan');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkoutFormContent, setCheckoutFormContent] = useState<string | null>(null);
  const [planType, setPlanType] = useState<string>('temel');
  const checkoutContainerRef = useRef<HTMLDivElement>(null);

  const plan = planDetails[planType] || planDetails.temel;
  const PlanIcon = plan.icon;

  useEffect(() => {
    const initializePayment = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = localStorage.getItem('token');
        if (!token) {
          navigate(`/register?plan=${urlPlanType || 'temel'}`);
          return;
        }

        const subscriptionStatus = await paymentAPI.getSubscriptionStatus();

        if (subscriptionStatus.status === 'Active') {
          navigate('/dashboard');
          return;
        }

        const effectivePlanType = subscriptionStatus.planType?.toLowerCase() || urlPlanType || 'temel';
        setPlanType(effectivePlanType);

        const result = await paymentAPI.initializeCheckout(effectivePlanType);

        if (result.success && result.checkoutFormContent) {
          setCheckoutFormContent(result.checkoutFormContent);
        } else {
          setError(result.errorMessage || 'Ödeme formu yüklenirken bir hata oluştu');
        }
      } catch (err: any) {
        console.error('Payment initialization error:', err);
        setError(err.response?.data?.errorMessage || 'Ödeme başlatılamadı. Lütfen tekrar deneyin.');
      } finally {
        setLoading(false);
      }
    };

    initializePayment();
  }, [urlPlanType, navigate]);

  useEffect(() => {
    if (checkoutFormContent && checkoutContainerRef.current) {
      checkoutContainerRef.current.innerHTML = '';

      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = checkoutFormContent;

      const scripts = tempDiv.getElementsByTagName('script');
      const scriptContents: string[] = [];

      for (let i = 0; i < scripts.length; i++) {
        scriptContents.push(scripts[i].innerHTML);
      }

      while (scripts.length > 0) {
        scripts[0].parentNode?.removeChild(scripts[0]);
      }

      checkoutContainerRef.current.innerHTML = tempDiv.innerHTML;

      scriptContents.forEach((scriptContent) => {
        if (scriptContent.trim()) {
          const script = document.createElement('script');
          script.text = scriptContent;
          document.body.appendChild(script);
        }
      });
    }
  }, [checkoutFormContent]);

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-800 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-2 rounded-lg">
                <Package className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white">EasyStok</span>
            </Link>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Lock className="w-4 h-4 text-green-500" />
              <span>Güvenli Ödeme</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid lg:grid-cols-5 gap-8">
          {/* Left - Order Summary (2 columns) */}
          <div className="lg:col-span-2 order-2 lg:order-1">
            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-800 p-6 sticky top-24">
              <h2 className="text-lg font-bold text-white mb-4">Sipariş Özeti</h2>

              {/* Selected Plan */}
              <div className={`p-4 rounded-xl border border-slate-700 bg-slate-800/50 mb-4`}>
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-gradient-to-r ${plan.gradient}`}>
                      <PlanIcon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{plan.name} Plan</h3>
                      <p className="text-xs text-slate-400">Aylık Abonelik</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-white">₺{plan.price}</p>
                    <p className="text-xs text-slate-400">/ay</p>
                  </div>
                </div>

                <div className="border-t border-slate-700 pt-3">
                  <ul className="space-y-1.5">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-2 text-sm text-slate-300">
                        <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Price breakdown */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Ara Toplam</span>
                  <span className="text-white">₺{plan.price}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">KDV (%20)</span>
                  <span className="text-white">₺{(plan.price * 0.2).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-base font-bold pt-2 border-t border-slate-700">
                  <span className="text-white">Toplam</span>
                  <span className="text-green-500">₺{(plan.price * 1.2).toFixed(2)}</span>
                </div>
              </div>

              {/* Trust badges */}
              <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-slate-700">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Shield className="w-4 h-4 text-green-500" />
                  <span>SSL</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Lock className="w-4 h-4 text-green-500" />
                  <span>Güvenli</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <CreditCard className="w-4 h-4 text-green-500" />
                  <span>iyzico</span>
                </div>
              </div>

              {/* Info text */}
              <p className="text-xs text-slate-500 mt-4 text-center">
                Aboneliğiniz her ay otomatik yenilenir.
                İstediğiniz zaman iptal edebilirsiniz.
              </p>
            </div>
          </div>

          {/* Right - Payment Form (3 columns) */}
          <div className="lg:col-span-3 order-1 lg:order-2">
            {/* Form Header */}
            <div className="mb-4">
              <div className="flex items-center gap-3 mb-1">
                <div className="p-2 rounded-lg bg-green-500/20">
                  <CreditCard className="w-5 h-5 text-green-500" />
                </div>
                <h2 className="text-xl font-bold text-white">Ödeme Bilgileri</h2>
              </div>
              <p className="text-slate-400 text-sm">Kart bilgilerinizi güvenle giriniz</p>
            </div>

            {/* Mobile Order Summary */}
            <div className="lg:hidden mb-4 p-4 rounded-xl border border-slate-700 bg-slate-800/50">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-gradient-to-r ${plan.gradient}`}>
                    <PlanIcon className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-white font-semibold">{plan.name} Plan</p>
                    <p className="text-slate-400 text-sm">Aylık</p>
                  </div>
                </div>
                <p className="text-lg font-bold text-green-500">₺{(plan.price * 1.2).toFixed(2)}</p>
              </div>
            </div>

            {/* Payment Form Container */}
            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-800 p-4 sm:p-6">
              {loading && (
                <div className="flex flex-col items-center justify-center py-16">
                  <Loader2 className="w-10 h-10 text-green-500 animate-spin mb-4" />
                  <p className="text-slate-300">Ödeme formu yükleniyor...</p>
                  <p className="text-slate-500 text-sm mt-2">Lütfen bekleyiniz...</p>
                </div>
              )}

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-red-400">Hata Oluştu</p>
                      <p className="text-sm text-red-300/80 mt-1">{error}</p>
                      <button
                        onClick={() => window.location.reload()}
                        className="mt-3 text-sm font-medium text-red-400 hover:text-red-300 transition-colors"
                      >
                        Tekrar Dene →
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* iyzico checkout form container */}
              <div ref={checkoutContainerRef} id="iyzipay-checkout-form" className="iyzico-form-container" />

              {!loading && !error && !checkoutFormContent && (
                <div className="text-center py-12">
                  <p className="text-slate-400">Ödeme formu yüklenemedi.</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="mt-3 text-green-500 hover:text-green-400 font-medium"
                  >
                    Sayfayı Yenile
                  </button>
                </div>
              )}
            </div>

            {/* Security note */}
            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Lock className="w-3.5 h-3.5" />
              <span>Ödeme bilgileriniz iyzico tarafından güvenle işlenmektedir</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <p className="text-center text-slate-600 text-sm">
            © 2025 EasyStok. Tüm hakları saklıdır.
          </p>
        </div>
      </footer>

      {/* Custom styles for iyzico form */}
      <style>{`
        .iyzico-form-container iframe {
          border-radius: 12px !important;
          min-height: 400px;
        }
        #iyzipay-checkout-form {
          min-height: 200px;
        }
        #iyzipay-checkout-form > div {
          background: transparent !important;
        }
      `}</style>
    </div>
  );
}
