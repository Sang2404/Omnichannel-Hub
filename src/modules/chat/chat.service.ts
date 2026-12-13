import { prisma } from '../../config/database';
import { ApiError } from '../../shared/utils/api-error';
import { FacebookService } from '../../integrations/facebook/facebook.service';
import { OrderService } from '../order/order.service';
import { AiOrderParserService } from './ai-parser.service';
import { NotificationService } from '../notification/notification.service';
import { getSocketServer } from '../../config/socket';
import { logger } from '../../shared/utils/logger';
import { OrderChannel, PaymentMethod } from '@prisma/client';
import { z } from 'zod';
import { sendMessageSchema, queryConversationSchema } from './chat.validation';

type SendMessageInput = z.infer<typeof sendMessageSchema>;
type QueryConversationInput = z.infer<typeof queryConversationSchema>;

const fbService = new FacebookService();
const orderService = new OrderService();
const aiParser = new AiOrderParserService();
const notificationService = new NotificationService();

// In-memory fallback if User table is not initialized yet
let globalAutoOrderClosing = true;

export class ChatService {
  /**
   * Retrieves conversations with paginated & filtered queries across omnichannel sources.
   */
  async listConversations(query: QueryConversationInput) {
    const { page, limit, channel, filter, search } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (channel && channel !== 'ALL') {
      where.channel = channel;
    }
    if (filter === 'UNREAD') {
      where.unreadCount = { gt: 0 };
    } else if (filter === 'NO_ORDER') {
      where.hasOrder = false;
    }
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { customer: { name: { contains: q, mode: 'insensitive' } } },
        { customer: { phone: { contains: q, mode: 'insensitive' } } },
        { lastMessage: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [total, conversations] = await prisma.$transaction([
      prisma.conversation.count({ where }),
      prisma.conversation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { lastActiveAt: 'desc' },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              phone: true,
              address: true,
              fbUserId: true,
              customTag: true,
            },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      conversations,
    };
  }

  /**
   * Retrieves messages belonging to a conversation and marks unread counter as 0.
   */
  async getMessages(conversationId: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) {
      throw ApiError.notFound('Conversation not found');
    }

    if ((conversation as any).unreadCount > 0) {
      try {
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { unreadCount: 0 } as any,
        });
      } catch {}
    }

    return prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Explicitly marks a conversation as read.
   */
  async markConversationRead(conversationId: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) {
      throw ApiError.notFound('Conversation not found');
    }
    return prisma.conversation.update({
      where: { id: conversationId },
      data: { unreadCount: 0 } as any,
    });
  }

  /**
   * Hides or unhides a comment/livestream message (e.g. phone number anti-poaching protection).
   */
  async toggleHideMessage(messageId: string, isHidden: boolean) {
    const existing = await prisma.message.findUnique({
      where: { id: messageId },
    });
    if (!existing) {
      throw ApiError.notFound('Message not found');
    }

    const updated = await prisma.message.update({
      where: { id: messageId },
      data: { isHidden } as any,
    });

    try {
      const io = getSocketServer();
      io.emit('chat:message-updated', {
        conversationId: updated.conversationId,
        message: updated,
      });
    } catch {}

    return updated;
  }

  /**
   * Sends a message (Text, QR, Image, or Product Card) from Staff/Shop to customer.
   */
  async sendStaffMessage(input: SendMessageInput) {
    let { customerId, conversationId, content, messageType, metadata } = input;

    let existingConv: any = null;
    if (conversationId) {
      existingConv = await prisma.conversation.findUnique({
        where: { id: conversationId },
      });
      if (existingConv && !customerId) {
        customerId = existingConv.customerId;
      }
    }

    if (!customerId) {
      throw ApiError.badRequest('Customer ID or Conversation ID is required');
    }

    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });

    if (!customer) {
      throw ApiError.notFound('Customer not found');
    }

    let fbMessageId = null;
    if (customer.fbUserId && !customer.fbUserId.startsWith('sim_')) {
      try {
        const fbResponse = await fbService.sendTextMessage(customer.fbUserId, content);
        fbMessageId = fbResponse?.message_id || null;
      } catch (error) {
        logger.warn(`FB Messenger API delivery fallback for customer ${customer.fbUserId}`);
        fbMessageId = `mock_fb_msg_${Date.now()}`;
      }
    }

    let conversation =
      existingConv ||
      (await prisma.conversation.findFirst({
        where: { customerId },
        orderBy: { lastActiveAt: 'desc' },
      }));

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: { customerId },
      });
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderType: 'STAFF',
        content,
        messageType: (messageType as any) || 'TEXT',
        ...(metadata ? { metadata } : {}),
        fbMessageId,
      } as any,
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessage: content,
        lastActiveAt: new Date(),
        unreadCount: 0,
      } as any,
    });

    try {
      const io = getSocketServer();
      io.emit('chat:new-message', {
        customerId,
        customerName: customer.name,
        conversationId: conversation.id,
        message,
      });
    } catch (socketErr) {}

    return message;
  }

  /**
   * Retrieves the current Auto-Order Closing configuration status.
   */
  async getAutoOrderSetting(): Promise<boolean> {
    try {
      if (typeof prisma.user?.findFirst === 'function') {
        const admin = await prisma.user.findFirst({
          where: { role: 'ADMIN' },
          select: { autoOrderClosing: true },
        });
        if (admin && admin.autoOrderClosing !== undefined) {
          return admin.autoOrderClosing;
        }
      }
    } catch (err) {
      logger.warn('Failed to read autoOrderClosing from DB user, using in-memory fallback');
    }
    return globalAutoOrderClosing;
  }

  /**
   * Updates Auto-Order Closing configuration status.
   */
  async setAutoOrderSetting(enabled: boolean): Promise<boolean> {
    globalAutoOrderClosing = enabled;
    try {
      await prisma.user.updateMany({
        where: { role: 'ADMIN' },
        data: { autoOrderClosing: enabled },
      });
      logger.info(`Auto-order closing setting updated to: ${enabled}`);
    } catch (err) {
      logger.warn('Failed to persist autoOrderClosing to DB user:', err);
    }

    try {
      const io = getSocketServer();
      io.emit('setting:auto-order-changed', { enabled });
    } catch (socketErr) {}

    return enabled;
  }

  /**
   * Automatically inspects incoming message; if auto-order is enabled and all delivery
   * requirements are present (Name, Phone, Address, Product & Stock), creates order 100% automatically.
   */
  async autoCloseOrderIfEligible(params: {
    customer: any;
    conversationId: string;
    text: string;
    senderId?: string;
    conversationChannel?: 'FB_MESSENGER' | 'FB_COMMENT' | 'FB_LIVESTREAM' | 'SHOPEE_CHAT';
  }) {
    const isAutoEnabled = await this.getAutoOrderSetting();
    if (!isAutoEnabled) {
      logger.info('Auto-order closing is currently DISABLED. Skipping automated order creation.');
      return { autoClosed: false, reason: 'DISABLED' };
    }

    const { customer, conversationId, text } = params;
    logger.info(`Checking auto-order eligibility for customer ${customer.id}: "${text.slice(0, 60)}"`);

    // Parse entities via AI Parser
    const parsed = await aiParser.parseMessage(text);

    // Strict requirements for 100% automated closing:
    // 1. Phone number detected
    // 2. Delivery address detected
    // 3. Product matched
    // 4. Sufficient inventory
    const hasPhone = Boolean(parsed.phone || customer.phone);
    const hasAddress = Boolean(parsed.fullAddress || customer.address);
    const hasProduct = Boolean(parsed.suggestedProduct);
    const hasStock = hasProduct && parsed.suggestedProduct!.stock >= parsed.quantity;

    if (!hasPhone || !hasAddress || !hasProduct || !hasStock) {
      logger.info(`Auto-order criteria not fully met. Phone: ${hasPhone}, Address: ${hasAddress}, Product: ${hasProduct}, Stock: ${hasStock}`);
      return { autoClosed: false, reason: 'CRITERIA_INCOMPLETE', parsed };
    }

    // Determine payment method: VietQR vs COD
    const lowerText = text.toLowerCase();
    const isVietQr = /(chuyển khoản|ck|stk|quét mã|qr|vietqr|ngân hàng)/i.test(lowerText);
    const paymentMethod = isVietQr ? PaymentMethod.VIETQR : PaymentMethod.COD;

    // Update customer phone/address in DB if new info found
    const updatedCustomerData: any = {};
    if (parsed.phone && (!customer.phone || customer.phone !== parsed.phone)) {
      updatedCustomerData.phone = parsed.phone;
    }
    if (parsed.fullAddress && (!customer.address || customer.address !== parsed.fullAddress)) {
      updatedCustomerData.address = parsed.fullAddress;
    }
    if (parsed.customerName && (!customer.name || customer.name === 'Khách hàng' || customer.name === 'Khách Hàng')) {
      updatedCustomerData.name = parsed.customerName;
    }

    let activeCustomer = customer;
    if (Object.keys(updatedCustomerData).length > 0) {
      try {
        const updated = await prisma.customer.update({
          where: { id: customer.id },
          data: updatedCustomerData,
        });
        if (updated) {
          activeCustomer = updated;
        }
      } catch (err) {}
    }

    // Place Order 100% automatically
    try {
      const targetOrderChannel =
        params.conversationChannel === 'SHOPEE_CHAT' ? OrderChannel.SHOPEE : OrderChannel.FACEBOOK;
      const orderResult = await orderService.placeOrder({
        customerId: activeCustomer.id,
        channel: targetOrderChannel,
        paymentMethod,
        items: [
          {
            productId: parsed.suggestedProduct!.id,
            quantity: parsed.quantity,
          },
        ],
      });

      const newOrder = orderResult.order;
      const totalFormatted = (newOrder.totalAmount || 0).toLocaleString('vi-VN');

      // Professional customer confirmation message (Anti-AI phrasing, courteous e-commerce tone)
      const botReplyText =
        `Dạ shop đã xác nhận lên đơn hàng #${newOrder.orderCode} cho mình rồi ạ:\n` +
        `• Sản phẩm: ${parsed.suggestedProduct!.name} (SL: ${parsed.quantity})\n` +
        `• Tổng thanh toán: ${totalFormatted}đ (${paymentMethod === PaymentMethod.COD ? 'Thanh toán khi nhận hàng - COD' : 'Chuyển khoản VietQR'})\n` +
        `• Địa chỉ nhận hàng: ${activeCustomer.address || parsed.fullAddress}\n` +
        `Shop đang tiến hành đóng gói và sẽ bàn giao đơn vị vận chuyển sớm nhất cho bạn nhé. Cảm ơn bạn đã ủng hộ shop ạ!`;

      // Save bot confirmation message to conversation
      const botMessage = await prisma.message.create({
        data: {
          conversationId,
          senderType: 'STAFF',
          content: botReplyText,
          messageType: 'TEXT',
          fbMessageId: `auto_bot_reply_${Date.now()}`,
        },
      });

      await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          lastMessage: botReplyText,
          lastActiveAt: new Date(),
          hasOrder: true,
        } as any,
      });

      // Dispatch to Facebook if connected
      if (activeCustomer.fbUserId && !activeCustomer.fbUserId.startsWith('sim_')) {
        try {
          await fbService.sendTextMessage(activeCustomer.fbUserId, botReplyText);
        } catch (fbErr) {}
      }

      // Real-time broadcasts
      try {
        const io = getSocketServer();
        io.emit('chat:new-message', {
          customerId: activeCustomer.id,
          customerName: activeCustomer.name,
          conversationId,
          message: botMessage,
        });
        io.emit('order:auto-closed', {
          order: newOrder,
          customer: activeCustomer,
          product: parsed.suggestedProduct,
        });
      } catch (socketErr) {}

      // Persistent real-time notification
      try {
        await notificationService.createNotification({
          title: `Tự động chốt đơn thành công #${newOrder.orderCode}`,
          message: `AI đã chốt đơn ${parsed.suggestedProduct!.name} x${parsed.quantity} cho khách ${activeCustomer.name} (${paymentMethod === PaymentMethod.COD ? 'Ship COD' : 'VietQR'}).`,
          category: 'order',
          link: '/orders',
        });
      } catch (notifErr) {}

      logger.info(`SUCCESS: Automated order #${newOrder.orderCode} closed successfully for customer ${activeCustomer.name}`);
      return { autoClosed: true, order: newOrder, botMessage };
    } catch (err: any) {
      logger.error('Failed to auto-close order:', err);
      return { autoClosed: false, reason: 'ORDER_CREATION_FAILED', error: err.message };
    }
  }

  /**
   * Simulates a Customer sending a message/comment to the Shop across Omnichannel sources:
   * FB_MESSENGER | FB_COMMENT | FB_LIVESTREAM | SHOPEE_CHAT.
   */
  async simulateCustomerMessage(input: {
    name?: string;
    phone?: string;
    text: string;
    channel?: 'FB_MESSENGER' | 'FB_COMMENT' | 'FB_LIVESTREAM' | 'SHOPEE_CHAT';
    postTitle?: string;
  }) {
    const { text } = input;
    const name = input.name?.trim() || 'Khách Hàng Demo';
    const phone = input.phone?.trim() || undefined;
    const simChannel = input.channel || 'FB_MESSENGER';
    const postTitle = input.postTitle?.trim() || undefined;

    // 1. Find or create simulator customer
    let customer = await prisma.customer.findFirst({
      where: {
        OR: [{ fbUserId: 'sim_demo_customer' }, { name }],
      },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          name,
          phone,
          fbUserId: `sim_${Date.now()}`,
          customTag: 'NEW',
        },
      });
    } else if (phone && !customer.phone) {
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: { phone },
      });
    }

    // 2. Find or create conversation for this customer & channel
    const convWhere: any =
      input.channel && input.channel !== 'FB_MESSENGER'
        ? { customerId: customer.id, channel: simChannel }
        : { customerId: customer.id };

    let conversation = await prisma.conversation.findFirst({
      where: convWhere,
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          customerId: customer.id,
          ...(input.channel ? { channel: simChannel } : {}),
          ...(postTitle ? { postTitle } : {}),
        } as any,
      });
    }

    // 3. Save customer message
    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderType: 'CUSTOMER',
        content: text,
        messageType: 'TEXT',
        fbMessageId: `sim_msg_${Date.now()}`,
      },
    });

    const nextUnread = (((conversation as any)?.unreadCount as number) || 0) + 1;
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessage: text,
        lastActiveAt: new Date(),
        ...(input.channel ? { channel: simChannel, unreadCount: nextUnread } : {}),
        ...(postTitle ? { postTitle } : {}),
      } as any,
    });

    // 4. Real-time broadcast for dashboard & notification bell
    try {
      const io = getSocketServer();
      io.emit('chat:new-message', {
        customerId: customer.id,
        customerName: customer.name,
        conversationId: conversation.id,
        channel: simChannel,
        message,
      });
    } catch (socketErr) {}

    try {
      const channelLabel =
        simChannel === 'FB_LIVESTREAM'
          ? 'Livestream Facebook'
          : simChannel === 'FB_COMMENT'
          ? 'Bình luận Fanpage'
          : simChannel === 'SHOPEE_CHAT'
          ? 'Shopee Chat'
          : 'Messenger';
      await notificationService.createNotification({
        title: `Tương tác mới từ ${channelLabel}`,
        message: `${customer.name}: "${text.slice(0, 75)}"`,
        category: 'chat',
        link: '/chat',
      });
    } catch {}

    // 5. Trigger Auto-Order Closing Engine
    const autoCloseResult = await this.autoCloseOrderIfEligible({
      customer,
      conversationId: conversation.id,
      text,
      senderId: customer.fbUserId || undefined,
      conversationChannel: simChannel,
    });

    let botMessage = (autoCloseResult as any).botMessage || null;

    // 6. If not auto-closed, provide helpful guidance response in simulator
    if (!autoCloseResult.autoClosed) {
      let replyText = 'Dạ shop đã nhận được tin nhắn của bạn. Nhân viên tư vấn sẽ liên hệ bạn ngay ít phút nữa nhé!';
      if (autoCloseResult.reason === 'CRITERIA_INCOMPLETE') {
        const missing: string[] = [];
        if (!(autoCloseResult as any).parsed?.suggestedProduct) missing.push('Tên sản phẩm muốn đặt');
        if (!(autoCloseResult as any).parsed?.phone && !customer.phone) missing.push('Số điện thoại nhận hàng');
        if (!(autoCloseResult as any).parsed?.fullAddress && !customer.address) missing.push('Địa chỉ nhận hàng');

        if (missing.length > 0) {
          replyText = `Dạ shop chào bạn! Để hệ thống tự động chốt đơn giao ngay hôm nay, bạn vui lòng bổ sung thêm: ${missing.join(', ')} nhé! (Shop hỗ trợ Giao hàng mới trả tiền COD hoặc VietQR).`;
        }
      } else if (autoCloseResult.reason === 'DISABLED') {
        replyText = 'Dạ shop đã ghi nhận tin nhắn của bạn. Tính năng tự động chốt đơn tạm thời tắt, nhân viên shop sẽ phản hồi và lên đơn thủ công cho bạn ngay nhé!';
      }

      botMessage = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderType: 'STAFF',
          content: replyText,
          messageType: 'TEXT',
          fbMessageId: `auto_bot_reply_${Date.now()}`,
        },
      });

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          lastMessage: replyText,
          lastActiveAt: new Date(),
        },
      });

      try {
        const io = getSocketServer();
        io.emit('chat:new-message', {
          customerId: customer.id,
          customerName: customer.name,
          conversationId: conversation.id,
          message: botMessage,
        });
      } catch (socketErr) {}
    }

    const finalContent = botMessage?.content || 'Đã ghi nhận tin nhắn của bạn.';
    const finalAutoClosed = Boolean(autoCloseResult.autoClosed);
    const finalOrder = (autoCloseResult as any).order || null;

    return {
      customer,
      conversation,
      message,
      autoCloseResult: {
        ...autoCloseResult,
        botMessage,
        content: finalContent,
      },
      content: finalContent,
      autoClosed: finalAutoClosed,
      order: finalOrder,
    };
  }
}
