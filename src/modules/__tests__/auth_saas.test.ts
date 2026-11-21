import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { prisma } from '../../config/database';
import { Role } from '@prisma/client';

vi.mock('../../config/database', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

describe('Auth Service — SaaS Lite Onboarding', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService();
    vi.clearAllMocks();
  });

  describe('registerShop()', () => {
    it('should successfully register a new shop owner with role ADMIN and return token', async () => {
      (prisma.user.findUnique as any).mockResolvedValue(null);
      (prisma.user.create as any).mockResolvedValue({
        id: 'new-owner-id',
        email: 'owner@fashionhub.vn',
        password: 'hashedpassword',
        name: 'Huỳnh Văn Sang',
        role: Role.ADMIN,
        shopName: 'Thời Trang Sang Huỳnh',
      });

      const result = await authService.registerShop({
        name: 'Huỳnh Văn Sang',
        email: 'owner@fashionhub.vn',
        password: 'password123',
        shopName: 'Thời Trang Sang Huỳnh',
      });

      expect(result).toHaveProperty('token');
      expect(result.user).toEqual({
        id: 'new-owner-id',
        email: 'owner@fashionhub.vn',
        name: 'Huỳnh Văn Sang',
        role: Role.ADMIN,
        shopName: 'Thời Trang Sang Huỳnh',
      });
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'owner@fashionhub.vn',
            name: 'Huỳnh Văn Sang',
            role: Role.ADMIN,
            shopName: 'Thời Trang Sang Huỳnh',
          }),
        })
      );
    });

    it('should reject registration if email is already taken', async () => {
      (prisma.user.findUnique as any).mockResolvedValue({ id: 'existing-id' });

      await expect(
        authService.registerShop({
          name: 'Huỳnh Văn Sang',
          email: 'existing@fashionhub.vn',
          password: 'password123',
          shopName: 'Shop A',
        })
      ).rejects.toThrow(/Email này đã được sử dụng/);
    });
  });

  describe('createStaffUser()', () => {
    it('should create a staff user bound to the shop name of the owner', async () => {
      (prisma.user.findUnique as any).mockResolvedValue(null);
      (prisma.user.create as any).mockResolvedValue({
        id: 'staff-id-1',
        email: 'staff1@fashionhub.vn',
        password: 'hashedpassword',
        name: 'Nhân Viên Tư Vấn',
        role: Role.STAFF,
        shopName: 'Thời Trang Sang Huỳnh',
      });

      const result = await authService.createStaffUser('Thời Trang Sang Huỳnh', {
        name: 'Nhân Viên Tư Vấn',
        email: 'staff1@fashionhub.vn',
        password: 'password123',
      });

      expect(result).toEqual({
        id: 'staff-id-1',
        email: 'staff1@fashionhub.vn',
        name: 'Nhân Viên Tư Vấn',
        role: Role.STAFF,
        shopName: 'Thời Trang Sang Huỳnh',
      });
    });
  });
});
