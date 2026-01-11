import { CheckSquare, Square, Package, Loader2 } from 'lucide-react';
import ModalWrapper from './ModalWrapper';

interface TrendyolProduct {
  barcode: string;
  title: string;
  stockCode: string;
  quantity: number;
  salePrice: number;
}

interface TrendyolImportModalProps {
  isOpen: boolean;
  products: TrendyolProduct[];
  selectedBarcodes: string[];
  loading: boolean;
  onClose: () => void;
  onToggleSelection: (barcode: string) => void;
  onToggleAll: () => void;
  onImport: () => void;
}

export default function TrendyolImportModal({
  isOpen,
  products,
  selectedBarcodes,
  loading,
  onClose,
  onToggleSelection,
  onToggleAll,
  onImport,
}: TrendyolImportModalProps) {
  const allSelected = products.length > 0 && selectedBarcodes.length === products.length;
  const someSelected = selectedBarcodes.length > 0 && selectedBarcodes.length < products.length;

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Trendyol Ürünleri"
      headerGradient="from-orange-500 to-orange-600"
      size="xl"
      footer={
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {selectedBarcodes.length > 0
              ? `${selectedBarcodes.length} ürün seçildi`
              : 'Tümünü içe aktarmak için hiçbir şey seçmeyin'}
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              İptal
            </button>
            <button
              onClick={onImport}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  İçe Aktarılıyor...
                </>
              ) : (
                <>
                  İçe Aktar
                  {selectedBarcodes.length > 0 && ` (${selectedBarcodes.length})`}
                </>
              )}
            </button>
          </div>
        </div>
      }
    >
      <div className="p-6">
        {products.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500">Trendyol'da ürün bulunamadı</p>
          </div>
        ) : (
          <>
            {/* Select All Header */}
            <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg">
              <button onClick={onToggleAll} className="p-1">
                {allSelected ? (
                  <CheckSquare className="w-5 h-5 text-orange-600" />
                ) : someSelected ? (
                  <div className="w-5 h-5 border-2 border-orange-600 rounded bg-orange-600/20" />
                ) : (
                  <Square className="w-5 h-5 text-gray-400" />
                )}
              </button>
              <span className="text-sm font-medium text-gray-700">
                Tümünü Seç ({products.length} ürün)
              </span>
            </div>

            {/* Products List */}
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {products.map((product) => {
                const isSelected = selectedBarcodes.includes(product.barcode);
                return (
                  <div
                    key={product.barcode}
                    onClick={() => onToggleSelection(product.barcode)}
                    className={`flex items-center gap-4 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-orange-500 bg-orange-50'
                        : 'border-gray-200 hover:border-orange-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex-shrink-0">
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5 text-orange-600" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-400" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{product.title}</p>
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                        <span>Barkod: {product.barcode}</span>
                        <span>SKU: {product.stockCode || '-'}</span>
                      </div>
                    </div>

                    <div className="flex-shrink-0 text-right">
                      <p className="font-semibold text-gray-900">
                        {product.quantity} adet
                      </p>
                      <p className="text-sm text-gray-500">
                        {product.salePrice?.toLocaleString('tr-TR', {
                          style: 'currency',
                          currency: 'TRY',
                        })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </ModalWrapper>
  );
}
