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
