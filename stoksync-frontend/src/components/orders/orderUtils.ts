// Utility functions for orders

export const getPlatformName = (platformType: string): string => {
  const platforms: Record<string, string> = {
    Trendyol: "Trendyol",
    Hepsiburada: "HepsiBurada",
    N11: "N11",
    Amazon: "Amazon TR",
  };
  return platforms[platformType] || platformType;
};

export const getStatusConfig = (status: string) => {
  const statusMap: Record<
    string,
    { variant: "success" | "warning" | "info" | "danger"; label: string }
  > = {
    Approved: { variant: "success", label: "✓ Onaylandı" },
    Pending: { variant: "warning", label: "⏳ Bekliyor" },
    Processing: { variant: "info", label: "🔄 İşleniyor" },
    Shipped: { variant: "info", label: "📦 Kargoda" },
    Delivered: { variant: "success", label: "✓ Teslim Edildi" },
    Cancelled: { variant: "danger", label: "✕ İptal" },
    Returned: { variant: "danger", label: "↩ İade" },
    Created: { variant: "warning", label: "🆕 Oluşturuldu" },
    Picking: { variant: "info", label: "📦 Hazırlanıyor" },
    Invoiced: { variant: "success", label: "📄 Faturalandı" },
  };

  return statusMap[status] || {
    variant: "default" as const,
    label: status,
  };
};

export const canUpdateTrendyolStatus = (order: { platformType: string; status: string }): boolean => {
  return (
    order.platformType === "Trendyol" &&
    (order.status === "Created" || order.status === "Approved")
  );
};

// Internal processing status helpers
export type InternalStatusVariant = "success" | "warning" | "info" | "danger" | "default";

export const getInternalStatusConfig = (internalStatus: string): {
  variant: InternalStatusVariant;
  label: string;
  description: string;
} => {
  const statusMap: Record<string, { variant: InternalStatusVariant; label: string; description: string }> = {
    New: {
      variant: "warning",
      label: "Yeni",
      description: "Sipariş henüz işlenmedi"
    },
    Processing: {
      variant: "info",
      label: "İşleniyor",
      description: "Stok düşme işlemi devam ediyor"
    },
    StockDeducted: {
      variant: "success",
      label: "Stok Düşüldü",
      description: "Tüm ürünler için stok başarıyla düşüldü"
    },
    StockRefunded: {
      variant: "info",
      label: "Stok İade",
      description: "İptal nedeniyle stok geri yüklendi"
    },
    PartiallyProcessed: {
      variant: "warning",
      label: "Kısmi İşlem",
      description: "Bazı ürünler eşleştirilemedi"
    },
    Skipped: {
      variant: "default",
      label: "Atlandı",
      description: "İşlem yapılması gerekmedi"
    },
    Failed: {
      variant: "danger",
      label: "Hata",
      description: "İşlem sırasında hata oluştu"
    }
  };

  return statusMap[internalStatus] || {
    variant: "default",
    label: internalStatus || "Bilinmiyor",
    description: "Durum belirsiz"
  };
};
