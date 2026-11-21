import { z } from 'zod';
import { Role } from '@prisma/client';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(1, 'Name is required'),
  role: z.nativeEnum(Role).default(Role.STAFF),
});

export const registerShopSchema = z.object({
  name: z.string().min(2, 'Tên người dùng phải từ 2 ký tự'),
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu phải từ 6 ký tự'),
  shopName: z.string().min(2, 'Tên cửa hàng phải từ 2 ký tự'),
  phone: z.string().optional(),
});

export const createStaffSchema = z.object({
  name: z.string().min(2, 'Tên nhân viên phải từ 2 ký tự'),
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu phải từ 6 ký tự'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});
