import axios from 'axios';
import type { Product, PlatformConnection, Order, Subscription } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5145/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  login: async (email: string, password: string): Promise<any> => {
    const response = await api.post('/auth/login', { email, password });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      // Store the entire response data which contains firstName, lastName, email, etc.
      localStorage.setItem('user', JSON.stringify(response.data));
    }
    return response.data;
  },

  register: async (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    companyName?: string;
    phoneNumber?: string;
    kvkkConsent: boolean;
    termsConsent: boolean;
    marketingConsent?: boolean;
    planType?: string;
  }): Promise<any> => {
    const response = await api.post('/auth/register', data);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data));
    }
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  verifyEmail: async (token: string): Promise<{ message: string }> => {
    const response = await api.post('/auth/verify-email', { token });
    return response.data;
  },

  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token: string, newPassword: string): Promise<{ message: string }> => {
    const response = await api.post('/auth/reset-password', { token, newPassword });
    return response.data;
  },

  resendVerificationEmail: async (email: string): Promise<{ message: string }> => {
    const response = await api.post('/auth/resend-verification', { email });
    return response.data;
  },
};

// Products API
export const productsAPI = {
  getAll: async (): Promise<Product[]> => {
    const response = await api.get<Product[]>('/products');
    return response.data;
  },

  getById: async (id: number): Promise<Product> => {
    const response = await api.get<Product>(`/products/${id}`);
    return response.data;
  },

  create: async (data: Partial<Product>): Promise<Product> => {
    const response = await api.post<Product>('/products', data);
    return response.data;
  },

  update: async (
    id: number,
    data: Partial<Product>
  ): Promise<Product> => {
    const response = await api.put<Product>(`/products/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/products/${id}`);
  },

  bulkDelete: async (productIds: number[]): Promise<{
    message: string;
    deletedCount: number;
    failedCount: number;
    failedIds: number[];
  }> => {
    const response = await api.post('/products/bulk-delete', { productIds });
    return response.data;
  },

  addMapping: async (
    id: number,
    data: {
      platformConnectionId: number;
      platformProductId: string;
      platformBarcode: string;
    }
  ): Promise<any> => {
    const response = await api.post(`/products/${id}/mappings`, data);
    return response.data;
  },

  sync: async (id: number): Promise<any> => {
    const response = await api.post(`/products/${id}/sync`);
    return response.data;
  },

  updateMasterStock: async (
    id: number,
    masterStock: number,
    capPlatformStocks: boolean = true
  ): Promise<any> => {
    const response = await api.put(`/products/${id}/master-stock`, {
      masterStock,
      capPlatformStocks,
    });
    return response.data;
  },

  updatePlatformStock: async (
    id: number,
    platformConnectionId: number,
    allocatedStock: number
  ): Promise<any> => {
    const response = await api.put(`/products/${id}/platform-stock`, {
      platformConnectionId,
      allocatedStock,
    });
    return response.data;
  },

  bulkUpdateStock: async (
    id: number,
    masterStock: number,
    platformStocks: Array<{ platformConnectionId: number; allocatedStock: number }>
  ): Promise<any> => {
    const response = await api.put(`/products/${id}/bulk-stock`, {
      masterStock,
      platformStocks,
    });
    return response.data;
  },

  // Excel Import/Export
  exportExcel: async (): Promise<Blob> => {
    const response = await api.get('/products/export/excel', {
      responseType: 'blob',
    });
    return response.data;
  },

  exportCsv: async (): Promise<Blob> => {
    const response = await api.get('/products/export/csv', {
      responseType: 'blob',
    });
    return response.data;
  },

  downloadTemplate: async (): Promise<Blob> => {
    const response = await api.get('/products/export/template', {
      responseType: 'blob',
    });
    return response.data;
  },

  importPreview: async (file: File): Promise<{
    rows: Array<{
      rowNumber: number;
      barcode: string;
      name: string;
      sku?: string;
      masterStock: number;
      safetyStock: number;
      salePrice?: number;
      action: 'new' | 'update' | 'error';
      errorMessage?: string;
      existingProductId?: number;
      currentMasterStock?: number;
    }>;
    newCount: number;
    updateCount: number;
    errorCount: number;
    errors: string[];
  }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/products/import/preview', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  importApply: async (rows: Array<{
    barcode: string;
    name: string;
    sku?: string;
    masterStock: number;
    safetyStock: number;
    salePrice?: number;
  }>): Promise<{
    created: number;
    updated: number;
    failed: number;
    errors: string[];
  }> => {
    const response = await api.post('/products/import/apply', { rows });
    return response.data;
  },
};

