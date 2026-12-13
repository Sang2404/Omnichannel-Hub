import { axiosClient } from '../../../core/api/axiosClient';

export interface ShopeeMapping {
  id: string;
  productId: string;
  shopeeItemId: string | number;
  shopeePrice: number;
}

export interface ProductVariant {
  id?: string;
  productId?: string;
  sku: string;
  size?: string | null;
  color?: string | null;
  price: number;
  costPrice?: number;
  stock: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  imageUrl?: string | null;
  price: number;
  costPrice?: number;
  stock: number;
  weight: number;
  shopeeItemMapping?: ShopeeMapping | null;
  variants?: ProductVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface StockAuditLogItem {
  id: string;
  productId: string;
  variantId?: string | null;
  orderId?: string | null;
  changeQty: number;
  previousStock: number;
  newStock: number;
  type: string;
  note?: string | null;
  createdAt: string;
  variant?: {
    id: string;
    sku: string;
    size?: string | null;
    color?: string | null;
  } | null;
  order?: {
    orderCode: number;
    status: string;
    paymentMethod: string;
  } | null;
}

export interface CreateProductInput {
  sku: string;
  name: string;
  description?: string;
  imageUrl?: string;
  price: number;
  costPrice?: number;
  stock: number;
  weight?: number;
  shopeeItemId?: number | string;
  shopeePrice?: number;
  variants?: ProductVariant[];
}

export const productApi = {
  getProducts: async (): Promise<{ success: boolean; data: Product[] }> => {
    return axiosClient.get('/products');
  },
  getProductById: async (id: string): Promise<{ success: boolean; data: Product }> => {
    return axiosClient.get(`/products/${id}`);
  },
  createProduct: async (input: CreateProductInput): Promise<{ success: boolean; data: Product }> => {
    return axiosClient.post('/products', input);
  },
  updateProduct: async (id: string, input: Partial<CreateProductInput>): Promise<{ success: boolean; data: Product }> => {
    return axiosClient.put(`/products/${id}`, input);
  },
  deleteProduct: async (id: string): Promise<{ success: boolean; message: string }> => {
    return axiosClient.delete(`/products/${id}`);
  },
  getStockLogs: async (id: string): Promise<{ success: boolean; data: StockAuditLogItem[] }> => {
    return axiosClient.get(`/products/${id}/stock-logs`);
  },
  adjustStock: async (
    id: string,
    input: { variantId?: string; changeQty: number; type?: 'MANUAL_IMPORT' | 'STOCK_ADJUST'; note?: string }
  ): Promise<{ success: boolean; data: Product }> => {
    return axiosClient.post(`/products/${id}/adjust-stock`, input);
  },
};
