import { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, AlertTriangle, X } from 'lucide-react';
import ModalWrapper from './ModalWrapper';

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (file: File) => Promise<void>;
}

export default function ExcelImportModal({ isOpen, onClose, onImport }: ExcelImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv'))) {
      setSelectedFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;

    setImporting(true);
    try {
      await onImport(selectedFile);
      setSelectedFile(null);
      onClose();
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    onClose();
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={handleClose}
      title="Excel'den Aktar"
      headerGradient="from-blue-500 to-blue-600"
      size="lg"
      footer={
        <div className="flex justify-end gap-3">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            İptal
          </button>
          <button
            onClick={handleSubmit}
            disabled={!selectedFile || importing}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {importing ? 'İçe Aktarılıyor...' : 'İçe Aktar'}
          </button>
        </div>
      }
    >
      <div className="p-6 space-y-6">
        {/* Warning */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-amber-800 font-medium">Önemli</p>
            <p className="text-sm text-amber-700">
              Her ürünün barkodu benzersiz (unique) olmalıdır. Aynı barkod ile birden fazla
              ürün içe aktarılamaz.
            </p>
          </div>
        </div>

        {/* Upload Area */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-blue-500 bg-blue-50'
              : selectedFile
              ? 'border-green-500 bg-green-50'
              : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileSelect}
            className="hidden"
          />

          {selectedFile ? (
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <FileSpreadsheet className="w-8 h-8 text-green-600" />
              </div>
              <p className="text-lg font-medium text-gray-900 mb-1">{selectedFile.name}</p>
              <p className="text-sm text-gray-500">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedFile(null);
                }}
                className="mt-4 flex items-center gap-2 px-3 py-1.5 text-sm text-red-600 hover:bg-red-100 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
                Kaldır
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <Upload className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-lg font-medium text-gray-900 mb-1">
                Dosyayı sürükleyip bırakın
              </p>
              <p className="text-sm text-gray-500">veya seçmek için tıklayın</p>
              <p className="text-xs text-gray-400 mt-2">
                Desteklenen formatlar: .xlsx, .xls, .csv
              </p>
            </div>
          )}
        </div>

        {/* Example Format */}
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Örnek Format</h4>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-gray-600">
                    Barkod<span className="text-red-500">*</span>
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-600">
                    Ürün Adı<span className="text-red-500">*</span>
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-gray-600">SKU</th>
                  <th className="px-4 py-2 text-left font-medium text-gray-600">Ana Stok</th>
                  <th className="px-4 py-2 text-left font-medium text-gray-600">
                    Güvenlik Stok
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                <tr>
                  <td className="px-4 py-2 text-gray-600">8690123456789</td>
                  <td className="px-4 py-2 text-gray-600">Örnek Ürün 1</td>
                  <td className="px-4 py-2 text-gray-600">SKU-001</td>
                  <td className="px-4 py-2 text-gray-600">100</td>
                  <td className="px-4 py-2 text-gray-600">10</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-gray-600">8690987654321</td>
                  <td className="px-4 py-2 text-gray-600">Örnek Ürün 2</td>
                  <td className="px-4 py-2 text-gray-600">SKU-002</td>
                  <td className="px-4 py-2 text-gray-600">50</td>
                  <td className="px-4 py-2 text-gray-600">5</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
}
