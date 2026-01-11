import { Layers, FileSpreadsheet, Store, Lock } from 'lucide-react';
import type { EmptyStateProps } from './types';

export default function EmptyState({
  hasPlatformAccess,
  onBulkEntry,
  onExcelImport,
  onPlatformImport,
}: EmptyStateProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-8">
      <div className="text-center mb-8">
        <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <Layers className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Henüz Ürün Yok</h3>
        <p className="text-gray-500 max-w-md mx-auto">
          Stoklarınızı yönetmeye başlamak için aşağıdaki yöntemlerden birini kullanarak ürün ekleyin.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-4 max-w-3xl mx-auto">
        {/* Bulk Entry Card */}
        <button
          onClick={onBulkEntry}
          className="group p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border-2 border-green-200 hover:border-green-400 hover:shadow-lg hover:shadow-green-500/10 transition-all text-left"
        >
          <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Layers className="w-6 h-6 text-white" />
          </div>
          <h4 className="font-semibold text-gray-900 mb-2">Çoklu Giriş</h4>
          <p className="text-sm text-gray-600">
            Spreadsheet benzeri arayüzle birden fazla ürünü hızlıca ekleyin.
          </p>
        </button>

        {/* Excel Import Card */}
        <button
          onClick={onExcelImport}
          className="group p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border-2 border-blue-200 hover:border-blue-400 hover:shadow-lg hover:shadow-blue-500/10 transition-all text-left"
        >
          <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <FileSpreadsheet className="w-6 h-6 text-white" />
          </div>
          <h4 className="font-semibold text-gray-900 mb-2">Excel'den Aktar</h4>
          <p className="text-sm text-gray-600">
            Excel veya CSV dosyasından toplu ürün aktarımı yapın.
          </p>
        </button>

        {/* Platform Import Card */}
        <button
          onClick={onPlatformImport}
          disabled={!hasPlatformAccess}
          className={`group p-6 rounded-xl border-2 transition-all text-left relative ${
            hasPlatformAccess
              ? 'bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200 hover:border-orange-400 hover:shadow-lg hover:shadow-orange-500/10'
              : 'bg-gray-50 border-gray-200 cursor-not-allowed opacity-60'
          }`}
        >
          {!hasPlatformAccess && (
            <div className="absolute top-3 right-3">
              <Lock className="w-4 h-4 text-gray-400" />
            </div>
          )}
          <div
            className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 transition-transform ${
              hasPlatformAccess ? 'bg-orange-500 group-hover:scale-110' : 'bg-gray-400'
            }`}
          >
            <Store className="w-6 h-6 text-white" />
          </div>
          <h4 className="font-semibold text-gray-900 mb-2">Platformdan Çek</h4>
          <p className="text-sm text-gray-600">
            {hasPlatformAccess
              ? 'Trendyol, Hepsiburada gibi platformlardan ürün çekin.'
              : 'Pro veya İşletme planına yükseltilerek erişim sağlayın.'}
          </p>
        </button>
      </div>
    </div>
  );
}
