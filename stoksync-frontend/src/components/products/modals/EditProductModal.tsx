import ModalWrapper from './ModalWrapper';
import type { EditProductFormData } from '../types';
import type { Product } from '../../../types';

interface EditProductModalProps {
  isOpen: boolean;
  product: Product | null;
  formData: EditProductFormData;
  onClose: () => void;
  onChange: (data: Partial<EditProductFormData>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function EditProductModal({
  isOpen,
  product,
  formData,
  onClose,
  onChange,
  onSubmit,
}: EditProductModalProps) {
  if (!product) return null;

  const sellable = Math.max(formData.masterStock - formData.safetyStock, 0);

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Ürünü Düzenle"
      headerGradient="from-blue-500 to-blue-600"
      size="md"
    >
      <form onSubmit={onSubmit}>
        <div className="p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ürün Adı <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => onChange({ name: e.target.value })}
              required
              placeholder="Ürün adını girin"
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Barcode */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Barkod</label>
            <input
              type="text"
              value={formData.barcode}
              onChange={(e) => onChange({ barcode: e.target.value })}
              placeholder="8690123456789"
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Stock Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ana Stok
              </label>
              <input
                type="number"
                value={formData.masterStock}
                onChange={(e) => onChange({ masterStock: parseInt(e.target.value) || 0 })}
                min={0}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Güvenlik Stok
              </label>
              <input
                type="number"
                value={formData.safetyStock}
                onChange={(e) => onChange({ safetyStock: parseInt(e.target.value) || 0 })}
                min={0}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Sellable Preview */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Satılabilir Stok</span>
              <span
                className={`text-lg font-semibold ${
                  sellable === 0
                    ? 'text-red-600'
                    : sellable <= formData.safetyStock
                    ? 'text-orange-600'
                    : 'text-green-600'
                }`}
              >
                {sellable}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Ana Stok ({formData.masterStock}) - Güvenlik Stok ({formData.safetyStock})
            </p>
          </div>

          {/* Platform Mappings Info */}
          {product.mappings.length > 0 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Not:</strong> Bu ürün {product.mappings.length} platforma bağlı. Stok
                değişiklikleri otomatik olarak bu platformlara senkronize edilecek.
              </p>
            </div>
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
          <button
            type="submit"
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Kaydet
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
}
