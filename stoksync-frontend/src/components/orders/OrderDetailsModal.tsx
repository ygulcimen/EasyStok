import { X } from "lucide-react";
import Badge from "../ui/Badge";
import type { Order } from "../../types";
import { getPlatformName, getStatusConfig } from "./orderUtils";

interface OrderDetailsModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function OrderDetailsModal({
  order,
  isOpen,
  onClose,
}: OrderDetailsModalProps) {
  if (!isOpen || !order) return null;

  const statusConfig = getStatusConfig(order.status);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-purple-500 to-blue-600 p-6 flex items-center justify-between z-10">
          <div>
            <h2 className="text-2xl font-bold text-white">Sipariş Detayları</h2>
            <p className="text-purple-100 mt-1">#{order.orderNumber}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Order Info Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-600 font-medium mb-1">Platform</p>
              <p className="text-lg font-bold text-purple-600">
                {getPlatformName(order.platformType)}
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-600 font-medium mb-1">Durum</p>
              <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
            </div>

            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-600 font-medium mb-1">
                Sipariş Tarihi
              </p>
              <p className="text-lg font-bold text-gray-900">
                {new Date(order.orderDate).toLocaleDateString("tr-TR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-600 font-medium mb-1">
                Toplam Tutar
              </p>
              <p className="text-2xl font-bold text-green-600">
                ₺
                {order.totalAmount.toLocaleString("tr-TR", {
                  minimumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>

          {/* Customer Info */}
          <div className="bg-blue-50 rounded-xl p-4 border-2 border-blue-200">
            <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
              Müşteri Bilgileri
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-sm text-gray-600">Ad Soyad</p>
                <p className="font-semibold text-gray-900">{order.customerName}</p>
              </div>
              {order.customerEmail && (
                <div>
                  <p className="text-sm text-gray-600">E-posta</p>
                  <p className="font-semibold text-gray-900">{order.customerEmail}</p>
                </div>
              )}
              {order.customerPhone && (
                <div>
                  <p className="text-sm text-gray-600">Telefon</p>
                  <p className="font-semibold text-gray-900">{order.customerPhone}</p>
                </div>
              )}
            </div>
          </div>

          {/* Shipping Address */}
          {order.shippingAddress && (
            <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200">
              <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-600 rounded-full"></span>
                Teslimat Adresi
              </h3>
              <p className="text-gray-900 whitespace-pre-line">{order.shippingAddress}</p>
            </div>
          )}

          {/* Order Items */}
          {order.items && order.items.length > 0 && (
            <div className="bg-purple-50 rounded-xl p-4 border-2 border-purple-200">
              <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 bg-purple-600 rounded-full"></span>
                Sipariş Kalemleri ({order.items.length})
              </h3>
              <div className="space-y-2">
                {order.items.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between bg-white rounded-lg p-3"
                  >
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">{item.productName}</p>
                      {item.sku && (
                        <p className="text-sm text-gray-600">SKU: {item.sku}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">
                        {item.quantity} adet x ₺{item.unitPrice.toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                        })}
                      </p>
                      <p className="font-bold text-green-600">
                        ₺{item.totalPrice.toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {order.notes && (
            <div className="bg-yellow-50 rounded-xl p-4 border-2 border-yellow-200">
              <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-yellow-600 rounded-full"></span>
                Notlar
              </h3>
              <p className="text-gray-900">{order.notes}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 p-6 flex items-center justify-end border-t-2 border-gray-200">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-600 text-white rounded-xl hover:shadow-lg transition-all font-semibold"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
