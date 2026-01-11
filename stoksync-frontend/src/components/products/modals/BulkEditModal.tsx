import { useState } from 'react';
import ModalWrapper from './ModalWrapper';
import type { Product } from '../../../types';

interface BulkEditModalProps {
  isOpen: boolean;
  products: Product[];
  selectedIds: number[];
  stocks: Record<number, { masterStock: number; safetyStock: number }>;
  onClose: () => void;
  onStockChange: (productId: number, field: 'masterStock' | 'safetyStock', value: number) => void;
  onSubmit: () => void;
}

export default function BulkEditModal({
  isOpen,
  products,
  selectedIds,
  stocks,
  onClose,
  onStockChange,
  onSubmit,
}: BulkEditModalProps) {
  const [submitting, setSubmitting] = useState(false);

  const selectedProducts = products.filter((p) => selectedIds.includes(p.id));

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Toplu Stok Düzenle"
      headerGradient="from-blue-500 to-blue-600"
      size="xl"
      footer={
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{selectedProducts.length} ürün düzenlenecek</p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              İptal
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Güncelleniyor...' : 'Güncelle'}
            </button>
          </div>
        </div>
      }
    >
      <div className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Ürün
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Mevcut Stok
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Yeni Ana Stok
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Yeni Güv. Stok
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Satılabilir
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {selectedProducts.map((product) => {
                const currentStocks = stocks[product.id] || {
                  masterStock: product.masterStock,
                  safetyStock: product.safetyStock,
                };
                const sellable = Math.max(
                  currentStocks.masterStock - currentStocks.safetyStock,
                  0
                );

                return (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-gray-900">{product.name}</p>
                        <p className="text-xs text-gray-500">
                          {product.masterSKU || product.barcode || '-'}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <div>
                        <p>Ana: {product.masterStock}</p>
                        <p className="text-xs">Güv: {product.safetyStock}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={currentStocks.masterStock}
                        onChange={(e) =>
                          onStockChange(product.id, 'masterStock', parseInt(e.target.value) || 0)
                        }
                        min={0}
                        className="w-24 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={currentStocks.safetyStock}
                        onChange={(e) =>
                          onStockChange(product.id, 'safetyStock', parseInt(e.target.value) || 0)
                        }
                        min={0}
                        className="w-24 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-sm font-medium ${
                          sellable === 0
                            ? 'bg-red-100 text-red-700'
                            : sellable <= currentStocks.safetyStock
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {sellable}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </ModalWrapper>
  );
}
