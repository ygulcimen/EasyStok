import ModalWrapper from './ModalWrapper';
import type { CreateProductFormData } from '../types';

interface CreateProductModalProps {
  isOpen: boolean;
  formData: CreateProductFormData;
  onClose: () => void;
  onChange: (data: Partial<CreateProductFormData>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function CreateProductModal({
  isOpen,
  formData,
  onClose,
  onChange,
  onSubmit,
}: CreateProductModalProps) {
  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Yeni Ürün Ekle"
      headerGradient="from-green-500 to-green-600"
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
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* Barcode */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Barkod <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.barcode}
              onChange={(e) => onChange({ barcode: e.target.value })}
              required
              placeholder="8690123456789"
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* SKU */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SKU</label>
            <input
              type="text"
              value={formData.masterSKU}
              onChange={(e) => onChange({ masterSKU: e.target.value })}
              placeholder="SKU-001"
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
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
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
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
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>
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
            className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
          >
            Ürünü Ekle
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
}
