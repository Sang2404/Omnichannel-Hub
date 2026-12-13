import { axiosClient } from '../../../core/api/axiosClient';

export type ConversationChannel =
  | 'FB_MESSENGER'
  | 'FB_COMMENT'
  | 'FB_LIVESTREAM'
  | 'SHOPEE_CHAT';

export type MessageType = 'TEXT' | 'IMAGE' | 'QR_CODE' | 'PRODUCT_CARD';

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  fbUserId?: string;
  customTag?: string | null;
}

export interface Conversation {
  id: string;
  customerId: string;
  customer: Customer;
  channel?: ConversationChannel;
  unreadCount?: number;
  hasOrder?: boolean;
  postTitle?: string | null;
  lastMessage?: string;
  lastActiveAt: string;
  createdAt: string;
}

export interface ProductCardMetadata {
  productId?: string;
  sku?: string;
  name: string;
  price: number;
  stock?: number;
  imageUrl?: string | null;
  variantsSummary?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderType: 'CUSTOMER' | 'STAFF';
  content: string;
  messageType: MessageType;
  isHidden?: boolean;
  metadata?: ProductCardMetadata | Record<string, any> | null;
  fbMessageId?: string;
  createdAt: string;
}

export const chatApi = {
  getConversations: async (params?: {
    channel?: string;
    filter?: 'ALL' | 'UNREAD' | 'NO_ORDER';
    search?: string;
    limit?: number;
  }): Promise<{ success: boolean; data: Conversation[] }> => {
    const qs = new URLSearchParams();
    if (params?.channel && params.channel !== 'ALL') qs.append('channel', params.channel);
    if (params?.filter && params.filter !== 'ALL') qs.append('filter', params.filter);
    if (params?.search) qs.append('search', params.search);
    qs.append('limit', String(params?.limit || 50));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return axiosClient.get(`/chat/conversations${query}`);
  },
  getMessages: async (conversationId: string): Promise<{ success: boolean; data: Message[] }> => {
    return axiosClient.get(`/chat/conversations/${conversationId}/messages`);
  },
  markConversationRead: async (conversationId: string): Promise<{ success: boolean; data: any }> => {
    return axiosClient.patch(`/chat/conversations/${conversationId}/read`);
  },
  sendMessage: async (input: {
    conversationId: string;
    content: string;
    messageType?: MessageType;
    metadata?: Record<string, any>;
  }): Promise<{ success: boolean; data: Message }> => {
    return axiosClient.post('/chat/messages', input);
  },
  toggleHideMessage: async (
    messageId: string,
    isHidden: boolean
  ): Promise<{ success: boolean; data: Message }> => {
    return axiosClient.patch(`/chat/messages/${messageId}/hide`, { isHidden });
  },
  aiParseOrder: async (input: {
    text?: string;
    conversationId?: string;
  }): Promise<{ success: boolean; data: any }> => {
    return axiosClient.post('/chat/ai-parse', input);
  },
  updateCustomerTag: async (customerId: string, customTag: string | null): Promise<any> => {
    return axiosClient.put(`/customers/${customerId}`, { customTag });
  },
  getAutoOrderSetting: async (): Promise<{ success: boolean; data: { autoOrderClosing: boolean } }> => {
    return axiosClient.get('/chat/auto-order-setting');
  },
  updateAutoOrderSetting: async (
    enabled: boolean
  ): Promise<{ success: boolean; data: { autoOrderClosing: boolean } }> => {
    return axiosClient.put('/chat/auto-order-setting', { enabled });
  },
  simulateCustomerMessage: async (input: {
    name?: string;
    phone?: string;
    text: string;
    channel?: ConversationChannel;
    postTitle?: string;
  }): Promise<{ success: boolean; data: any; autoClosed?: boolean; order?: any }> => {
    return axiosClient.post('/chat/simulator/send', input);
  },
};
