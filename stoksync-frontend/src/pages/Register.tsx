import { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { authAPI } from '../services/api';
import { Package, User, Mail, Lock, Building, Phone, ArrowRight, Check, Send, Zap, Sparkles, CheckCircle } from 'lucide-react';
import LegalModal from '../components/ui/LegalModal';

const planDetails: Record<string, { name: string; price: number; icon: typeof Sparkles; gradient: string }> = {
  'temel': { name: 'Temel', price: 149, icon: Sparkles, gradient: 'from-slate-400 to-slate-500' },
  'pro': { name: 'Pro', price: 399, icon: Zap, gradient: 'from-blue-500 to-cyan-600' },
};

export default function Register() {
  const [searchParams] = useSearchParams();
  const selectedPlanParam = (searchParams.get('plan') || 'temel').toLowerCase();
  const [selectedPlan, setSelectedPlan] = useState(selectedPlanParam);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    companyName: '',
    phoneNumber: '',
    kvkkConsent: false,
    termsConsent: false,
    marketingConsent: false,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [modalType, setModalType] = useState<'kvkk' | 'terms' | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (selectedPlanParam && planDetails[selectedPlanParam]) {
      setSelectedPlan(selectedPlanParam);
    }
  }, [selectedPlanParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authAPI.register({
        ...formData,
        planType: selectedPlan,
      });
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response));
      // Show email verification message
      setRegisteredEmail(formData.email);
      setRegistrationSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Kayit basarisiz. Lutfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  const currentPlan = planDetails[selectedPlan] || planDetails['temel'];
  const PlanIcon = currentPlan.icon;

  // Show success message after registration
  if (registrationSuccess) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-8">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl"></div>
        </div>

        <div className="relative z-10 w-full max-w-md">
          {/* Logo - Clickable */}
          <Link to="/" className="flex items-center justify-center gap-3 mb-12 hover:opacity-80 transition-opacity">
            <div className="bg-gradient-to-br from-blue-500 to-cyan-600 p-3 rounded-xl">
              <Package className="w-8 h-8 text-white" />
            </div>
            <span className="text-3xl font-bold text-white">EasyStok</span>
          </Link>

          {/* Success Card */}
          <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-800 rounded-2xl p-8 text-center">
            <div className="w-20 h-20 mx-auto mb-6 bg-blue-500/20 rounded-full flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-blue-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Kayit Basarili!</h2>
            <p className="text-slate-400 mb-6">
              <span className="text-blue-400 font-medium">{registeredEmail}</span> adresine bir dogrulama e-postasi gonderdik.
            </p>
            <div className="bg-slate-800/50 rounded-xl p-4 mb-6">
              <div className="flex items-center gap-3 text-left">
                <Mail className="w-6 h-6 text-blue-500 flex-shrink-0" />
                <div>
                  <p className="text-white font-medium text-sm">E-postanizi kontrol edin</p>
                  <p className="text-slate-400 text-xs">Spam klasorunu de kontrol etmeyi unutmayin</p>
                </div>
              </div>
            </div>
            <p className="text-slate-500 text-sm mb-6">
              E-postayi dogruladiktan sonra odeme sayfasina yonlendirileceksiniz.
            </p>
            <div className="space-y-3">
              <Link
                to="/login"
                className="block w-full bg-gradient-to-r from-blue-500 to-cyan-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-blue-600 hover:to-cyan-700 transition-all"
              >
                Giris Yap
              </Link>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-slate-600 text-sm mt-8">
            © 2025 EasyStok. Tum haklari saklidir.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl"></div>
        </div>

        {/* Grid pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:50px_50px]"></div>

        <div className="relative z-10 flex flex-col justify-center px-16">
          {/* Logo - Clickable */}
          <Link to="/" className="flex items-center gap-3 mb-12 hover:opacity-80 transition-opacity">
            <div className="bg-gradient-to-br from-blue-500 to-cyan-600 p-3 rounded-xl">
              <Package className="w-8 h-8 text-white" />
            </div>
            <span className="text-3xl font-bold text-white">EasyStok</span>
          </Link>

          {/* Headline */}
          <h1 className="text-4xl font-bold text-white mb-6 leading-tight">
            Stok Yonetiminde
            <br />
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Yeni Nesil
            </span>
          </h1>

          <p className="text-slate-400 text-lg mb-10 leading-relaxed">
            Hemen baslayin ve isletmenizi buyutun.
          </p>

          {/* Benefits */}
          <div className="space-y-4 mb-10">
            {[
              'Telegram\'dan stok yonetimi',
              'Trendyol & Hepsiburada entegrasyonu',
              'Akilli stok uyarilari',
              'Detayli raporlar',
            ].map((benefit, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <Check className="w-3 h-3 text-blue-500" />
                </div>
                <span className="text-slate-300">{benefit}</span>
              </div>
            ))}
          </div>

          {/* Telegram Demo */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/50 max-w-sm">
            <div className="flex items-center gap-2 mb-3">
              <Send className="w-4 h-4 text-blue-500" />
              <span className="text-slate-400 text-sm">Telegram ile hemen basla</span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-end">
                <div className="bg-blue-600 text-white px-3 py-1.5 rounded-xl rounded-tr-md text-sm">
                  /stok URUN-001
                </div>
              </div>
              <div className="flex justify-start">
                <div className="bg-slate-700 text-white px-3 py-1.5 rounded-xl rounded-tl-md text-sm">
                  Stok: 45 adet
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Register Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-md py-8">
          {/* Mobile Logo - Clickable */}
          <Link to="/" className="lg:hidden flex items-center justify-center gap-3 mb-8 hover:opacity-80 transition-opacity">
            <div className="bg-gradient-to-br from-blue-500 to-cyan-600 p-3 rounded-xl">
              <Package className="w-8 h-8 text-white" />
            </div>
            <span className="text-3xl font-bold text-white">EasyStok</span>
          </Link>

          {/* Form Header */}
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-white mb-2">Hesap Olusturun</h2>
            <p className="text-slate-400">Secilen plan ile hemen baslayin</p>
          </div>

          {/* Selected Plan Display */}
          <div className={`mb-6 p-4 rounded-xl border border-slate-700 bg-gradient-to-r ${currentPlan.gradient} bg-opacity-10`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg bg-gradient-to-r ${currentPlan.gradient}`}>
                  <PlanIcon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-white font-semibold">{currentPlan.name} Plan</p>
                  <p className="text-slate-400 text-sm">₺{currentPlan.price}/ay</p>
                </div>
              </div>
              <Link
                to="/pricing"
                className="text-sm text-blue-500 hover:text-blue-400 font-medium"
              >
                Degistir
              </Link>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl mb-6">
              <p className="font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Ad</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="w-full pl-10 pr-3 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Soyad</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="w-full pl-10 pr-3 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm"
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">E-posta Adresi</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-slate-500" />
                </div>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-10 pr-3 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm"
                  placeholder="ornek@email.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Sifre</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-slate-500" />
                </div>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-3 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm"
                  placeholder="En az 6 karakter"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Telefon <span className="text-slate-500 font-normal">(Opsiyonel)</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Phone className="h-4 w-4 text-slate-500" />
                </div>
                <input
                  type="tel"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  className="w-full pl-10 pr-3 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm"
                  placeholder="+90 5XX XXX XX XX"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Sirket Adi <span className="text-slate-500 font-normal">(Opsiyonel)</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Building className="h-4 w-4 text-slate-500" />
                </div>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  className="w-full pl-10 pr-3 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm"
                />
              </div>
            </div>

            {/* KVKK Consent Checkboxes */}
            <div className="space-y-3 pt-3 border-t border-slate-800">
              <div className="flex items-start">
                <input
                  type="checkbox"
                  name="kvkkConsent"
                  checked={formData.kvkkConsent}
                  onChange={handleChange}
                  required
                  className="mt-1 w-4 h-4 text-blue-500 bg-slate-800 border-slate-600 rounded focus:ring-blue-500 focus:ring-offset-slate-900"
                />
                <label className="ml-3 text-sm text-slate-400">
                  <button
                    type="button"
                    onClick={() => setModalType('kvkk')}
                    className="font-medium text-blue-500 hover:text-blue-400"
                  >
                    KVKK Aydinlatma Metni
                  </button>'ni okudum ve kabul ediyorum.
                  <span className="text-red-400 ml-1">*</span>
                </label>
              </div>

              <div className="flex items-start">
                <input
                  type="checkbox"
                  name="termsConsent"
                  checked={formData.termsConsent}
                  onChange={handleChange}
                  required
                  className="mt-1 w-4 h-4 text-blue-500 bg-slate-800 border-slate-600 rounded focus:ring-blue-500 focus:ring-offset-slate-900"
                />
                <label className="ml-3 text-sm text-slate-400">
                  <button
                    type="button"
                    onClick={() => setModalType('terms')}
                    className="font-medium text-blue-500 hover:text-blue-400"
                  >
                    Kullanim Kosullari
                  </button>'ni okudum ve kabul ediyorum.
                  <span className="text-red-400 ml-1">*</span>
                </label>
              </div>

              <div className="flex items-start">
                <input
                  type="checkbox"
                  name="marketingConsent"
                  checked={formData.marketingConsent}
                  onChange={handleChange}
                  className="mt-1 w-4 h-4 text-blue-500 bg-slate-800 border-slate-600 rounded focus:ring-blue-500 focus:ring-offset-slate-900"
                />
                <label className="ml-3 text-sm text-slate-400">
                  Kampanya ve duyurulardan haberdar olmak istiyorum.
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !formData.kvkkConsent || !formData.termsConsent}
              className="w-full bg-gradient-to-r from-blue-500 to-cyan-600 text-white py-3.5 px-6 rounded-xl font-semibold hover:from-blue-600 hover:to-cyan-700 focus:ring-4 focus:ring-blue-500/30 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20 flex items-center justify-center space-x-2 group"
            >
              <span>{loading ? 'Kayit yapiliyor...' : `${currentPlan.name} Plan ile Basla`}</span>
              {!loading && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-slate-400">
              Zaten hesabiniz var mi?{' '}
              <Link to="/login" className="text-blue-500 font-semibold hover:text-blue-400 transition-colors">
                Giris Yap
              </Link>
            </p>
          </div>

          <div className="mt-4 text-center">
            <Link
              to="/pricing"
              className="text-slate-500 hover:text-slate-400 text-sm transition-colors"
            >
              ← Fiyatlandirma Sayfasina Don
            </Link>
          </div>

          <p className="text-center text-slate-600 text-sm mt-8">
            © 2025 EasyStok. Tum haklari saklidir.
          </p>
        </div>
      </div>

      {/* Legal Modals */}
      <LegalModal
        isOpen={modalType !== null}
        onClose={() => setModalType(null)}
        type={modalType || 'kvkk'}
      />
    </div>
  );
}
