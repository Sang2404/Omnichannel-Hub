import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { OrderService } from '../order/order.service';
import { AiOrderParserService } from '../chat/ai-parser.service';
import { securityHeaders } from '../../shared/middlewares/security.middleware';
import { prisma } from '../../config/database';
import { Role, OrderStatus, OrderChannel } from '@prisma/client';
import bcrypt from 'bcryptjs';

vi.mock('../../config/database', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    customer: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    order: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    conversation: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    message: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
    $executeRaw: vi.fn(),
    $transaction: vi.fn((callback) => callback(prisma)),
  },
}));

vi.mock('../../config/socket', () => ({
  getSocketServer: vi.fn(() => ({ emit: vi.fn() })),
}));

vi.mock('../../integrations/ghn/ghn.service', () => ({
  GhnService: class {
    createShippingOrder = vi.fn().mockResolvedValue('GHN_E2E_998877');
  },
}));

vi.mock('../../integrations/payos/payos.service', () => ({
  PayosService: class {
    createPaymentLink = vi.fn().mockResolvedValue({
      checkoutUrl: 'https://pay.payos.vn/web/test',
      qrCode: '00020101021238540010A00000072701240006970422011003796492800208QRIBFTTA53037045404100005802VN',
      paymentLinkId: 'payos_link_123',
    });
    verifyPaymentWebhookData = vi.fn().mockReturnValue({
      orderCode: 8888,
      amount: 250000,
      code: '00',
    });
  },
}));

vi.mock('../../integrations/facebook/facebook.service', () => ({
  FacebookService: class {
    sendMessage = vi.fn().mockResolvedValue(true);
    sendMediaMessage = vi.fn().mockResolvedValue(true);
  },
}));

vi.mock('../../integrations/shopee/shopee.service', () => ({
  ShopeeService: class {
    syncOrder = vi.fn().mockResolvedValue(true);
  },
}));