// Platforms API
export const platformsAPI = {
  getAll: async (): Promise<PlatformConnection[]> => {
    const response = await api.get<PlatformConnection[]>('/platforms');
    return response.data;
  },

  getById: async (id: number): Promise<PlatformConnection> => {
    const response = await api.get<PlatformConnection>(`/platforms/${id}`);
    return response.data;
  },

  connect: async (data: {
    platformType: string;
    credentials: Record<string, string>;
  }): Promise<PlatformConnection> => {
    // Route to platform-specific endpoints
    const platformType = data.platformType.toLowerCase();
    const response = await api.post<PlatformConnection>(`/platforms/${platformType}/connect`, data.credentials);
    return response.data;
  },

  disconnect: async (id: number): Promise<void> => {
    await api.delete(`/platforms/${id}`);
  },

  test: async (id: number): Promise<any> => {
    const response = await api.post(`/platforms/${id}/test`);
    return response.data;
  },
};

// Orders API
export const ordersAPI = {
  getAll: async (page: number = 1, pageSize: number = 20, status?: string, search?: string): Promise<{
    data: Order[];
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    totalRevenue: number;
    monthlySales: number;
    todayOrdersCount: number;
    pendingOrdersCount: number;
  }> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('pageSize', pageSize.toString());
    if (status) params.append('status', status);
    if (search) params.append('search', search);

    const response = await api.get(`/orders?${params.toString()}`);
    return response.data;
  },

  getById: async (id: number): Promise<Order> => {
    const response = await api.get<Order>(`/orders/${id}`);
    return response.data;
  },

  sync: async (data?: { startDate?: string; endDate?: string; skipStockProcessing?: boolean }): Promise<{
    message: string;
    syncedCount: number;
    skipStockProcessing: boolean;
  }> => {
    const response = await api.post('/orders/sync', data);
    return response.data;
  },

  // Trendyol specific endpoints
  trendyol: {
    getShipmentPackages: async (params: {
      platformConnectionId: number;
      startDate?: string;
      endDate?: string;
      status?: string;
      orderNumber?: string;
      page?: number;
      size?: number;
    }): Promise<any> => {
      const response = await api.get('/orders/trendyol/shipment-packages', { params });
      return response.data;
    },

    updatePackageStatus: async (
      packageId: number,
      platformConnectionId: number,
      data: {
        lines: Array<{ lineId: number; quantity: number }>;
        params: Record<string, string>;
        status: 'Picking' | 'Invoiced';
      }
    ): Promise<any> => {
      const response = await api.put(
        `/orders/trendyol/shipment-packages/${packageId}/status`,
        data,
        { params: { platformConnectionId } }
      );
      return response.data;
    },
  },
};

// User API
export const userAPI = {
  getProfile: async (): Promise<any> => {
    const response = await api.get('/user/profile');
    return response.data;
  },

  updateProfile: async (data: {
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    companyName?: string;
    taxNumber?: string;
    taxOffice?: string;
  }): Promise<any> => {
    const response = await api.put('/user/profile', data);
    return response.data;
  },

  changePassword: async (data: {
    currentPassword: string;
    newPassword: string;
  }): Promise<any> => {
    const response = await api.post('/user/change-password', data);
    return response.data;
  },

  getSubscription: async (): Promise<Subscription> => {
    const response = await api.get<Subscription>('/user/subscription');
    return response.data;
  },

  updateNotificationPreferences: async (data: {
    telegramAlertNotifications: boolean;
    emailAlertNotifications: boolean;
    notifyCriticalAlerts: boolean;
    notifyWarningAlerts: boolean;
    notifyInfoAlerts: boolean;
  }): Promise<any> => {
    const response = await api.put('/user/notification-preferences', data);
    return response.data;
  },

  // Telegram API
  getTelegramStatus: async (): Promise<{
    isConnected: boolean;
    username?: string;
    connectedAt?: string;
    linkCode?: string;
    linkCodeExpiry?: string;
  }> => {
    const response = await api.get('/user/telegram/status');
    return response.data;
  },

  generateTelegramCode: async (): Promise<{
    linkCode: string;
    expiresAt: string;
    botUsername: string;
    deepLink: string;
  }> => {
    const response = await api.post('/user/telegram/generate-code');
    return response.data;
  },

  disconnectTelegram: async (): Promise<{ message: string }> => {
    const response = await api.post('/user/telegram/disconnect');
    return response.data;
  },
};

