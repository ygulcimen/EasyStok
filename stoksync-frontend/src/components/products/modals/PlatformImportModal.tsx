import { useNavigate } from 'react-router-dom';
import { Store, AlertCircle, ChevronRight, RefreshCw } from 'lucide-react';
import ModalWrapper from './ModalWrapper';
import type { PlatformConnection } from '../../../types';

interface PlatformImportModalProps {
  isOpen: boolean;
  platforms: PlatformConnection[];
  hasTrendyolProducts: boolean;
  hasHepsiburadaProducts: boolean;
  onClose: () => void;
  onTrendyolImport: () => void;
  onHepsiburadaImport: () => void;
  onTrendyolResync?: () => void;
  onHepsiburadaResync?: () => void;
}

export default function PlatformImportModal({
  isOpen,
  platforms,
  hasTrendyolProducts,
  hasHepsiburadaProducts,
  onClose,
  onTrendyolImport,
  onHepsiburadaImport,
  onTrendyolResync,
  onHepsiburadaResync,
}: PlatformImportModalProps) {
  const navigate = useNavigate();

  const trendyolConnection = platforms.find(
    (p) => p.platformType === 'Trendyol' && p.isActive
  );
  const hepsiburadaConnection = platforms.find(
    (p) => p.platformType === 'Hepsiburada' && p.isActive
  );

  const hasAnyConnection = trendyolConnection || hepsiburadaConnection;

  const handleNavigateToPlatforms = () => {
    onClose();
    navigate('/platforms');
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Platformdan Ürün Çek"
      headerGradient="from-orange-500 to-orange-600"
      size="md"
    >
      <div className="p-6">
        {!hasAnyConnection ? (
          // No platforms connected
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Platform Bağlantısı Yok
            </h3>
            <p className="text-gray-500 mb-6 max-w-sm mx-auto">
              Ürün çekebilmek için önce bir e-ticaret platformuna bağlanmanız gerekiyor.
            </p>
            <button
              onClick={handleNavigateToPlatforms}
              className="px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-medium"
            >
              Platform Bağla
            </button>
          </div>
        ) : (
          // Show connected platforms
          <div className="space-y-3">
            {/* Trendyol */}
            <div
              className={`w-full p-4 rounded-xl border-2 transition-all ${
                trendyolConnection
                  ? 'border-orange-200 bg-orange-50'
                  : 'border-gray-200 bg-gray-50 opacity-50'
              }`}
            >
              <div className="flex items-center gap-4 mb-3">
                <div
                  className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                    trendyolConnection ? 'bg-orange-500' : 'bg-gray-400'
                  }`}
                >
                  <Store className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900">Trendyol</p>
                  <p className={`text-sm ${trendyolConnection ? 'text-green-600' : 'text-gray-500'}`}>
                    {trendyolConnection ? 'Bağlı' : 'Bağlı Değil'}
                  </p>
                </div>
              </div>
              {trendyolConnection && (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      onClose();
                      onTrendyolImport();
                    }}
                    disabled={hasTrendyolProducts}
                    className={`flex-1 py-2.5 px-4 rounded-lg transition-colors font-medium text-sm flex items-center justify-center gap-2 ${
                      hasTrendyolProducts
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-orange-500 text-white hover:bg-orange-600'
                    }`}
                    title={hasTrendyolProducts ? 'Ürünler zaten içe aktarıldı. Tekrar senkronize etmeyi deneyin.' : undefined}
                  >
                    <ChevronRight className="w-4 h-4" />
                    {hasTrendyolProducts ? 'Zaten İçe Aktarıldı' : 'Ürünleri Çek'}
                  </button>
                  {onTrendyolResync && hasTrendyolProducts && (
                    <button
                      onClick={() => {
                        onClose();
                        onTrendyolResync();
                      }}
                      className="py-2.5 px-4 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-medium text-sm flex items-center gap-2"
                      title="Mevcut eşleşmeleri kaldırır ve barkod ile yeniden eşleştirir"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Tekrar Senkronize Et
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Hepsiburada */}
            <div
              className={`w-full p-4 rounded-xl border-2 transition-all ${
                hepsiburadaConnection
                  ? 'border-purple-200 bg-purple-50'
                  : 'border-gray-200 bg-gray-50 opacity-50'
              }`}
            >
              <div className="flex items-center gap-4 mb-3">
                <div
                  className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                    hepsiburadaConnection ? 'bg-purple-500' : 'bg-gray-400'
                  }`}
                >
                  <Store className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900">Hepsiburada</p>
                  <p className={`text-sm ${hepsiburadaConnection ? 'text-green-600' : 'text-gray-500'}`}>
                    {hepsiburadaConnection ? 'Bağlı' : 'Bağlı Değil'}
                  </p>
                </div>
              </div>
              {hepsiburadaConnection && (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      onClose();
                      onHepsiburadaImport();
                    }}
                    disabled={hasHepsiburadaProducts}
                    className={`flex-1 py-2.5 px-4 rounded-lg transition-colors font-medium text-sm flex items-center justify-center gap-2 ${
                      hasHepsiburadaProducts
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-purple-500 text-white hover:bg-purple-600'
                    }`}
                    title={hasHepsiburadaProducts ? 'Ürünler zaten içe aktarıldı. Tekrar senkronize etmeyi deneyin.' : undefined}
                  >
                    <ChevronRight className="w-4 h-4" />
                    {hasHepsiburadaProducts ? 'Zaten İçe Aktarıldı' : 'Ürünleri Çek'}
                  </button>
                  {onHepsiburadaResync && hasHepsiburadaProducts && (
                    <button
                      onClick={() => {
                        onClose();
                        onHepsiburadaResync();
                      }}
                      className="py-2.5 px-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors font-medium text-sm flex items-center gap-2"
                      title="Mevcut eşleşmeleri kaldırır ve barkod ile yeniden eşleştirir"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Tekrar Senkronize Et
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Tip */}
            <p className="text-sm text-gray-500 text-center mt-4">
              Daha fazla platform eklemek için{' '}
              <button
                onClick={handleNavigateToPlatforms}
                className="text-orange-600 hover:underline font-medium"
              >
                Platformlar
              </button>{' '}
              sayfasını ziyaret edin.
            </p>
          </div>
        )}
      </div>
    </ModalWrapper>
  );
}
