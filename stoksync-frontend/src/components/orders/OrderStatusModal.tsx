import { useState } from "react";
import { X, Package, FileText } from "lucide-react";
import type { Order } from "../../types";
import Swal from 'sweetalert2';

interface OrderStatusModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (status: "Picking" | "Invoiced", invoiceNumber?: string) => void;
  updating: boolean;
}

export default function OrderStatusModal({
  order,
  isOpen,
  onClose,
  onUpdate,
  updating,
}: OrderStatusModalProps) {
  const [selectedStatus, setSelectedStatus] = useState<"Picking" | "Invoiced" | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState("");

  if (!isOpen || !order) return null;

  const handleUpdate = () => {
    if (!selectedStatus) return;

    if (selectedStatus === "Invoiced" && !invoiceNumber.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Uyarı',
        text: 'Lütfen fatura numarası giriniz!',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
      return;
    }

    onUpdate(selectedStatus, selectedStatus === "Invoiced" ? invoiceNumber : undefined);
  };

  const handleClose = () => {
    setSelectedStatus(null);
    setInvoiceNumber("");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-red-600 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Durum Güncelle</h2>
            <p className="text-orange-100 mt-1">Trendyol - #{order.orderNumber}</p>
          </div>
          <button
            onClick={handleClose}
            disabled={updating}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-gray-600">
            Bu siparişin durumunu güncellemek için bir seçenek seçin:
          </p>

          {/* Option 1: Picking */}
          <button
            onClick={() => setSelectedStatus("Picking")}
            disabled={updating}
            className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
              selectedStatus === "Picking"
                ? "border-blue-500 bg-blue-50"
                : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-3 rounded-lg ${
                selectedStatus === "Picking" ? "bg-blue-500" : "bg-blue-100"
              }`}>
                <Package className={`w-6 h-6 ${
                  selectedStatus === "Picking" ? "text-white" : "text-blue-600"
                }`} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 mb-1">
                  Hazırlama Sürecinde (Picking)
                </h3>
                <p className="text-sm text-gray-600">
                  Siparişin hazırlanmaya başlandığını bildirin
                </p>
              </div>
            </div>
          </button>

          {/* Option 2: Invoiced */}
          <button
            onClick={() => setSelectedStatus("Invoiced")}
            disabled={updating}
            className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
              selectedStatus === "Invoiced"
                ? "border-green-500 bg-green-50"
                : "border-gray-200 hover:border-green-300 hover:bg-gray-50"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-3 rounded-lg ${
                selectedStatus === "Invoiced" ? "bg-green-500" : "bg-green-100"
              }`}>
                <FileText className={`w-6 h-6 ${
                  selectedStatus === "Invoiced" ? "text-white" : "text-green-600"
                }`} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 mb-1">
                  Faturalandı (Invoiced)
                </h3>
                <p className="text-sm text-gray-600">
                  Fatura kesildiğini bildirin ve fatura numarasını girin
                </p>
              </div>
            </div>
          </button>

          {/* Invoice Number Input */}
          {selectedStatus === "Invoiced" && (
            <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200 animate-fade-in">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Fatura Numarası *
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="Örn: FT2024001234"
                disabled={updating}
                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50"
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 p-6 flex items-center justify-end gap-3 border-t-2 border-gray-200">
          <button
            onClick={handleClose}
            disabled={updating}
            className="px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            İptal
          </button>
          <button
            onClick={handleUpdate}
            disabled={!selectedStatus || updating}
            className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl hover:shadow-lg transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {updating ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Güncelleniyor...</span>
              </>
            ) : (
              <span>Durumu Güncelle</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
