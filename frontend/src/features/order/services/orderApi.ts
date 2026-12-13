import { axiosClient } from '../../../core/api/axiosClient';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'PACKED'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'RETURNED';

export type PaymentMethod = 'COD' | 'VIETQR';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';
export type SettlementStatus = 'PENDING' | 'SETTLED' | 'DISPUTED';

export type OrderChannel = 'FACEBOOK' | 'SHOPEE';

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId?: string | null;
  quantity: number;
  price: number;
  product: {
    sku: string;
    name: string;
    imageUrl?: string | null;
  };
  variant?: {
    id: string;
    sku: string;
    size?: string | null;
    color?: string | null;
  } | null;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  fbUserId?: string;
}

export interface Order {
  id: string;
  orderCode: number;
  channel: OrderChannel;
  customerId: string;
  customer: Customer;
  status: OrderStatus;
  totalAmount: number;
  shippingFee: number;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  payosPaymentId?: string;
  ghnOrderCode?: string;
  shopeeOrderId?: string;
  settlementStatus?: SettlementStatus;
  codAmount?: number;
  platformFee?: number;
  netPayout?: number;
  packedAt?: string;
  shippedAt?: string;
  completedAt?: string;
  returnedAt?: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderInput {
  customerId: string;
  channel?: OrderChannel;
  paymentMethod?: PaymentMethod;
  shippingFee?: number;
  items: {
    productId: string;
    variantId?: string;
    quantity: number;
  }[];
}

export const orderApi = {
  getOrders: async (status?: string, limit: number = 200): Promise<{ success: boolean; data: Order[] }> => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (limit) params.append('limit', String(limit));
    const query = params.toString() ? `?${params.toString()}` : '';
    return axiosClient.get(`/orders${query}`);
  },
  getOrderById: async (id: string): Promise<{ success: boolean; data: Order }> => {
    return axiosClient.get(`/orders/${id}`);
  },
  createOrder: async (input: CreateOrderInput): Promise<{ success: boolean; data: Order }> => {
    return axiosClient.post('/orders', input);
  },
  updateStatus: async (id: string, status: OrderStatus): Promise<{ success: boolean; data: Order }> => {
    return axiosClient.patch(`/orders/${id}/status`, { status });
  },
  packOrder: async (id: string): Promise<{ success: boolean; data: Order }> => {
    return axiosClient.post(`/orders/${id}/pack`);
  },
  handoverOrder: async (id: string): Promise<{ success: boolean; data: Order }> => {
    return axiosClient.post(`/orders/${id}/handover`);
  },
  remindPayment: async (id: string): Promise<{ success: boolean; data: any }> => {
    return axiosClient.post(`/orders/${id}/remind-payment`);
  },
};

