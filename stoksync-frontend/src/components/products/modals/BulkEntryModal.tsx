import { useState } from 'react';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import ModalWrapper from './ModalWrapper';
import type { BulkEntryRow } from '../types';
import { createInitialBulkRows } from '../constants';

interface BulkEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rows: BulkEntryRow[]) => Promise<void>;
}

export default function BulkEntryModal({ isOpen, onClose, onSubmit }: BulkEntryModalProps) {
  const [rows, setRows] = useState<BulkEntryRow[]>(createInitialBulkRows());
  const [submitting, setSubmitting] = useState(false);

  const handleRowChange = (
    id: number,
    field: keyof Omit<BulkEntryRow, 'id'>,
    value: string | number
  ) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const addRow = () => {
    const maxId = Math.max(...rows.map((r) => r.id), 0);
    setRows((prev) => [
      ...prev,
      { id: maxId + 1, barcode: '', name: '', sku: '', stock: 0, safetyStock: 0 },
    ]);
  };

  const removeRow = (id: number) => {
    if (rows.length > 1) {
      setRows((prev) => prev.filter((row) => row.id !== id));
    }
  };

  const handleSubmit = async () => {
    // Filter out empty rows
    const validRows = rows.filter((row) => row.barcode.trim() && row.name.trim());

    if (validRows.length === 0) {
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(validRows);
      setRows(createInitialBulkRows());
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setRows(createInitialBulkRows());
    onClose();
  };

  const validRowCount = rows.filter((row) => row.barcode.trim() && row.name.trim()).length;

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={handleClose}
      title="Çoklu Ürün Girişi"
      headerGradient="from-green-500 to-green-600"
      size="full"
      footer={
        <div className="flex items-center justify-between">
          <button
            onClick={addRow}
            className="flex items-center gap-2 px-4 py-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Satır Ekle
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              İptal
            </button>
            <button
              onClick={handleSubmit}
              disabled={validRowCount === 0 || submitting}
              className="flex items-center gap-2 px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Ekleniyor...' : `${validRowCount} Ürünü Ekle`}
            </button>
          </div>
        </div>
      }
    >
      <div className="p-6">
        {/* Warning */}
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-amber-800 font-medium">Önemli</p>
            <p className="text-sm text-amber-700">
              Her ürünün barkodu benzersiz (unique) olmalıdır. Aynı barkod ile birden fazla
              ürün eklenemez.
            </p>
          </div>
        </div>

        {/* Spreadsheet Grid */}
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            {/* Header */}
            <div className="grid grid-cols-12 gap-2 mb-2">
              <div className="col-span-1 text-xs font-semibold text-gray-500 uppercase px-2">
                #
              </div>
              <div className="col-span-3 text-xs font-semibold text-gray-500 uppercase px-2">
                Barkod <span className="text-red-500">*</span>
              </div>
              <div className="col-span-3 text-xs font-semibold text-gray-500 uppercase px-2">
                Ürün Adı <span className="text-red-500">*</span>
              </div>
              <div className="col-span-2 text-xs font-semibold text-gray-500 uppercase px-2">
                SKU
              </div>
              <div className="col-span-1 text-xs font-semibold text-gray-500 uppercase px-2">
                Ana Stok
              </div>
              <div className="col-span-1 text-xs font-semibold text-gray-500 uppercase px-2">
                Güv. Stok
              </div>
              <div className="col-span-1" />
            </div>

            {/* Rows */}
            <div className="space-y-2">
              {rows.map((row, index) => (
                <div
                  key={row.id}
                  className="grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-lg p-2"
                >
                  <div className="col-span-1 text-sm text-gray-500 text-center">
                    {index + 1}
                  </div>
                  <div className="col-span-3">
                    <input
                      type="text"
                      value={row.barcode}
                      onChange={(e) => handleRowChange(row.id, 'barcode', e.target.value)}
                      placeholder="8690123456789"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) => handleRowChange(row.id, 'name', e.target.value)}
                      placeholder="Ürün adı"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      value={row.sku}
                      onChange={(e) => handleRowChange(row.id, 'sku', e.target.value)}
                      placeholder="SKU-001"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="col-span-1">
                    <input
                      type="number"
                      value={row.stock}
                      onChange={(e) =>
                        handleRowChange(row.id, 'stock', parseInt(e.target.value) || 0)
                      }
                      min={0}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="col-span-1">
                    <input
                      type="number"
                      value={row.safetyStock}
                      onChange={(e) =>
                        handleRowChange(row.id, 'safetyStock', parseInt(e.target.value) || 0)
                      }
                      min={0}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="col-span-1 flex justify-center">
                    <button
                      onClick={() => removeRow(row.id)}
                      disabled={rows.length === 1}
                      className="p-2 text-red-500 hover:bg-red-100 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
}
