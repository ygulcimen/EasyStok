import { useState } from "react";
import { ChevronDown, ChevronUp, Calendar, Store, Package, User, Mail, Phone, MapPin } from "lucide-react";
import type { Order } from "../../types";
import { getPlatformName, getStatusConfig, getInternalStatusConfig } from "./orderUtils";

interface OrderRowProps {
  order: Order;
  index: number;
}

export default function OrderRow({
  order,
  index,
}: OrderRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const statusConfig = getStatusConfig(order.status);
  const internalStatusConfig = getInternalStatusConfig(order.internalStatus);

  // Platform specific styling
  const getPlatformStyle = (platformType: string) => {
    switch (platformType?.toLowerCase()) {
      case 'trendyol':
        return {
          bg: 'bg-gradient-to-r from-orange-50 to-orange-100',
          text: 'text-orange-700',
          border: 'border-orange-200',
          icon: 'text-orange-500'
        };
      case 'hepsiburada':
        return {
          bg: 'bg-gradient-to-r from-purple-50 to-purple-100',
          text: 'text-purple-700',
          border: 'border-purple-200',
          icon: 'text-purple-500'
        };
      default:
        return {
          bg: 'bg-gradient-to-r from-slate-50 to-slate-100',
          text: 'text-slate-700',
          border: 'border-slate-200',
          icon: 'text-slate-500'
        };
    }
  };

  const platformStyle = getPlatformStyle(order.platformType);

  // Status badge styling
  const getStatusStyle = () => {
    switch (statusConfig.variant) {
      case 'success':
        return 'bg-emerald-100 text-emerald-700 border border-emerald-200';
      case 'warning':
        return 'bg-amber-100 text-amber-700 border border-amber-200';
      case 'danger':
        return 'bg-red-100 text-red-700 border border-red-200';
      case 'info':
        return 'bg-blue-100 text-blue-700 border border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border border-slate-200';
    }
  };

  // Internal status badge styling
  const getInternalStatusStyle = () => {
    switch (internalStatusConfig.variant) {
      case 'success':
        return 'bg-emerald-100 text-emerald-700 border border-emerald-200';
      case 'warning':
        return 'bg-amber-100 text-amber-700 border border-amber-200';
      case 'danger':
        return 'bg-red-100 text-red-700 border border-red-200';
      case 'info':
        return 'bg-blue-100 text-blue-700 border border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border border-slate-200';
    }
  };

  return (
    <>
      {/* Main Row */}
      <tr
        className={`group hover:bg-slate-50/80 transition-all duration-200 cursor-pointer ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'} ${isExpanded ? 'bg-purple-50/50' : ''}`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {/* Expand Icon */}
        <td className="px-4 py-3.5 w-12">
          <div className="flex items-center justify-center">
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-purple-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-slate-400 group-hover:text-purple-500 transition-colors" />
            )}
          </div>
        </td>

        {/* Platform */}
        <td className="px-4 py-3.5">
          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${platformStyle.bg} ${platformStyle.text} border ${platformStyle.border}`}>
            <Store className={`w-3.5 h-3.5 ${platformStyle.icon}`} />
            {getPlatformName(order.platformType)}
          </div>
        </td>

        {/* Order Date */}
        <td className="px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-sm text-slate-700 font-medium">
                {new Date(order.orderDate).toLocaleDateString("tr-TR", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </p>
              <p className="text-xs text-slate-400">
                {new Date(order.orderDate).toLocaleTimeString("tr-TR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>
        </td>

        {/* Total Amount */}
        <td className="px-4 py-3.5 text-right">
          <div className="inline-flex flex-col items-end">
            <span className="text-lg font-bold text-emerald-600">
              {order.totalAmount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL
            </span>
            <span className="text-xs text-slate-400">{order.items?.length || 0} ürün</span>
          </div>
        </td>

        {/* Platform Status */}
        <td className="px-4 py-3.5 text-center">
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusStyle()}`}>
            {statusConfig.label}
          </span>
        </td>

        {/* Internal Status (Stock Processing) */}
        <td className="px-4 py-3.5 text-center">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${getInternalStatusStyle()}`}
            title={internalStatusConfig.description}
          >
            {internalStatusConfig.label}
          </span>
        </td>
      </tr>

      {/* Expanded Details Row */}
      {isExpanded && (
        <tr className="bg-gradient-to-r from-purple-50/80 to-indigo-50/80">
          <td colSpan={6} className="px-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Order Info */}
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4 text-purple-500" />
                  Sipariş Bilgileri
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sipariş No:</span>
                    <span className="font-medium text-slate-900">{order.orderNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Oluşturulma Tarihi:</span>
                    <span className="font-medium text-slate-900">
                      {new Date(order.createdAt).toLocaleDateString("tr-TR")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Customer Info */}
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <User className="w-4 h-4 text-blue-500" />
                  Müşteri Bilgileri
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-medium text-slate-900">{order.customerName}</span>
                  </div>
                  {order.customerEmail && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-slate-600 text-xs">{order.customerEmail}</span>
                    </div>
                  )}
                  {order.customerPhone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-slate-600">{order.customerPhone}</span>
                    </div>
                  )}
                  {order.customerAddress && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5" />
                      <span className="text-slate-600 text-xs line-clamp-2">{order.customerAddress}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Items */}
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4 text-emerald-500" />
                  Ürünler ({order.items?.length || 0})
                </h4>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {order.items && order.items.length > 0 ? (
                    order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-start text-sm bg-slate-50 rounded-lg p-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate text-xs">{item.productName}</p>
                          {item.sku && (
                            <p className="text-xs text-slate-400">SKU: {item.sku}</p>
                          )}
                        </div>
                        <div className="text-right ml-2">
                          <p className="text-xs text-slate-500">{item.quantity} x {item.unitPrice.toLocaleString("tr-TR")} TL</p>
                          <p className="font-semibold text-emerald-600 text-xs">{item.totalPrice.toLocaleString("tr-TR")} TL</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-400">Ürün bilgisi yok</p>
                  )}
                </div>
              </div>
            </div>

            {/* Notes if any */}
            {order.notes && (
              <div className="mt-4 bg-amber-50 rounded-xl p-3 border border-amber-200">
                <p className="text-sm text-amber-800">
                  <span className="font-semibold">Not:</span> {order.notes}
                </p>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
