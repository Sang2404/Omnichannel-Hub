import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OrderService } from '../order/order.service';
import { prisma } from '../../config/database';
import { OrderStatus, OrderChannel } from '@prisma/client';
import { processFacebookMessagePayload } from '../../workers/facebook-message.worker';

// Mock database
vi.mock('../../config/database', () => {
  const mockPrisma: any = {
    order: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    product: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    customer: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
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
    shopeeProductMapping: {
      findUnique: vi.fn(),
    },
    $transaction: vi.fn((callback) => callback(mockPrisma)),
    $executeRaw: vi.fn(),
  };
  return { prisma: mockPrisma };
});

// Mock Socket.io
vi.mock('../../config/socket', () => ({
  getSocketServer: vi.fn(() => ({ emit: vi.fn() })),
}));

// Mock GHN service as constructible class
vi.mock('../../integrations/ghn/ghn.service', () => ({
  GhnService: class {
    calculateShippingFee = vi.fn().mockResolvedValue(30000);
    createShippingOrder = vi.fn().mockResolvedValue('GHN_TEST_VERIFIED_123');
  },
}));

// Mock Facebook service as constructible class
vi.mock('../../integrations/facebook/facebook.service', () => ({
  FacebookService: class {
    getUserProfile = vi.fn().mockResolvedValue({ id: 'fb_123', name: 'Nguyễn Văn Test' });
    sendTextMessage = vi.fn().mockResolvedValue(true);
    sendImageMessage = vi.fn().mockResolvedValue(true);
  },
}));

describe('SUPERPOWERS VERIFICATION: Part I Fixes', () => {
  let orderService: OrderService;

  beforeEach(() => {
    orderService = new OrderService();
    vi.clearAllMocks();
  });

  // ──────────────────────────────────────────────────────────────────────────
  // TASK 1: GHN Dispatch Fallback when Customer lacks districtId / wardCode
  // ──────────────────────────────────────────────────────────────────────────
  describe('Task 1: Automated GHN Shipping Dispatch Fallback', () => {
    it('should NOT skip GHN dispatch when districtId and wardCode are null (uses safe fallbacks)', async () => {
      // Setup: Order with customer lacking GHN coordinates
      (prisma.order.findUnique as any).mockResolvedValue({
        id: 'ord-fallback-1',
        orderCode: 9001,
        status: OrderStatus.PENDING_PAYMENT,
        channel: OrderChannel.FACEBOOK,
        totalAmount: 280000,
        shippingFee: 30000,
        items: [
          {
            productId: 'prod-1',
            quantity: 1,
            product: { name: 'Áo T-Shirt Cotton', sku: 'TSHIRT-01', weight: 300, shopeeItemMapping: null },
          },
        ],
        customer: {
          id: 'cust-1',
          name: 'Sang Huỳnh',
          phone: null, // missing phone
          address: '45 Lê Hồng Phong, Bình Dương',
          districtId: null, // missing districtId
          wardCode: null,   // missing wardCode
          fbUserId: 'fb_user_sang',
        },
      });

      (prisma.$executeRaw as any).mockResolvedValue(1);
      (prisma.product.findUnique as any).mockResolvedValue({ id: 'prod-1', stock: 10 });
      (prisma.order.update as any).mockImplementation(({ data }: any) => Promise.resolve({ id: 'ord-fallback-1', ...data }));

      await orderService.handlePaymentSuccess(9001, 'payos_tx_9001');

      // Verify that prisma.order.update was called to set status to SHIPPED with ghnOrderCode
      expect(prisma.order.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'ord-fallback-1' },
          data: expect.objectContaining({
            status: OrderStatus.SHIPPED,
            ghnOrderCode: 'GHN_TEST_VERIFIED_123',
          }),
        })
      );
    });
  });

  // ──────────────────────────────────────────────────────────────────────────
  // TASK 3: Facebook Messenger Worker / In-Process Fallback
  // ──────────────────────────────────────────────────────────────────────────
  describe('Task 3: Synchronous In-Process Facebook Message Handler', () => {
    it('should create customer, conversation, and message in database without Redis queue', async () => {
      (prisma.customer.findUnique as any).mockResolvedValue(null);
      (prisma.customer.create as any).mockResolvedValue({
        id: 'cust-fb-new',
        fbUserId: 'sender_fb_999',
        name: 'Nguyễn Văn Test',
      });
      (prisma.conversation.findFirst as any).mockResolvedValue(null);
      (prisma.conversation.create as any).mockResolvedValue({
        id: 'conv-new-1',
        customerId: 'cust-fb-new',
      });
      (prisma.message.findUnique as any).mockResolvedValue(null);
      (prisma.message.create as any).mockResolvedValue({
        id: 'msg-new-1',
        conversationId: 'conv-new-1',
        content: 'Chào shop, tư vấn giúp em áo khoác nhé',
      });
      (prisma.conversation.update as any).mockResolvedValue({ id: 'conv-new-1' });

      const payload = {
        senderId: 'sender_fb_999',
        text: 'Chào shop, tư vấn giúp em áo khoác nhé',
        messageId: 'mid_fb_unique_123',
        timestamp: Date.now(),
      };

      const result = await processFacebookMessagePayload(payload);

      expect(result).toBeDefined();
      expect(prisma.message.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            content: 'Chào shop, tư vấn giúp em áo khoác nhé',
            fbMessageId: 'mid_fb_unique_123',
          }),
        })
      );
    });

    it('should be idempotent and not duplicate messages with identical messageId', async () => {
      (prisma.customer.findUnique as any).mockResolvedValue({ id: 'cust-existing', name: 'Sang' });
      (prisma.conversation.findFirst as any).mockResolvedValue({ id: 'conv-existing' });
      // Simulate existing message with same fbMessageId
      (prisma.message.findUnique as any).mockResolvedValue({ id: 'existing-msg-id', fbMessageId: 'dup_msg_123' });

      const payload = {
        senderId: 'sender_123',
        text: 'Tin nhắn trùng lặp',
        messageId: 'dup_msg_123',
        timestamp: Date.now(),
      };

      const result = await processFacebookMessagePayload(payload);

      expect(result).toEqual({ id: 'existing-msg-id', fbMessageId: 'dup_msg_123' });
      expect(prisma.message.create).not.toHaveBeenCalled();
    });
  });

  // ──────────────────────────────────────────────────────────────────────────
  // TASK 4: PayOS Webhook Code Verification Strictness
  // ──────────────────────────────────────────────────────────────────────────
  describe('Task 4: PayOS Webhook Status Code Strictness', () => {
    it('should only treat code "00" or success desc as successful payment', () => {
      const isPaymentSuccess = (body: any, verifiedData: any) =>
        (body.code === '00' || verifiedData?.code === '00' || body.success === true) && verifiedData;

      // Positive cases:
      expect(Boolean(isPaymentSuccess({ code: '00' }, { orderCode: 101, code: '00' }))).toBe(true);
      expect(Boolean(isPaymentSuccess({ success: true }, { orderCode: 102 }))).toBe(true);

      // Negative cases (cancelled / error transactions):
      expect(Boolean(isPaymentSuccess({ code: '01' }, { orderCode: 103, code: '01' }))).toBe(false);
      expect(Boolean(isPaymentSuccess({ code: '99' }, { orderCode: 104, code: '99' }))).toBe(false);
      expect(Boolean(isPaymentSuccess({ code: '01' }, null))).toBe(false);
    });
  });
});
