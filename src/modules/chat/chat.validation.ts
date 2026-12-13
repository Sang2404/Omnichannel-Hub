import { z } from 'zod';

export const sendMessageSchema = z.object({
  customerId: z.string().optional(),
  conversationId: z.string().optional(),
  content: z.string().min(1, 'Message content cannot be empty'),
  messageType: z.enum(['TEXT', 'IMAGE', 'QR_CODE', 'PRODUCT_CARD']).optional().default('TEXT'),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const queryConversationSchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 50)),
  channel: z.enum(['ALL', 'FB_MESSENGER', 'FB_COMMENT', 'FB_LIVESTREAM', 'SHOPEE_CHAT']).optional(),
  filter: z.enum(['ALL', 'UNREAD', 'NO_ORDER']).optional(),
  search: z.string().optional(),
});
