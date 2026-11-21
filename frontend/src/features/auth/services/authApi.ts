import { axiosClient } from '../../../core/api/axiosClient';
import type { User } from '../authSlice';

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: User;
  };
}

export interface RegisterShopData {
  name: string;
  shopName: string;
  email: string;
  password: string;
  phone?: string;
}

export interface CreateStaffData {
  name: string;
  email: string;
  password: string;
}

export const authApi = {
  login: async (credentials: { email: string; password: string }): Promise<LoginResponse> => {
    return axiosClient.post('/auth/login', credentials);
  },
  registerShop: async (data: RegisterShopData): Promise<LoginResponse> => {
    return axiosClient.post('/auth/register-shop', data);
  },
  getProfile: async () => {
    return axiosClient.get('/auth/profile');
  },
  createStaff: async (data: CreateStaffData) => {
    return axiosClient.post('/auth/staff', data);
  },
  listStaff: async () => {
    return axiosClient.get('/auth/staff');
  },
};
