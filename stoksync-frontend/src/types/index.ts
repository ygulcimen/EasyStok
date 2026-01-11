// API Types

// Subscription Plan Types
export type SubscriptionPlanType = 'Temel' | 'Pro' | 'Isletme';
export type SubscriptionStatus = 'Trial' | 'Active' | 'Cancelled' | 'Expired';

// Product Source Types
export type ProductSource = 'platform' | 'manual' | 'import';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  companyName?: string;
  phoneNumber?: string;
  whatsAppNumber?: string;
  whatsAppVerified?: boolean;
  whatsAppConnectedAt?: string;
}

export interface Subscription {
  id: number;
  planType: SubscriptionPlanType;
  status: SubscriptionStatus;
  startDate: string;
  endDate: string;
  trialEndsAt?: string;
  monthlyPrice: number;
  // Feature flags based on plan
  hasPlatformAccess?: boolean;
  maxProducts?: number;
  maxPlatforms?: number;
}

export interface AuthResponse {
  token: string;
  user: User;
  subscription?: Subscription;
}

export interface Product {
  id: number;
  masterSKU: string;
  name: string;
  sku?: string;
  barcode?: string;
  salePrice?: number;
  masterStock: number;
  safetyStock: number;
  source: ProductSource;
  category?: string;
  createdAt: string;
  updatedAt: string;
  mappings: ProductMapping[];
  syncedToPlatforms?: boolean;
}

export interface ProductMapping {
  id: number;
  platformConnectionId: number;
  platformType: string;
  platformProductId: string;
  platformBarcode: string;
  allocatedStock: number;
  currentStockOnPlatform: number;
  lastSyncedAt?: string;
}

export interface PlatformConnection {
  id: number;
  platformType: string;
  isActive: boolean;
  lastSyncAt?: string;
  lastOrderFetchAt?: string;
  createdAt: string;
}

// Internal processing status for orders
export type InternalProcessingStatus =
  | 'New'
  | 'Processing'
  | 'StockDeducted'
  | 'StockRefunded'
  | 'PartiallyProcessed'
  | 'Skipped'
  | 'Failed';

export interface Order {
  id: number;
  platformOrderId: string;
  orderNumber: string;
  platformConnectionId: number;
  platformType: string;
  orderDate: string;
  status: string;
  // Internal processing status - tracks our system's handling of the order
  internalStatus: InternalProcessingStatus;
  processedAt?: string;
  processedItemCount: number;
  processingError?: string;
  totalAmount: number;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  shippingAddress?: string;
  notes?: string;
  createdAt: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: number;
  productName: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

