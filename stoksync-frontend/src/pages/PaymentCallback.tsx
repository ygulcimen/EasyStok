import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle, XCircle, Loader2, ArrowRight, Package } from 'lucide-react';

type PaymentStatus = 'loading' | 'success' | 'failed' | 'error';

export default function PaymentCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<PaymentStatus>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Get status from query params (set by backend redirect)
    const urlStatus = searchParams.get('status');
    const urlMessage = searchParams.get('message');

    if (urlStatus === 'success') {
      setStatus('success');
      setMessage('Odemeniz basariyla tamamlandi!');
    } else if (urlStatus === 'failed') {
      setStatus('failed');
      setMessage(urlMessage || 'Odeme islenemedi');
    } else if (urlStatus === 'error') {
      setStatus('error');
      setMessage(urlMessage || 'Bir hata olustu');
    } else {
      // No status param - this shouldn't happen with the new flow
      setStatus('error');
      setMessage('Gecersiz odeme durumu');
    }
  }, [searchParams]);

  const handleContinue = () => {
    if (status === 'success') {
      navigate('/dashboard');
    } else {
      navigate('/checkout');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
          <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity w-fit">
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-2 rounded-lg">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white">EasyStok</span>
          </Link>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-800 p-8 text-center">
            {status === 'loading' && (
              <>
                <div className="w-16 h-16 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
                  <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">
                  Odeme Isleniyor
                </h1>
                <p className="text-slate-400">
                  Lutfen bekleyin...
                </p>
              </>
            )}

            {status === 'success' && (
              <>
                <div className="w-16 h-16 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-500" />
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">
                  Odeme Basarili!
                </h1>
                <p className="text-slate-400 mb-6">{message}</p>
                <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 mb-6">
                  <p className="text-sm text-green-400">
                    Aboneliginiz aktif edildi. Artik tum ozelliklere erisebilirsiniz.
                  </p>
                </div>
                <button
                  onClick={handleContinue}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 px-6 rounded-xl font-medium hover:from-green-600 hover:to-emerald-700 transition-all flex items-center justify-center gap-2"
                >
                  Dashboard'a Git
                  <ArrowRight className="w-5 h-5" />
                </button>
              </>
            )}

            {(status === 'failed' || status === 'error') && (
              <>
                <div className="w-16 h-16 mx-auto mb-6 bg-red-500/20 rounded-full flex items-center justify-center">
                  <XCircle className="w-8 h-8 text-red-500" />
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">
                  Odeme Basarisiz
                </h1>
                <p className="text-slate-400 mb-6">{message}</p>
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
                  <p className="text-sm text-red-400">
                    Odemeniz islenemedi. Lutfen kart bilgilerinizi kontrol edip tekrar deneyin.
                  </p>
                </div>
                <button
                  onClick={handleContinue}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 px-6 rounded-xl font-medium hover:from-green-600 hover:to-emerald-700 transition-all"
                >
                  Tekrar Dene
                </button>
              </>
            )}
          </div>

          {/* Support info */}
          <p className="text-center text-sm text-slate-500 mt-6">
            Sorun mu yasiyorsunuz?{' '}
            <a href="mailto:destek@easystok.com.tr" className="text-green-500 hover:text-green-400 transition-colors">
              Bize ulasin
            </a>
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <p className="text-center text-slate-600 text-sm">
            © 2025 EasyStok. Tum haklari saklidir.
          </p>
        </div>
      </footer>
    </div>
  );
}
