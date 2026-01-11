import api from './api';

export interface TrendyolProduct {
  id: string;
  productCode: number;
  barcode: string;
  title: string;
  productMainId: string;
  brandId: number;
  brand: string;
  categoryId: number;
  categoryName: string;
  quantity: number;
  stockCode: string;
  listPrice: number;
  salePrice: number;
  vatRate: number;
  currencyType: string;
  locked: boolean;
  approved: boolean;
  archived: boolean;
  hasActiveCampaign: boolean;
}

export interface TrendyolOrder {
  orderNumber: string;
  grossAmount: number;
  totalDiscount: number;
  totalTyDiscount: number;
  taxNumber?: string;
  customerFirstName: string;
  customerLastName: string;
  customerEmail: string;
  customerId: number;
  orderDate: number;
  cargoTrackingNumber: string;
  cargoProviderName: string;
  shipmentPackageStatus: string;
  lines: TrendyolOrderLine[];
  invoiceAddress?: TrendyolAddress;
}

export interface TrendyolOrderLine {
  productName: string;
  barcode: string;
  quantity: number;
  price: number;
  discount: number;
  currencyCode: string;
  productSize: string;
  productColor: string;
  merchantSku: string;
  orderLineItemStatusName: string;
}

export interface TrendyolAddress {
  firstName: string;
  lastName: string;
  address: string;
  city: string;
  district: string;
  postalCode: string;
  phoneNumber: string;
}

export const trendyolApi = {
  // Test connection with credentials
  testConnection: async (apiKey: string, apiSecret: string, supplierId: string) => {
    const response = await api.post('/TrendyolIntegration/test-connection', {
      apiKey,
      apiSecret,
      supplierId,
    });
    return response.data;
  },

  // Fetch products from Trendyol
  fetchProducts: async (platformConnectionId: number) => {
    const response = await api.get<{ success: boolean; products: TrendyolProduct[]; count: number }>(
      `/TrendyolIntegration/${platformConnectionId}/products`
    );
    return response.data;
  },

  // Import products from Trendyol
  importProducts: async (platformConnectionId: number, selectedBarcodes?: string[]) => {
    const response = await api.post(`/TrendyolIntegration/${platformConnectionId}/import-products`, {
      selectedBarcodes,
    });
    return response.data;
  },

  // Delete all imported products from this platform
  deleteProducts: async (platformConnectionId: number) => {
    const response = await api.delete(`/TrendyolIntegration/${platformConnectionId}/products`);
    return response.data;
  },

  // Re-sync products - removes existing mappings and re-imports with merge logic
  resyncProducts: async (platformConnectionId: number) => {
    const response = await api.post(`/TrendyolIntegration/${platformConnectionId}/resync-products`);
    return response.data;
  },

  // Sync stock to Trendyol
  syncStock: async (platformConnectionId: number, productIds?: number[]) => {
    const response = await api.post(`/TrendyolIntegration/${platformConnectionId}/sync-stock`, {
      productIds,
    });
    return response.data;
  },

  // Fetch orders from Trendyol
  fetchOrders: async (platformConnectionId: number, startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await api.get<{ success: boolean; orders: TrendyolOrder[]; count: number }>(
      `/TrendyolIntegration/${platformConnectionId}/orders?${params.toString()}`
    );
    return response.data;
  },
};