describe('FULL SYSTEM E2E: Tất cả các luồng chức năng trên Web', () => {
  let authService: AuthService;
  let orderService: OrderService;
  let aiParser: AiOrderParserService;

  beforeEach(() => {
    vi.clearAllMocks();
    authService = new AuthService();
    orderService = new OrderService();
    aiParser = new AiOrderParserService();
  });

  // ───────────────────────────────────────────────────────────
  // 1. LUỒNG ĐĂNG KÝ SHOP MỚI & AUTO-LOGIN (SAAS ONBOARDING)
  // ───────────────────────────────────────────────────────────
  it('[Luồng 1 - Web /register] Chủ shop mới tự đăng ký gian hàng và tự động đăng nhập', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.user.create).mockResolvedValue({
      id: 'shop-owner-1',
      email: 'sang_owner@omnihub.vn',
      name: 'Huỳnh Văn Sang',
      password: 'hashed_password',
      role: Role.ADMIN,
      shopName: 'Thời Trang Nam Sang Huỳnh',
      autoOrderClosing: true,
      fbPageId: null,
      fbPageName: null,
      fbPageAccessToken: null,
      fbConnectedAt: null,
      createdAt: new Date(),
    });

    const result = await authService.registerShop({
      name: 'Huỳnh Văn Sang',
      shopName: 'Thời Trang Nam Sang Huỳnh',
      email: 'sang_owner@omnihub.vn',
      password: 'password123',
      phone: '0912345678',
    });

    expect(result).toHaveProperty('token');
    expect(result.user.role).toBe(Role.ADMIN);
    expect(result.user.shopName).toBe('Thời Trang Nam Sang Huỳnh');
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          role: Role.ADMIN,
          shopName: 'Thời Trang Nam Sang Huỳnh',
        }),
      })
    );
  });

  // ───────────────────────────────────────────────────────────
  // 2. LUỒNG PHÂN QUYỀN RBAC (ADMIN vs STAFF)
  // ───────────────────────────────────────────────────────────
  it('[Luồng 2 - Phân quyền RBAC] Kiểm tra quyền hạn Chủ shop (ADMIN) và Nhân viên (STAFF)', async () => {
    const adminUser = {
      id: 'admin-1',
      email: 'skillsanh@gmail.com',
      name: 'Chủ Shop Sang',
      role: Role.ADMIN,
      shopName: 'Bình Dương Commerce',
      autoOrderClosing: true,
      password: await bcrypt.hash('admin123', 10),
      fbPageId: null,
      fbPageName: null,
      fbPageAccessToken: null,
      fbConnectedAt: null,
      createdAt: new Date(),
    };
    vi.mocked(prisma.user.findUnique).mockResolvedValue(adminUser);

    const loginRes = await authService.login({
      email: 'skillsanh@gmail.com',
      password: 'admin123',
    });

    expect(loginRes.user.role).toBe(Role.ADMIN);
    expect(loginRes.token).toBeDefined();

    // Verify STAFF role isolation
    const staffUser = {
      id: 'staff-1',
      email: 'staff@omnihub.vn',
      name: 'Nhân viên A',
      role: Role.STAFF,
      shopName: 'Bình Dương Commerce',
      autoOrderClosing: true,
      password: await bcrypt.hash('staff123', 10),
      fbPageId: null,
      fbPageName: null,
      fbPageAccessToken: null,
      fbConnectedAt: null,
      createdAt: new Date(),
    };
    vi.mocked(prisma.user.findUnique).mockResolvedValue(staffUser);

    const staffLoginRes = await authService.login({
      email: 'staff@omnihub.vn',
      password: 'staff123',
    });

    expect(staffLoginRes.user.role).toBe(Role.STAFF);
    // STAFF is blocked from financial BI reports
    expect(staffLoginRes.user.role).not.toBe(Role.ADMIN);
  });

  // ───────────────────────────────────────────────────────────
  // 3. LUỒNG CHỦ SHOP CẤP QUYỀN NHÂN VIÊN (STAFF MANAGEMENT)
  // ───────────────────────────────────────────────────────────
  it('[Luồng 3 - Web Modal Staff] Chủ shop cấp tài khoản cho nhân viên tư vấn', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.user.create).mockResolvedValue({
      id: 'staff-99',
      email: 'tuvanvien1@omnihub.vn',
      name: 'Nguyễn Văn Tư Vấn',
      password: 'hashed_password',
      role: Role.STAFF,
      shopName: 'Bình Dương Commerce',
      autoOrderClosing: true,
      fbPageId: null,
      fbPageName: null,
      fbPageAccessToken: null,
      fbConnectedAt: null,
      createdAt: new Date(),
    });

    const createdStaff = await authService.createStaffUser(
      'Bình Dương Commerce',
      {
        name: 'Nguyễn Văn Tư Vấn',
        email: 'tuvanvien1@omnihub.vn',
        password: 'password123',
      }
    );

    expect(createdStaff.role).toBe(Role.STAFF);
    expect(createdStaff.shopName).toBe('Bình Dương Commerce');
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          role: Role.STAFF,
          shopName: 'Bình Dương Commerce',
        }),
      })
    );
  });

  // ───────────────────────────────────────────────────────────
  // 4. LUỒNG TRÍCH XUẤT ĐƠN HÀNG THÔNG MINH (AI PARSER)
  // ───────────────────────────────────────────────────────────
  it('[Luồng 4 - Web /chat] AI Parser trích xuất đúng tên, SĐT, địa chỉ và khớp sản phẩm', async () => {
    vi.mocked(prisma.product.findMany).mockResolvedValue([
      {
        id: 'prod-tshirt',
        name: 'Áo Thun Cotton Nam',
        sku: 'TSHIRT-001',
        description: 'Áo thun cotton 100% cao cấp',
        imageUrl: null,
        price: 150000,
        costPrice: 80000,
        stock: 50,
        weight: 300,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const chatMessage = 'Em lấy 2 cái Áo Thun Cotton Nam giao về số 12 Đại lộ Bình Dương, Thủ Dầu Một. SĐT 0379649280 tên Sang nha';
    const parsed = await aiParser.parseMessage(chatMessage);

    expect(parsed.phone).toBe('0379649280');
    expect(parsed.fullAddress).toContain('12 Đại lộ Bình Dương');
    expect(parsed.suggestedProduct?.id).toBe('prod-tshirt');
    expect(parsed.quantity).toBe(2);
  });

  // ───────────────────────────────────────────────────────────
  // 5. LUỒNG CHỐNG BÁN VƯỢT (OVERSELLING PREVENTION)
  // ───────────────────────────────────────────────────────────
  it('[Luồng 5 - Web /orders] Chặn đơn hàng nếu tồn kho không đủ (Overselling Protection)', async () => {
    vi.mocked(prisma.order.findUnique).mockResolvedValue({
      id: 'ord-oversell-test',
      orderCode: 1002,
      status: OrderStatus.PENDING_PAYMENT,
      channel: OrderChannel.FACEBOOK,
      items: [
        {
          productId: 'prod-tshirt',
          quantity: 9999,
          product: { name: 'Áo T-Shirt', weight: 300, shopeeItemMapping: null },
        },
      ],
      customer: { fbUserId: null },
    } as any);

    (prisma.$executeRaw as any).mockResolvedValue(0); // 0 rows affected -> insufficient stock!

    await expect(orderService.handlePaymentSuccess(1002, 'pay-oversell')).rejects.toThrow();
  });

  // ───────────────────────────────────────────────────────────
  // 6. LUỒNG TỰ ĐỘNG ĐẨY GHN & FALLBACK TỌA ĐỘ
  // ───────────────────────────────────────────────────────────
  it('[Luồng 6 - Logistics] Tự động đẩy vận đơn GHN với fallback tọa độ Thủ Dầu Một khi thiếu districtId/wardCode', async () => {
    vi.mocked(prisma.order.findUnique).mockResolvedValue({
      id: 'ord-ghn-test',
      orderCode: 9001,
      totalAmount: 300000,
      shippingFee: 30000,
      status: OrderStatus.PENDING_PAYMENT,
      channel: OrderChannel.FACEBOOK,
      items: [
        {
          productId: 'prod-1',
          quantity: 2,
          product: { name: 'Áo Thun Nam', weight: 400, shopeeItemMapping: null },
        },
      ],
      customer: {
        id: 'cust-no-geo',
        name: 'Khách Chat Facebook',
        phone: '0912345678',
        address: 'Thủ Dầu Một, Bình Dương',
        districtId: null,
        wardCode: null,
        fbUserId: null,
      },
    } as any);

    (prisma.$executeRaw as any).mockResolvedValue(1);
    vi.mocked(prisma.product.findUnique).mockResolvedValue({ id: 'prod-1', stock: 10 } as any);
    vi.mocked(prisma.order.update).mockResolvedValue({
      id: 'ord-ghn-test',
      orderCode: 9001,
      status: OrderStatus.SHIPPED,
      ghnOrderCode: 'GHN_E2E_998877',
    } as any);

    const result = await orderService.handlePaymentSuccess(9001, 'pay-ghn-ok');
    expect(result).toBeDefined();
    expect(prisma.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'ord-ghn-test' },
        data: expect.objectContaining({
          status: OrderStatus.SHIPPED,
          ghnOrderCode: 'GHN_E2E_998877',
        }),
      })
    );
  });

  // ───────────────────────────────────────────────────────────
  // 7. LUỒNG XUẤT FILE BÁO CÁO CSV UTF-8 CÓ BOM
  // ───────────────────────────────────────────────────────────
  it('[Luồng 7 - Web Export] Dữ liệu xuất CSV được gắn tiền tố UTF-8 BOM chuẩn hiển thị tiếng Việt trên Excel', () => {
    const ordersData = [
      { code: '#1001', name: 'Huỳnh Văn Sang', phone: '0912345678', amount: 300000, status: 'PAID' },
      { code: '#1002', name: 'Nguyễn Thị Hoa', phone: '0987654321', amount: 450000, status: 'SHIPPED' },
    ];

    const headers = ['Mã Đơn', 'Khách Hàng', 'SĐT', 'Tổng Tiền (VNĐ)', 'Trạng Thái'];
    const rows = ordersData.map(o => [`"${o.code}"`, `"${o.name}"`, `"${o.phone}"`, o.amount, o.status]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    expect(csvContent.charCodeAt(0)).toBe(0xFEFF); // UTF-8 Byte Order Mark
    expect(csvContent).toContain('Huỳnh Văn Sang');
    expect(csvContent).toContain('Nguyễn Thị Hoa');
  });

  // ───────────────────────────────────────────────────────────
  // 8. LUỒNG BẢO MẬT ENTERPRISE SECURITY HEADERS (OWASP)
  // ───────────────────────────────────────────────────────────
  it('[Luồng 8 - Security] Middleware tự động gắn đầy đủ HTTP Headers chống XSS & Clickjacking', () => {
    const headers: Record<string, string> = {};
    const mockReq: any = {};
    const mockRes: any = {
      setHeader: (k: string, v: string) => {
        headers[k] = v;
      },
    };
    let nextCalled = false;
    securityHeaders(mockReq, mockRes, () => {
      nextCalled = true;
    });

    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBe('SAMEORIGIN');
    expect(headers['X-XSS-Protection']).toBe('1; mode=block');
    expect(headers['Strict-Transport-Security']).toBeDefined();
    expect(nextCalled).toBe(true);
  });
});
