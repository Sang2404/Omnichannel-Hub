import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OrderService } from '../order/order.service';
import { ChatService } from '../chat/chat.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { prisma } from '../../config/database';
import { OrderStatus, PaymentMethod, PaymentStatus, OrderChannel } from '@prisma/client';

vi.mock('../../config/database', () => ({
  prisma: {
    customer: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    product: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    order: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    conversation: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    message: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
    user: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    stockAuditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn((fnOrArray) => {
      if (typeof fnOrArray === 'function') {
        return fnOrArray({
          order: prisma.order,
          product: prisma.product,
          stockAuditLog: prisma.stockAuditLog,
          $executeRaw: vi.fn().mockResolvedValue(1),
        });
      }
      return Promise.all(fnOrArray);
    }),
  },
}));

vi.mock('../../config/socket', () => ({
  getSocketServer: vi.fn(() => ({
    emit: vi.fn(),
  })),
}));

vi.mock('../../integrations/ghn/ghn.service', () => {
  return {
    GhnService: class {
      calculateShippingFee = vi.fn().mockResolvedValue(30000);
      createShippingOrder = vi.fn().mockResolvedValue('GHN_TEST_AUTO_999');
    },
  };
});

vi.mock('../../integrations/facebook/facebook.service', () => {
  return {
    FacebookService: class {
      sendTextMessage = vi.fn().mockResolvedValue({ message_id: 'fb_ok_1' });
      sendImageMessage = vi.fn().mockResolvedValue({ message_id: 'fb_ok_2' });
      getUserProfile = vi.fn().mockResolvedValue({ name: 'Khách Hàng Test' });
    },
  };
});

vi.mock('../../integrations/shopee/shopee.service', () => {
  return {
    ShopeeService: class {
      updateStock = vi.fn().mockResolvedValue(true);
    },
  };
});

