import ModalWrapper from './ModalWrapper';
import type { MappingFormData } from '../types';
import type { Product, PlatformConnection } from '../../../types';

interface AddMappingModalProps {
  isOpen: boolean;
  product: Product | null;
  platforms: PlatformConnection[];
  formData: MappingFormData;
  onClose: () => void;
  onChange: (data: Partial<MappingFormData>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function AddMappingModal({
  isOpen,
  product,
  platforms,
  formData,
  onClose,
  onChange,
  onSubmit,
}: AddMappingModalProps) {
  if (!product) return null;

  // Filter out platforms already mapped
  const existingPlatformIds = product.mappings.map((m) => m.platformConnectionId);
  const availablePlatforms = platforms.filter(
    (p) => p.isActive && !existingPlatformIds.includes(p.id)
  );

  const selectedPlatform = platforms.find((p) => p.id === formData.platformConnectionId);

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Platform Bağlantısı Ekle"
      headerGradient="from-orange-500 to-orange-600"
      size="md"
    >
      <form onSubmit={onSubmit}>
        <div className="p-6 space-y-4">
          {/* Product Info */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">Ürün</p>
            <p className="font-medium text-gray-900">{product.name}</p>
            <p className="text-sm text-gray-500 mt-1">
              Barkod: {product.barcode || '-'} | SKU: {product.masterSKU || '-'}
            </p>
          </div>

          {availablePlatforms.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">
                Tüm aktif platformlar zaten bu ürüne bağlı veya bağlanabilecek platform yok.
              </p>
            </div>
          ) : (
            <>
              {/* Platform Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Platform <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.platformConnectionId}
                  onChange={(e) =>
                    onChange({ platformConnectionId: parseInt(e.target.value) || 0 })
                  }
                  required
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value={0}>Platform seçin</option>
                  {availablePlatforms.map((platform) => (
                    <option key={platform.id} value={platform.id}>
                      {platform.platformType}
                    </option>
                  ))}
                </select>
              </div>

              {/* Platform Product ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Platform Ürün ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.platformProductId}
                  onChange={(e) => onChange({ platformProductId: e.target.value })}
                  required
                  placeholder={
                    selectedPlatform?.platformType === 'Trendyol'
                      ? 'Trendyol Ürün ID'
                      : selectedPlatform?.platformType === 'Hepsiburada'
                      ? 'Hepsiburada Ürün ID'
                      : 'Platform Ürün ID'
                  }
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Platform Barcode */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Platform Barkod <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.platformBarcode}
                  onChange={(e) => onChange({ platformBarcode: e.target.value })}
                  required
                  placeholder="Platformdaki barkod"
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Bu barkod, platformdaki ürünü tanımlamak için kullanılacak.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            İptal
          </button>
          {availablePlatforms.length > 0 && (
            <button
              type="submit"
              disabled={
                !formData.platformConnectionId ||
                !formData.platformProductId ||
                !formData.platformBarcode
              }
              className="px-6 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Bağlantı Ekle
            </button>
          )}
        </div>
      </form>
    </ModalWrapper>
  );
}
