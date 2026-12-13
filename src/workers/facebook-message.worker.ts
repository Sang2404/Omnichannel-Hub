import { Worker, Job } from 'bullmq';
import { redisConnection } from '../config/redis';
import { prisma } from '../config/database';
import { getSocketServer } from '../config/socket';
import { FacebookService } from '../integrations/facebook/facebook.service';
import { CustomerService } from '../modules/customer/customer.service';
import { logger } from '../shared/utils/logger';

const fbService = new FacebookService();
const customerService = new CustomerService();

export interface FacebookMessagePayload {
  senderId: string;
  text: string;
  messageId: string;
  timestamp: number;
}

/**
 * Handles incoming Facebook Messenger text message:
 * 1. Resolves Facebook User Profile (or mock)
 * 2. Gets or creates Customer
 * 3. Gets or creates Conversation
 * 4. Saves Message to Database
 * 5. Emits real-time Socket.io and notification
 */
export async function processFacebookMessagePayload(payload: FacebookMessagePayload) {
  const { senderId, text, messageId, timestamp } = payload;
  logger.info(`Processing FB message payload from sender: ${senderId}`);

  try {
    // 1. Fetch user profile from FB API
    const profile = await fbService.getUserProfile(senderId);

    // 2. Get or create Customer
    const customer = await customerService.getOrCreateCustomerByFb(senderId, profile.name);

    // 3. Find or create Conversation
    let conversation = await prisma.conversation.findFirst({
      where: { customerId: customer.id },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: { customerId: customer.id },
      });
    }

    // 4. Save incoming message to Database (idempotent check)
    if (messageId) {
      const existing = await prisma.message.findUnique({
        where: { fbMessageId: messageId },
      });
      if (existing) {
        logger.info(`FB Message ${messageId} already exists in DB. Skipping duplicate.`);
        return existing;
      }
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderType: 'CUSTOMER',
        content: text,
        messageType: 'TEXT',
        fbMessageId: messageId,
        createdAt: new Date(timestamp),
      },
    });

    // 5. Update Conversation metadata
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessage: text,
        lastActiveAt: new Date(timestamp),
        unreadCount: { increment: 1 },
      } as any,
    });

    // Create persistent system notification & broadcast real-time
    try {
      const { NotificationService } = await import('../modules/notification/notification.service');
      const notifSvc = new NotificationService();
      await notifSvc.createNotification({
        title: `Tin nhắn Messenger mới`,
        message: `${customer.name}: "${text.slice(0, 80)}"`,
        category: 'chat',
        link: '/chat',
      });
    } catch (notifErr) {
      logger.warn('Failed to save message notification:', notifErr);
    }

    // 6. Broadcast via Socket.io
    try {
      const io = getSocketServer();
      io.emit('chat:new-message', {
        customerId: customer.id,
        customerName: customer.name,
        conversationId: conversation.id,
        message,
      });
      logger.info(`Broadcasted new message via Socket.io to clients`);
    } catch (socketErr) {
      logger.warn(`Failed to broadcast via Socket.io (server might not be bound yet): ${socketErr}`);
    }

    // 7. Trigger AI Auto-Closing Engine if eligible
    try {
      const { ChatService } = await import('../modules/chat/chat.service');
      const chatService = new ChatService();
      await chatService.autoCloseOrderIfEligible({
        customer,
        conversationId: conversation.id,
        text,
        senderId,
      });
    } catch (autoErr) {
      logger.warn('Auto-order check encountered error:', autoErr);
    }

    return message;
  } catch (error) {
    logger.error(`Failed to process message payload for sender ${senderId}:`, error);
    throw error;
  }
}

export function initFacebookMessageWorker() {
  const worker = new Worker(
    'facebook-messages',
    async (job: Job) => {
      logger.info(`Processing FB message job ${job.id} from sender: ${job.data.senderId}`);
      await processFacebookMessagePayload(job.data);
    },
    { connection: redisConnection }
  );

  worker.on('completed', (job) => {
    logger.info(`FB message job ${job.id} completed successfully`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`FB message job ${job?.id} failed with error:`, err);
  });

  worker.on('error', () => {
    // Handled to suppress unhandled connection error stack dumps when Redis is offline
  });

  return worker;
}
