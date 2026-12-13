import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductService } from '../product/product.service';
import { OrderService } from '../order/order.service';
import { ChatService } from '../chat/chat.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { prisma } from '../../config/database';
import { OrderStatus, PaymentStatus, OrderChannel } from '@prisma/client';

vi.mock('../../config/database', () => ({
  prisma: {
    customer: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    product: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    productVariant: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
    order: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    conversation: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    message: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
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
          productVariant: (prisma as any).productVariant,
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

vi.mock('../../integrations/ghn/ghn.service', () => ({
  GhnService: class {
    calculateShippingFee = vi.fn().mockResolvedValue(30000);
    createShippingOrder = vi.fn().mockResolvedValue('GHN_V2_TRACK_001');
  },
}));

vi.mock('../../integrations/facebook/facebook.service', () => ({
  FacebookService: class {
    sendTextMessage = vi.fn().mockResolvedValue({ message_id: 'fb_v2_1' });
    sendImageMessage = vi.fn().mockResolvedValue({ message_id: 'fb_v2_2' });
  },
}));

vi.mock('../../integrations/shopee/shopee.service', () => ({
  ShopeeService: class {
    updateStock = vi.fn().mockResolvedValue(true);
  },
}));

describe('OmniHub v2 Closed-Loop Features Verification', () => {
  let productService: ProductService;
  let orderService: OrderService;
  let chatService: ChatService;
  let analyticsService: AnalyticsService;

  beforeEach(() => {
    vi.clearAllMocks();
    productService = new ProductService();
    orderService = new OrderService();
    chatService = new ChatService();
    analyticsService = new AnalyticsService();
  });

  // 1. OMNICHANNEL INBOX & PHONE COMMENT HIDING + PRODUCT CARD
  it('simulates FB_LIVESTREAM comment, hides phone-leaking comment, and sends PRODUCT_CARD', async () => {
    await chatService.setAutoOrderSetting(false);

    vi.mocked(prisma.customer.findFirst).mockResolvedValue({
      id: 'cust-live-1',
      name: 'Huỳnh Văn Khá',
      phone: '0933888999',
    } as any);
    vi.mocked(prisma.conversation.findFirst).mockResolvedValue(null);
    vi.mocked(prisma.conversation.create).mockResolvedValue({
      id: 'conv-live-1',
      customerId: 'cust-live-1',
      channel: 'FB_LIVESTREAM',
      postTitle: 'LIVESTREAM XẢ KHO',
      unreadCount: 0,
    } as any);
    vi.mocked(prisma.message.create).mockResolvedValue({
      id: 'msg-comment-phone',
      conversationId: 'conv-live-1',
      senderType: 'CUSTOMER',
      content: 'Chốt áo khoác size L SĐT 0933888999',
      isHidden: false,
      createdAt: new Date(),
    } as any);

    const simResult = await chatService.simulateCustomerMessage({
      name: 'Huỳnh Văn Khá',
      phone: '0933888999',
      channel: 'FB_LIVESTREAM',
      postTitle: 'LIVESTREAM XẢ KHO',
      text: 'Chốt áo khoác size L SĐT 0933888999',
    });

    expect(simResult.conversation.id).toBe('conv-live-1');
    expect(prisma.conversation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          channel: 'FB_LIVESTREAM',
          postTitle: 'LIVESTREAM XẢ KHO',
        }),
      })
    );

    // Hide the comment containing phone number
    vi.mocked(prisma.message.findUnique).mockResolvedValue({
      id: 'msg-comment-phone',
      conversationId: 'conv-live-1',
      isHidden: false,
    } as any);
    vi.mocked(prisma.message.update).mockResolvedValue({
      id: 'msg-comment-phone',
      conversationId: 'conv-live-1',
      isHidden: true,
    } as any);

    const hiddenMsg = await chatService.toggleHideMessage('msg-comment-phone', true);
    expect((hiddenMsg as any).isHidden).toBe(true);

    // Staff sends PRODUCT_CARD into conversation
    vi.mocked(prisma.conversation.findUnique).mockResolvedValue({
      id: 'conv-live-1',
      customerId: 'cust-live-1',
    } as any);
    vi.mocked(prisma.customer.findUnique).mockResolvedValue({
      id: 'cust-live-1',
      name: 'Huỳnh Văn Khá',
    } as any);
    vi.mocked(prisma.message.create).mockResolvedValue({
      id: 'msg-card-1',
      conversationId: 'conv-live-1',
      senderType: 'STAFF',
      messageType: 'PRODUCT_CARD',
      content: 'Thẻ sản phẩm Áo Khoác',
      metadata: { name: 'Áo Khoác Gió', price: 450000 },
    } as any);

    const cardMsg = await chatService.sendStaffMessage({
      conversationId: 'conv-live-1',
      content: 'Thẻ sản phẩm Áo Khoác',
      messageType: 'PRODUCT_CARD',
      metadata: { name: 'Áo Khoác Gió', price: 450000 },
    });
    expect(cardMsg.messageType).toBe('PRODUCT_CARD');
  });

  // 2. ORDER LIFECYCLE: VARIANT STOCK, RETURNED AUTO-RESTORE & PAYMENT REMINDER
  it('handles variant stock order, RETURNED parcel auto-restoring stock, and QR payment reminder', async () => {
    vi.mocked(prisma.order.findUnique).mockResolvedValue({
      id: 'ord-ret-1',
      orderCode: 888,
      status: OrderStatus.SHIPPED,
      totalAmount: 480000,
      customerId: 'cust-1',
      customer: { id: 'cust-1', name: 'Trần Đại Nghĩa' },
      items: [
        {
          id: 'item-1',
          productId: 'prod-1',
          variantId: 'var-L-black',
          quantity: 2,
          price: 225000,
          product: { id: 'prod-1', name: 'Áo Khoác Gió', shopeeItemMapping: null },
        },
      ],
    } as any);
    vi.mocked(prisma.order.update).mockResolvedValue({
      id: 'ord-ret-1',
      orderCode: 888,
      status: 'RETURNED' as any,
    } as any);
    vi.mocked(prisma.product.findUnique).mockResolvedValue({
      id: 'prod-1',
      stock: 10,
    } as any);

    const returned = await orderService.updateStatus('ord-ret-1', 'RETURNED' as OrderStatus);
    expect(returned.status).toBe('RETURNED');
    expect((prisma as any).productVariant.update).toHaveBeenCalledWith({
      where: { id: 'var-L-black' },
      data: { stock: { increment: 2 } },
    });
    expect(prisma.stockAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          productId: 'prod-1',
          variantId: 'var-L-black',
          changeQty: 2,
          previousStock: 10,
          newStock: 12,
          type: 'ORDER_RETURN_RESTORE',
        }),
      })
    );

    // Payment reminder for PENDING_PAYMENT order
    vi.mocked(prisma.order.findUnique).mockResolvedValue({
      id: 'ord-qr-1',
      orderCode: 889,
      status: OrderStatus.PENDING_PAYMENT,
      totalAmount: 330000,
      customerId: 'cust-1',
      customer: { id: 'cust-1', name: 'Trần Đại Nghĩa' },
      items: [],
    } as any);
    vi.mocked(prisma.conversation.findFirst).mockResolvedValue({
      id: 'conv-1',
      customerId: 'cust-1',
    } as any);
    vi.mocked(prisma.message.create).mockResolvedValue({
      id: 'msg-remind-1',
      messageType: 'QR_CODE',
      content: 'Nhắc thanh toán #889',
    } as any);

    const remindRes = await orderService.remindPayment('ord-qr-1');
    expect(remindRes.orderCode).toBe(889);
    expect(prisma.message.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          messageType: 'QR_CODE',
        }),
      })
    );
  });

  // 3. PRODUCT STOCK ADJUSTMENT & TRUE COST PRICE IN ANALYTICS
  it('adjusts variant stock with StockAuditLog and calculates true COGS profit from costPrice', async () => {
    vi.mocked(prisma.product.findUnique)
      .mockResolvedValueOnce({
        id: 'prod-1',
        sku: 'PROD-JACKET-003',
        name: 'Áo Khoác Gió',
        stock: 45,
        variants: [{ id: 'var-1', sku: 'PROD-JACKET-003-L', stock: 25 }],
        shopeeItemMapping: null,
      } as any)
      .mockResolvedValueOnce({
        id: 'prod-1',
        sku: 'PROD-JACKET-003',
        stock: 55,
        variants: [{ id: 'var-1', sku: 'PROD-JACKET-003-L', stock: 35 }],
      } as any);

    vi.mocked((prisma as any).productVariant.findMany).mockResolvedValue([
      { id: 'var-1', stock: 35 },
      { id: 'var-2', stock: 20 },
    ]);

    const adjusted = await productService.adjustStock('prod-1', {
      variantId: 'var-1',
      changeQty: 10,
      type: 'MANUAL_IMPORT',
      note: 'Nhập bổ sung lô áo khoác',
    });

    expect(adjusted.stock).toBe(55);
    expect(prisma.stockAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          changeQty: 10,
          previousStock: 45,
          newStock: 55,
          type: 'MANUAL_IMPORT',
        }),
      })
    );

    // True costPrice check: Selling price 450,000, real costPrice 200,000 -> Profit = 250,000 (not 40% = 180,000)
    vi.mocked(prisma.order.findMany)
      .mockResolvedValueOnce([
        {
          id: 'ord-fin-1',
          channel: OrderChannel.FACEBOOK,
          status: OrderStatus.COMPLETED,
          totalAmount: 480000,
          shippingFee: 30000,
          items: [
            {
              quantity: 1,
              price: 450000,
              product: { price: 450000, costPrice: 200000 },
              variant: { price: 450000, costPrice: 200000 },
            },
          ],
        },
      ] as any)
      .mockResolvedValueOnce([]);
    vi.mocked(prisma.customer.count).mockResolvedValue(1);

    const kpi = await analyticsService.getKpiOverview('30d');
    expect(kpi.revenue.total).toBe(450000);
    expect(kpi.netProfit.total).toBe(250000);
  });

  // 4. SETTLEMENT CONFIRMATION & BATCH SETTLE
  it('confirms single order settlement and batch settles multiple orders', async () => {
    vi.mocked(prisma.order.findUnique).mockResolvedValue({
      id: 'ord-settle-1',
      channel: 'SHOPEE',
      totalAmount: 500000,
    } as any);
    vi.mocked(prisma.order.update).mockResolvedValue({
      id: 'ord-settle-1',
      settlementStatus: 'SETTLED',
      paymentStatus: PaymentStatus.PAID,
    } as any);

    const single = await analyticsService.confirmOrderSettlement('ord-settle-1', {
      settlementStatus: 'SETTLED',
      actualNetAmount: 455000,
    });
    expect(single.settlementStatus).toBe('SETTLED');
    expect(prisma.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          settlementStatus: 'SETTLED',
          shopeeEscrowAmount: 455000,
          shopeePlatformFee: 45000,
        }),
      })
    );

    vi.mocked(prisma.order.updateMany).mockResolvedValue({ count: 3 } as any);
    const batch = await analyticsService.batchSettleOrders(['o1', 'o2', 'o3']);
    expect(batch.count).toBe(3);
  });
});