// Payment API
export const paymentAPI = {
  initializeCheckout: async (planType: string): Promise<{
    success: boolean;
    checkoutFormContent?: string;
    token?: string;
    errorMessage?: string;
  }> => {
    const response = await api.post('/payment/initialize-checkout', { planType });
    return response.data;
  },

  verifyPayment: async (token: string): Promise<{
    success: boolean;
    status?: string;
    message?: string;
    redirectUrl?: string;
  }> => {
    const response = await api.post('/payment/callback', { token });
    return response.data;
  },

  getSubscriptionStatus: async (): Promise<{
    active: boolean;
    planType?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
  }> => {
    const response = await api.get('/payment/subscription-status');
    return response.data;
  },

  cancelSubscription: async (): Promise<{ message: string }> => {
    const response = await api.post('/payment/cancel');
    return response.data;
  },
};

// Stock Movements API
export const stockMovementsAPI = {
  getAll: async (params?: {
    page?: number;
    pageSize?: number;
    source?: string;
    productId?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<{
    movements: any[];
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    summary: {
      totalMovements: number;
      totalAdded: number;
      totalRemoved: number;
      webMovements: number;
      whatsAppMovements: number;
      syncMovements: number;
      orderMovements: number;
    };
  }> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
    if (params?.source) queryParams.append('source', params.source);
    if (params?.productId) queryParams.append('productId', params.productId.toString());
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);

    const response = await api.get(`/stockmovement?${queryParams.toString()}`);
    return response.data;
  },

  getByProduct: async (productId: number): Promise<any[]> => {
    const response = await api.get(`/stockmovement/product/${productId}`);
    return response.data;
  },

  getSummary: async (): Promise<{
    totalMovements: number;
    totalAdded: number;
    totalRemoved: number;
    webMovements: number;
    whatsAppMovements: number;
    syncMovements: number;
    orderMovements: number;
  }> => {
    const response = await api.get('/stockmovement/summary');
    return response.data;
  },
};

// Alerts API
export const alertsAPI = {
  getAll: async (params?: {
    page?: number;
    pageSize?: number;
    severity?: number;
    includeRead?: boolean;
    includeDismissed?: boolean;
  }): Promise<{
    alerts: any[];
    summary: {
      totalAlerts: number;
      unreadAlerts: number;
      criticalCount: number;
      warningCount: number;
      infoCount: number;
    };
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  }> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
    if (params?.severity !== undefined) queryParams.append('severity', params.severity.toString());
    if (params?.includeRead) queryParams.append('includeRead', 'true');
    if (params?.includeDismissed) queryParams.append('includeDismissed', 'true');

    const response = await api.get(`/alerts?${queryParams.toString()}`);
    return response.data;
  },

  getSummary: async (): Promise<{
    totalAlerts: number;
    unreadAlerts: number;
    criticalCount: number;
    warningCount: number;
    infoCount: number;
  }> => {
    const response = await api.get('/alerts/summary');
    return response.data;
  },

  markAsRead: async (alertIds: number[]): Promise<void> => {
    await api.post('/alerts/read', { alertIds });
  },

  markAllAsRead: async (): Promise<void> => {
    await api.post('/alerts/read-all');
  },

  dismiss: async (alertIds: number[]): Promise<void> => {
    await api.post('/alerts/dismiss', { alertIds });
  },

  generate: async (): Promise<{ message: string; count: number }> => {
    const response = await api.post('/alerts/generate');
    return response.data;
  },

  getAnalytics: async (): Promise<any[]> => {
    const response = await api.get('/alerts/analytics');
    return response.data;
  },
};

export default api;
