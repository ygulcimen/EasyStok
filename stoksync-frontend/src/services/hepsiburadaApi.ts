import api from './api';

export interface HepsiburadaProduct {
  hepsiburadaSku: string;
  merchantSku: string;
  productName: string;
  price: number;
  availableStock: number;
  isSalable: boolean;
}

export interface HepsiburadaOrder {
  orderNumber: string;
  orderDate: string;
  status: string;
  totalAmount: number;
  customerName: string;
  items: HepsiburadaOrderItem[];
}

export interface HepsiburadaOrderItem {
  merchantSku: string;
  quantity: number;
  price: number;
}

export const hepsiburadaApi = {
  // Test connection with credentials
  testConnection: async (username: string, password: string, merchantId: string, userAgent?: string) => {
    const response = await api.post('/HepsiburadaIntegration/test-connection', {
      username,
      password,
      merchantId,
      userAgent: userAgent || '',
    });
    return response.data;
  },

  // Fetch products from Hepsiburada
  fetchProducts: async (platformConnectionId: number) => {
    const response = await api.get<{ success: boolean; products: HepsiburadaProduct[]; count: number }>(
      `/HepsiburadaIntegration/${platformConnectionId}/products`
    );
    return response.data;
  },

  // Import products from Hepsiburada
  // Note: The API expects SelectedMerchantSkus which are the MerchantSku values (not HepsiburadaSku)
  importProducts: async (platformConnectionId: number, selectedMerchantSkus?: string[]) => {
    const response = await api.post(`/HepsiburadaIntegration/${platformConnectionId}/import-products`, {
      SelectedMerchantSkus: selectedMerchantSkus,
    });
    return response.data;
  },

  // Delete all imported products from this platform
  deleteProducts: async (platformConnectionId: number) => {
    const response = await api.delete(`/HepsiburadaIntegration/${platformConnectionId}/products`);
    return response.data;
  },

  // Re-sync products - removes existing mappings and re-imports with merge logic
  resyncProducts: async (platformConnectionId: number) => {
    const response = await api.post(`/HepsiburadaIntegration/${platformConnectionId}/resync-products`);
    return response.data;
  },

  // Sync stock to Hepsiburada
  syncStock: async (platformConnectionId: number, productIds?: number[]) => {
    const response = await api.post(`/HepsiburadaIntegration/${platformConnectionId}/sync-stock`, {
      productIds,
    });
    return response.data;
  },

  // Fetch orders from Hepsiburada
  fetchOrders: async (platformConnectionId: number, startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await api.get<{ success: boolean; orders: HepsiburadaOrder[]; count: number }>(
      `/HepsiburadaIntegration/${platformConnectionId}/orders?${params.toString()}`
    );
    return response.data;
  },
};