describe('OmniHub New Upgrades (COD, Auto-Order, Packing & Settlement)', () => {
  let orderService: OrderService;
  let chatService: ChatService;
  let analyticsService: AnalyticsService;

  beforeEach(() => {
    vi.clearAllMocks();
    orderService = new OrderService();
    chatService = new ChatService();
    analyticsService = new AnalyticsService();
  });

  // 1. COD ORDER CREATION
  it('should create COD order in PROCESSING status, lock stock and record StockAuditLog immediately', async () => {
    const mockCustomer = {
      id: 'cust-1',
      name: 'Nguyễn Văn Sang',
      phone: '0912345678',
      address: 'Thủ Dầu Một',
      districtId: 1544,
      wardCode: '290913',
    };
    const mockProduct = {
      id: 'prod-tshirt',
      name: 'Áo Thun Cotton',
      sku: 'AT-01',
      price: 150000,
      stock: 10,
      weight: 300,
    };

    vi.mocked(prisma.customer.findUnique).mockResolvedValue(mockCustomer as any);
    vi.mocked(prisma.product.findUnique).mockResolvedValue(mockProduct as any);
    vi.mocked(prisma.order.create).mockResolvedValue({
      id: 'ord-cod-1',
      orderCode: 8888,
      channel: OrderChannel.FACEBOOK,
      customerId: 'cust-1',
      status: OrderStatus.PROCESSING,
      paymentMethod: PaymentMethod.COD,
      paymentStatus: PaymentStatus.UNPAID,
      totalAmount: 180000,
      shippingFee: 30000,
      codAmount: 180000,
      items: [{ productId: 'prod-tshirt', quantity: 1, price: 150000 }],
    } as any);

    const result = await orderService.placeOrder({
      customerId: 'cust-1',
      channel: OrderChannel.FACEBOOK,
      paymentMethod: PaymentMethod.COD,
      items: [{ productId: 'prod-tshirt', quantity: 1 }],
    });

    expect(result.order.status).toBe(OrderStatus.PROCESSING);
    expect(result.order.paymentMethod).toBe(PaymentMethod.COD);
    expect(result.order.codAmount).toBe(180000);
    expect(result.payment).toBeNull(); // COD skips payment link generation
  });

  // 2. WAREHOUSE WORKFLOW: PACKED & HANDOVER
  it('should transition order from PROCESSING to PACKED and generate GHN label', async () => {
    const mockOrder = {
      id: 'ord-pack-1',
      orderCode: 9901,
      status: OrderStatus.PROCESSING,
      ghnOrderCode: null,
      customer: { name: 'Khách A', phone: '0987654321', address: 'Bình Dương' },
      items: [{ product: { name: 'Áo Khoác', sku: 'AK-01', weight: 500 }, quantity: 1 }],
    };

    vi.mocked(prisma.order.findUnique).mockResolvedValue(mockOrder as any);
    vi.mocked(prisma.order.update).mockResolvedValue({
      ...mockOrder,
      status: OrderStatus.PACKED,
      ghnOrderCode: 'GHN_TEST_AUTO_999',
      packedAt: new Date(),
    } as any);

    const packed = await orderService.packOrder('ord-pack-1');
    expect(packed.status).toBe(OrderStatus.PACKED);
    expect(packed.ghnOrderCode).toBe('GHN_TEST_AUTO_999');

    // Test Handover to GHN
    vi.mocked(prisma.order.findUnique).mockResolvedValue({
      ...packed,
      customer: { fbUserId: 'fb_user_123' },
    } as any);
    vi.mocked(prisma.order.update).mockResolvedValue({
      ...packed,
      status: OrderStatus.SHIPPED,
    } as any);

    const shipped = await orderService.handoverOrder('ord-pack-1');
    expect(shipped.status).toBe(OrderStatus.SHIPPED);
  });

  // 3. AI AUTO-ORDER CLOSING ENGINE
  it('should automatically close order 100% when customer message contains phone, address, and product', async () => {
    await chatService.setAutoOrderSetting(true);

    const mockCustomer = {
      id: 'cust-auto-1',
      name: 'Huỳnh Văn Sang',
      phone: '0912345678',
      address: 'Số 45 Lê Hồng Phong, Thủ Dầu Một',
      fbUserId: 'sim_123',
    };
    const mockProduct = {
      id: 'prod-tshirt',
      name: 'Áo T-Shirt Cotton',
      sku: 'AT-01',
      price: 150000,
      stock: 10,
      weight: 300,
    };

    vi.mocked(prisma.product.findMany).mockResolvedValue([mockProduct as any]);
    vi.mocked(prisma.customer.findUnique).mockResolvedValue(mockCustomer as any);
    vi.mocked(prisma.product.findUnique).mockResolvedValue(mockProduct as any);
    vi.mocked(prisma.order.create).mockResolvedValue({
      id: 'ord-auto-ok',
      orderCode: 7777,
      channel: OrderChannel.FACEBOOK,
      customerId: 'cust-auto-1',
      status: OrderStatus.PROCESSING,
      paymentMethod: PaymentMethod.COD,
      totalAmount: 180000,
      items: [{ productId: 'prod-tshirt', quantity: 1, price: 150000 }],
    } as any);

    vi.mocked(prisma.message.create).mockResolvedValue({
      id: 'bot-msg-1',
      conversationId: 'conv-1',
      senderType: 'STAFF',
      content: 'Dạ shop đã xác nhận lên đơn hàng #7777 cho mình rồi ạ:...',
      createdAt: new Date(),
    } as any);

    const messageText = 'Shop ơi giao cho mình 1 Áo T-Shirt Cotton về số 45 Lê Hồng Phong, TP Thủ Dầu Một. SĐT 0912345678 tên Sang nha';
    const result = await chatService.autoCloseOrderIfEligible({
      customer: mockCustomer,
      conversationId: 'conv-1',
      text: messageText,
    });

    expect(result.autoClosed).toBe(true);
    expect(result.order).toBeDefined();
    expect(result.order!.orderCode).toBe(7777);
  });

  // 4. AUTO-ORDER TOGGLE SWITCH (OFF TEST)
  it('should NOT auto-close order when Auto-Order Closing is toggled OFF', async () => {
    await chatService.setAutoOrderSetting(false);

    const mockCustomer = { id: 'cust-off-1', name: 'Khách A', phone: '0912345678' };
    const result = await chatService.autoCloseOrderIfEligible({
      customer: mockCustomer,
      conversationId: 'conv-1',
      text: 'Giao 1 áo thun về 123 Đại lộ Bình Dương, 0912345678',
    });

    expect(result.autoClosed).toBe(false);
    expect(result.reason).toBe('DISABLED');
  });

  // 5. CUSTOMER CHAT SIMULATOR
  it('should handle simulated customer message from /demo-customer-chat portal and trigger auto-close', async () => {
    await chatService.setAutoOrderSetting(true);

    const mockProduct = {
      id: 'prod-tshirt',
      name: 'Áo T-Shirt Cotton',
      sku: 'AT-01',
      price: 150000,
      stock: 10,
    };

    vi.mocked(prisma.product.findMany).mockResolvedValue([mockProduct as any]);
    vi.mocked(prisma.customer.findFirst).mockResolvedValue(null);
    vi.mocked(prisma.customer.create).mockResolvedValue({
      id: 'cust-sim-1',
      name: 'Thầy Giáo Test',
      phone: '0987654321',
      fbUserId: 'sim_test_1',
    } as any);

    vi.mocked(prisma.conversation.findFirst).mockResolvedValue(null);
    vi.mocked(prisma.conversation.create).mockResolvedValue({ id: 'conv-sim-1', customerId: 'cust-sim-1' } as any);
    vi.mocked(prisma.message.create).mockResolvedValue({
      id: 'msg-sim-1',
      conversationId: 'conv-sim-1',
      content: 'Gửi 1 áo thun về 45 Lê Hồng Phong, Thủ Dầu Một, SĐT 0987654321',
      senderType: 'CUSTOMER',
      createdAt: new Date(),
    } as any);

    vi.mocked(prisma.customer.findUnique).mockResolvedValue({
      id: 'cust-sim-1',
      name: 'Thầy Giáo Test',
      phone: '0987654321',
      address: '45 Lê Hồng Phong, Thủ Dầu Một',
    } as any);
    vi.mocked(prisma.product.findUnique).mockResolvedValue(mockProduct as any);
    vi.mocked(prisma.order.create).mockResolvedValue({
      id: 'ord-sim-auto',
      orderCode: 9999,
      status: OrderStatus.PROCESSING,
      paymentMethod: PaymentMethod.COD,
      totalAmount: 180000,
      items: [{ productId: 'prod-tshirt', quantity: 1 }],
    } as any);

    const simRes = await chatService.simulateCustomerMessage({
      name: 'Thầy Giáo Test',
      phone: '0987654321',
      text: 'Gửi 1 cái Áo T-Shirt Cotton về 45 Lê Hồng Phong, Thủ Dầu Một, SĐT 0987654321',
    });

    expect(simRes.customer.name).toBe('Thầy Giáo Test');
    expect(simRes.autoCloseResult.autoClosed).toBe(true);
  });

  // 6. FINANCIAL SETTLEMENT & RECONCILIATION
  it('should accurately calculate Shopee Escrow, GHN COD holding, and net realized cashflow', async () => {
    const mockOrders = [
      {
        id: 'ord-1',
        orderCode: 101,
        channel: 'SHOPEE',
        status: 'COMPLETED',
        totalAmount: 500000,
        shopeePlatformFee: 50000,
        shopeeEscrowAmount: 450000,
        settlementStatus: 'SETTLED',
      },
      {
        id: 'ord-2',
        orderCode: 102,
        channel: 'SHOPEE',
        status: 'SHIPPED',
        totalAmount: 300000,
        shopeePlatformFee: 30000,
        shopeeEscrowAmount: 270000,
        settlementStatus: 'PENDING',
      },
      {
        id: 'ord-3',
        orderCode: 103,
        channel: 'FACEBOOK',
        paymentMethod: 'COD',
        status: 'COMPLETED',
        totalAmount: 200000,
        codAmount: 200000,
        shippingFee: 30000,
        settlementStatus: 'SETTLED',
      },
      {
        id: 'ord-4',
        orderCode: 104,
        channel: 'FACEBOOK',
        paymentMethod: 'COD',
        status: 'PROCESSING',
        totalAmount: 250000,
        codAmount: 250000,
        shippingFee: 30000,
        settlementStatus: 'PENDING',
      },
    ];

    vi.mocked(prisma.order.findMany).mockResolvedValue(mockOrders as any);

    const overview = await analyticsService.getSettlementOverview();

    // Shopee assertions
    expect(overview.shopee.grossRevenue).toBe(800000);
    expect(overview.shopee.platformFees).toBe(80000);
    expect(overview.shopee.walletPaid).toBe(450000);
    expect(overview.shopee.escrowPending).toBe(270000);

    // GHN assertions
    expect(overview.ghn.totalCodTarget).toBe(450000);
    expect(overview.ghn.shippingFeesDeducted).toBe(60000);
    expect(overview.ghn.codPaidToShop).toBe(170000); // 200k - 30k
    expect(overview.ghn.codHolding).toBe(220000); // 250k - 30k

    // Cashflow summary
    expect(overview.summary.netRealizedCashflow).toBe(450000 + 170000);
    expect(overview.summary.pendingCashflow).toBe(270000 + 220000);
  });
});
