import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  chatApi,
  type Conversation,
  type Message,
  type ConversationChannel,
  type ProductCardMetadata,
} from '../services/chatApi';
import { orderApi, type Order } from '../../order/services/orderApi';
import { productApi, type Product } from '../../product/services/productApi';
import { QuickOrderDrawer } from '../components/QuickOrderDrawer';
import { FacebookConnectCard } from '../components/FacebookConnectCard';
import {
  MessageSquare,
  Send,
  Plus,
  Search,
  QrCode,
  ChevronDown,
  Check,
  Phone,
  MapPin,
  RotateCcw,
  Smartphone,
  CheckCircle2,
  EyeOff,
  Eye,
  Reply,
  Package,
  Video,
  Store,
  ShieldAlert,
} from 'lucide-react';
import { getSocketClient } from '../../../core/socket/socketClient';

export type CustomerTagKey =
  | 'VIP'
  | 'LOYAL'
  | 'ORDERED'
  | 'POTENTIAL'
  | 'CONSULTING'
  | 'NEW'
  | 'AT_RISK'
  | 'WARNING';

export interface CustomerTag {
  key: CustomerTagKey;
  label: string;
  color: string;
  badgeBg: string;
}

export const CUSTOMER_TAGS: Record<CustomerTagKey, CustomerTag> = {
  VIP: { key: 'VIP', label: 'Khách VIP', color: 'text-purple-700 border-purple-200 bg-purple-50', badgeBg: 'bg-purple-500' },
  LOYAL: { key: 'LOYAL', label: 'Khách thân thiết', color: 'text-indigo-700 border-indigo-200 bg-indigo-50', badgeBg: 'bg-indigo-500' },
  ORDERED: { key: 'ORDERED', label: 'Khách đã mua', color: 'text-emerald-700 border-emerald-200 bg-emerald-50', badgeBg: 'bg-emerald-500' },
  POTENTIAL: { key: 'POTENTIAL', label: 'Khách tiềm năng', color: 'text-cyan-700 border-cyan-200 bg-cyan-50', badgeBg: 'bg-cyan-500' },
  CONSULTING: { key: 'CONSULTING', label: 'Đang tư vấn', color: 'text-amber-700 border-amber-200 bg-amber-50', badgeBg: 'bg-amber-500' },
  NEW: { key: 'NEW', label: 'Khách mới', color: 'text-blue-700 border-blue-200 bg-blue-50', badgeBg: 'bg-blue-500' },
  AT_RISK: { key: 'AT_RISK', label: 'Nguy cơ rời bỏ', color: 'text-orange-700 border-orange-200 bg-orange-50', badgeBg: 'bg-orange-500' },
  WARNING: { key: 'WARNING', label: 'Cảnh báo boom', color: 'text-rose-700 border-rose-200 bg-rose-50', badgeBg: 'bg-rose-500' },
};

export const getCustomerTag = (key?: string | null): CustomerTag => {
  if (key && (CUSTOMER_TAGS as Record<string, CustomerTag>)[key]) {
    return (CUSTOMER_TAGS as Record<string, CustomerTag>)[key];
  }
  return CUSTOMER_TAGS.NEW;
};

const CHANNEL_BADGES: Record<
  ConversationChannel,
  { short: string; full: string; className: string }
> = {
  FB_MESSENGER: {
    short: 'FB',
    full: 'Facebook Messenger',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  FB_COMMENT: {
    short: 'CMT',
    full: 'Bình luận Bài viết FB',
    className: 'bg-pink-50 text-pink-700 border-pink-200',
  },
  FB_LIVESTREAM: {
    short: 'LIVE',
    full: 'Facebook Livestream',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  SHOPEE_CHAT: {
    short: 'SHOPEE',
    full: 'Shopee Seller Chat',
    className: 'bg-orange-50 text-orange-700 border-orange-200',
  },
};

export const autoClassifyCustomer = (
  orders: Order[]
): { tag: CustomerTagKey; reason: string } => {
  const cancelledOrders = orders.filter((o) => o.status === 'CANCELLED' || o.status === 'RETURNED');
  const successfulOrders = orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'RETURNED');
  const successfulMonetary = successfulOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  if (cancelledOrders.length >= 2 || (cancelledOrders.length >= 1 && successfulOrders.length === 0)) {
    return { tag: 'WARNING', reason: `Có ${cancelledOrders.length} đơn hủy/hoàn` };
  }

  if (successfulMonetary >= 1000000 || successfulOrders.length >= 3) {
    return {
      tag: 'VIP',
      reason: `Chi tiêu ${(successfulMonetary / 1000).toLocaleString('vi-VN')}k (${successfulOrders.length} đơn)`,
    };
  }

  if (successfulOrders.length > 0) {
    return { tag: 'ORDERED', reason: `Đã mua ${successfulOrders.length} đơn hàng` };
  }

  return { tag: 'NEW', reason: 'Chưa phát sinh đơn' };
};

const QUICK_REPLIES = [
  {
    label: 'Chào khách',
    text: 'Dạ shop chào bạn ạ! Bạn đang quan tâm mẫu nào shop tư vấn size cho mình nhé.',
  },
  {
    label: 'Xin SĐT & Địa chỉ',
    text: 'Bạn cho shop xin SĐT và địa chỉ nhận hàng để shop lên đơn gửi bạn nhé.',
  },
  {
    label: 'Báo giá & Ship',
    text: 'Dạ sản phẩm đang có sẵn đủ size, ship toàn quốc 30k (đơn từ 2 sản phẩm shop freeship) ạ.',
  },
  {
    label: 'Thanh toán VietQR',
    text: 'Dạ bạn có thể quét mã QR ở trên để thanh toán nhanh, shop chuẩn bị hàng gửi ngay nhé.',
  },
  {
    label: 'Đổi trả & Đồng kiểm',
    text: 'Shop có hỗ trợ kiểm tra hàng trước khi nhận và đổi size trong 7 ngày bạn nhé.',
  },
];

const PHONE_REGEX = /(?:(?:\+84)|0)(?:[35789])(?:[\s.-]?\d){8}/;

export const ChatPage: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<
    'ALL' | 'FB_MESSENGER' | 'COMMENT_LIVE' | 'SHOPEE_CHAT'
  >('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNREAD' | 'NO_ORDER'>('ALL');

  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [isProductPickerOpen, setIsProductPickerOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [manualTags, setManualTags] = useState<Record<string, CustomerTagKey>>({});
  const [isTagDropdownOpen, setIsTagDropdownOpen] = useState(false);

  // Quick Order Drawer state & prefilled details
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [detectedOrderPhone, setDetectedOrderPhone] = useState<string>('');
  const [detectedOrderAddress, setDetectedOrderAddress] = useState<string>('');

  // Auto-Order Closing toggle state
  const [autoOrderClosing, setAutoOrderClosing] = useState<boolean>(true);
  const [toggleLoading, setToggleLoading] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchAutoOrderSetting = async () => {
    try {
      const res = await chatApi.getAutoOrderSetting();
      if (res.success && res.data) {
        setAutoOrderClosing(res.data.autoOrderClosing);
      }
    } catch (err) {
      console.error('Failed to get auto-order setting', err);
    }
  };

  const handleToggleAutoOrder = async () => {
    setToggleLoading(true);
    try {
      const res = await chatApi.updateAutoOrderSetting(!autoOrderClosing);
      if (res.success && res.data) {
        setAutoOrderClosing(res.data.autoOrderClosing);
      }
    } catch (err) {
      console.error('Failed to toggle auto order', err);
    } finally {
      setToggleLoading(false);
    }
  };

  const fetchConversations = async () => {
    try {
      const res = await chatApi.getConversations({ limit: 50 });
      if (res.success && res.data) {
        const list: Conversation[] = Array.isArray(res.data)
          ? res.data
          : (res.data as any).conversations || [];
        setConversations(list);

        const dbTags: Record<string, CustomerTagKey> = {};
        list.forEach((c: Conversation) => {
          const tag = c.customer?.customTag as CustomerTagKey | undefined;
          if (tag && CUSTOMER_TAGS[tag]) {
            dbTags[c.id] = tag;
          }
        });
        setManualTags((prev) => ({ ...dbTags, ...prev }));

        if (list.length > 0 && !activeConversation) {
          setActiveConversation(list[0]);
        } else if (activeConversation) {
          const refreshed = list.find((item) => item.id === activeConversation.id);
          if (refreshed) setActiveConversation(refreshed);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (convId: string) => {
    try {
      const res = await chatApi.getMessages(convId);
      if (res.success && res.data) {
        const list = Array.isArray(res.data) ? res.data : (res.data as any).messages || [];
        setMessages(list);
      }
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrdersAndProducts = async () => {
    try {
      const [ordRes, prodRes] = await Promise.all([
        orderApi.getOrders(),
        productApi.getProducts(),
      ]);
      if (ordRes.success && ordRes.data) {
        const list = Array.isArray(ordRes.data) ? ordRes.data : (ordRes.data as any).orders || [];
        setAllOrders(list);
      }
      if (prodRes.success && prodRes.data) {
        const pList = Array.isArray(prodRes.data)
          ? prodRes.data
          : (prodRes.data as any).products || [];
        setCatalogProducts(pList);
      }
    } catch (err) {
      console.error('Failed to fetch orders/products:', err);
    }
  };

  useEffect(() => {
    fetchConversations();
    fetchOrdersAndProducts();
    fetchAutoOrderSetting();
  }, []);

  useEffect(() => {
    if (activeConversation?.id) {
      fetchMessages(activeConversation.id);
    }
  }, [activeConversation?.id]);

  useEffect(() => {
    const socket = getSocketClient();

    const handleNewMessage = (payload: any) => {
      const msg: Message = payload?.message || payload;
      const convId = payload?.conversationId || msg?.conversationId;
      if (activeConversation && convId === activeConversation.id && msg?.id) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        chatApi.markConversationRead(activeConversation.id).catch(() => {});
      }
      fetchConversations();
    };

    const handleMessageUpdated = (payload: any) => {
      const updated: Message = payload?.message;
      if (!updated?.id) return;
      setMessages((prev) => prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m)));
    };

    const handleOrderSync = () => {
      fetchOrdersAndProducts();
      fetchConversations();
    };

    socket.on('chat:new-message', handleNewMessage);
    socket.on('chat:message-updated', handleMessageUpdated);
    socket.on('order:created', handleOrderSync);
    socket.on('order:status-changed', handleOrderSync);

    return () => {
      socket.off('chat:new-message', handleNewMessage);
      socket.off('chat:message-updated', handleMessageUpdated);
      socket.off('order:created', handleOrderSync);
      socket.off('order:status-changed', handleOrderSync);
    };
  }, [activeConversation?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConversation) return;

    const content = inputText.trim();
    setInputText('');

    try {
      await chatApi.sendMessage({
        conversationId: activeConversation.id,
        content,
        messageType: 'TEXT',
      });
      await fetchMessages(activeConversation.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendProductCard = async (prod: Product) => {
    if (!activeConversation) return;
    setIsProductPickerOpen(false);

    const variantsSummary =
      prod.variants && prod.variants.length > 0
        ? prod.variants
            .map((v) => `${[v.size, v.color].filter(Boolean).join('/')}: còn ${v.stock}`)
            .join(', ')
        : undefined;

    const cardContent =
      `Dạ shop gửi thông tin mẫu ${prod.name} ạ:\n` +
      `• Giá ưu đãi: ${prod.price.toLocaleString('vi-VN')}đ\n` +
      `• Tình trạng kho: Còn ${prod.stock} sản phẩm${variantsSummary ? ` (${variantsSummary})` : ''}`;

    try {
      await chatApi.sendMessage({
        conversationId: activeConversation.id,
        content: cardContent,
        messageType: 'PRODUCT_CARD',
        metadata: {
          productId: prod.id,
          sku: prod.sku,
          name: prod.name,
          price: prod.price,
          stock: prod.stock,
          imageUrl: prod.imageUrl || null,
          variantsSummary,
        },
      });
      await fetchMessages(activeConversation.id);
    } catch (err) {
      console.error('Failed to send product card:', err);
    }
  };

  const handleToggleHideComment = async (msg: Message) => {
    try {
      const nextHidden = !msg.isHidden;
      const res = await chatApi.toggleHideMessage(msg.id, nextHidden);
      if (res.success && res.data) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, isHidden: nextHidden } : m))
        );
      }
    } catch (err) {
      console.error('Failed to toggle hide comment:', err);
    }
  };

  const handleReplyComment = (msg: Message) => {
    const custName = activeConversation?.customer?.name || 'bạn';
    setInputText(`Dạ chào ${custName}, shop đã ẩn SĐT bảo mật và inbox tư vấn đơn cho mình ngay nhé! (Phản hồi: "${msg.content.slice(0, 32)}...")`);
    inputRef.current?.focus();
  };

  // Client-side combined filtering (Channel + Unread/No-order + Search)
  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      const ch: ConversationChannel = c.channel || 'FB_MESSENGER';
      if (channelFilter === 'FB_MESSENGER' && ch !== 'FB_MESSENGER') return false;
      if (
        channelFilter === 'COMMENT_LIVE' &&
        ch !== 'FB_COMMENT' &&
        ch !== 'FB_LIVESTREAM'
      ) {
        return false;
      }
      if (channelFilter === 'SHOPEE_CHAT' && ch !== 'SHOPEE_CHAT') return false;

      if (statusFilter === 'UNREAD' && (!c.unreadCount || c.unreadCount <= 0)) {
        return false;
      }
      if (statusFilter === 'NO_ORDER') {
        const hasOrd =
          c.hasOrder || allOrders.some((o) => o.customerId === c.customerId);
        if (hasOrd) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = (c.customer?.name || '').toLowerCase().includes(q);
        const phoneMatch = (c.customer?.phone || '').toLowerCase().includes(q);
        const msgMatch = (c.lastMessage || '').toLowerCase().includes(q);
        return nameMatch || phoneMatch || msgMatch;
      }
      return true;
    });
  }, [conversations, channelFilter, statusFilter, searchQuery, allOrders]);

  const unreadConversationsCount = useMemo(
    () => conversations.filter((c) => (c.unreadCount || 0) > 0).length,
    [conversations]
  );

  // Smart detection of phone numbers & addresses in customer messages
  const detectedPhone = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.senderType === 'CUSTOMER') {
        const match = m.content.match(PHONE_REGEX);
        if (match) return match[0].replace(/[\s.-]/g, '');
      }
    }
    return null;
  }, [messages]);

  const detectedAddress = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.senderType === 'CUSTOMER') {
        const match = m.content.match(
          /(?:địa chỉ|giao về|ship về|giao qua|nhận tại|về|ở)\s*[:：]?\s*([^,\n.!]+(?:,[^,\n.!]+)*)/i
        );
        if (match && match[1].trim().length >= 6) {
          return match[1].trim();
        }
      }
    }
    return null;
  }, [messages]);

  const customerOrders = useMemo(() => {
    if (!activeConversation) return [];
    return allOrders.filter((o) => o.customerId === activeConversation.customerId);
  }, [allOrders, activeConversation]);

  const autoTagInfo = useMemo(() => {
    if (!activeConversation) return { tag: 'NEW' as CustomerTagKey, reason: 'Chưa phát sinh đơn' };
    return autoClassifyCustomer(customerOrders);
  }, [customerOrders, activeConversation]);

  const isManualOverride = Boolean(
    activeConversation && (manualTags[activeConversation.id] || activeConversation.customer?.customTag)
  );
  const activeTagKey =
    (activeConversation &&
      (manualTags[activeConversation.id] ||
        (activeConversation.customer?.customTag as CustomerTagKey))) ||
    autoTagInfo.tag;
  const activeTag = getCustomerTag(activeTagKey);

  const activeChannel: ConversationChannel = activeConversation?.channel || 'FB_MESSENGER';
  const activeChannelMeta = CHANNEL_BADGES[activeChannel] || CHANNEL_BADGES.FB_MESSENGER;
  const isCommentOrLive =
    activeChannel === 'FB_COMMENT' || activeChannel === 'FB_LIVESTREAM';

  const handleSelectTag = async (k: CustomerTagKey) => {
    if (!activeConversation) return;
    const convId = activeConversation.id;
    const customerId = activeConversation.customerId;

    setManualTags((prev) => ({ ...prev, [convId]: k }));
    setIsTagDropdownOpen(false);

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId ? { ...c, customer: { ...c.customer, customTag: k } } : c
      )
    );
    setActiveConversation((prev) =>
      prev ? { ...prev, customer: { ...prev.customer, customTag: k } } : null
    );

    try {
      await chatApi.updateCustomerTag(customerId, k);
    } catch (err) {
      console.error('Lỗi lưu phân loại khách vào DB:', err);
    }
  };

  const handleResetTag = async () => {
    if (!activeConversation) return;
    const convId = activeConversation.id;
    const customerId = activeConversation.customerId;

    setManualTags((prev) => {
      const next = { ...prev };
      delete next[convId];
      return next;
    });
    setIsTagDropdownOpen(false);

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId ? { ...c, customer: { ...c.customer, customTag: null } } : c
      )
    );
    setActiveConversation((prev) =>
      prev ? { ...prev, customer: { ...prev.customer, customTag: null } } : null
    );

    try {
      await chatApi.updateCustomerTag(customerId, null);
    } catch (err) {
      console.error('Lỗi khôi phục phân loại khách trong DB:', err);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      <FacebookConnectCard />

      {/* KHUNG HỘP THƯ ĐA KÊNH HỢP NHẤT 3 CỘT */}
      <div className="flex-1 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex animate-in fade-in duration-200">
        {/* CỘT 1: DANH SÁCH HỘI THOẠI & BỘ LỌC ĐA KÊNH */}
        <div className="w-64 xl:w-72 border-r border-slate-200 flex flex-col justify-between shrink-0 overflow-hidden bg-slate-50/50">
          <div className="flex flex-col h-full overflow-hidden">
            {/* Header Search & Filters */}
            <div className="p-3 border-b border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Hộp Thư Đa Kênh
                  </h3>
                </div>
                <div
                  className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200"
                  title={
                    autoOrderClosing
                      ? 'Chế độ AI tự động chốt đơn đang BẬT'
                      : 'Chế độ tạo đơn thủ công (TẮT)'
                  }
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      autoOrderClosing ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  <span className="text-[10px] font-bold text-slate-600">
                    {autoOrderClosing ? 'AI Auto' : 'Thủ công'}
                  </span>
                </div>
              </div>

              {/* Channel Filter Pills */}
              <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-lg text-[11px] font-semibold">
                {[
                  { id: 'ALL', label: 'Tất cả' },
                  { id: 'FB_MESSENGER', label: 'Inbox' },
                  { id: 'COMMENT_LIVE', label: 'Live/Cmt' },
                  { id: 'SHOPEE_CHAT', label: 'Shopee' },
                ].map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannelFilter(ch.id as any)}
                    className={`py-1 rounded-md text-center transition-colors ${
                      channelFilter === ch.id
                        ? 'bg-white text-blue-700 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              {/* Status Filter Tabs (Tất cả / Chưa đọc / Chưa lên đơn) */}
              <div className="flex flex-wrap items-center gap-1 text-[11px]">
                {[
                  { id: 'ALL', label: 'Mọi trạng thái' },
                  {
                    id: 'UNREAD',
                    label: `Chưa đọc${unreadConversationsCount > 0 ? ` (${unreadConversationsCount})` : ''}`,
                  },
                  { id: 'NO_ORDER', label: 'Chưa lên đơn' },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(st.id as any)}
                    className={`px-2 py-1 rounded-md border font-semibold transition-colors ${
                      statusFilter === st.id
                        ? 'bg-blue-50 border-blue-200 text-blue-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên khách, SĐT, nội dung..."
                  className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {/* Conversation List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <div className="p-6 text-center text-sm text-slate-400">Đang tải hộp thư...</div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Không có hội thoại nào khớp bộ lọc hiện tại
                </div>
              ) : (
                filteredConversations.map((c, idx) => {
                  const isActive = activeConversation?.id === c.id;
                  const cOrders = allOrders.filter((o) => o.customerId === c.customerId);
                  const cTagKey =
                    manualTags[c.id] ||
                    (c.customer?.customTag as CustomerTagKey) ||
                    autoClassifyCustomer(cOrders).tag;
                  const cTag = getCustomerTag(cTagKey);
                  const chMeta =
                    CHANNEL_BADGES[c.channel || 'FB_MESSENGER'] || CHANNEL_BADGES.FB_MESSENGER;
                  const unread = c.unreadCount || 0;
                  const hasOrd = c.hasOrder || cOrders.length > 0;

                  return (
                    <button
                      key={c.id || `conv-${idx}`}
                      onClick={() => {
                        setActiveConversation(c);
                        setIsTagDropdownOpen(false);
                      }}
                      className={`w-full p-3 text-left flex items-start gap-2.5 transition-colors ${
                        isActive
                          ? 'bg-blue-50/90 text-blue-900 border-l-3 border-l-blue-600'
                          : 'hover:bg-slate-100/70 text-slate-700'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <div
                          className={`h-10 w-10 rounded-full text-white flex items-center justify-center font-bold text-sm shadow-xs ${
                            c.channel === 'SHOPEE_CHAT'
                              ? 'bg-orange-600'
                              : c.channel === 'FB_LIVESTREAM' || c.channel === 'FB_COMMENT'
                              ? 'bg-rose-600'
                              : 'bg-blue-600'
                          }`}
                        >
                          {c.customer?.name?.[0] || 'K'}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
                            cTag?.badgeBg || 'bg-blue-500'
                          }`}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                            {c.customer?.name || 'Khách hàng'}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {unread > 0 && (
                              <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                                {unread}
                              </span>
                            )}
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${chMeta.className}`}
                            >
                              {chMeta.short}
                            </span>
                          </div>
                        </div>

                        {c.postTitle && (
                          <p className="text-[10px] text-rose-700 font-semibold truncate mt-0.5">
                            📺 {c.postTitle}
                          </p>
                        )}

                        <p
                          className={`text-xs truncate mt-0.5 leading-normal ${
                            unread > 0 ? 'font-semibold text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          {c.lastMessage || 'Chưa có tin nhắn'}
                        </p>

                        <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                              cTag?.color || 'text-blue-700 border-blue-200 bg-blue-50'
                            }`}
                          >
                            {cTag?.label || 'Khách mới'}
                          </span>
                          {!hasOrd && (
                            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                              Chưa lên đơn
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* CỘT 2: KHUNG CHAT / XỬ LÝ BÌNH LUẬN LIVESTREAM / SHOPEE CHAT */}
        <div className="flex-1 min-w-0 flex flex-col justify-between bg-white">
          {activeConversation ? (
            <>
              {/* Header Window */}
              <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between bg-slate-50 gap-2">
                <div className="flex items-center gap-2.5 min-w-[200px] flex-1 overflow-hidden">
                  <div
                    className={`h-9 w-9 rounded-full text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0 ${
                      activeChannel === 'SHOPEE_CHAT'
                        ? 'bg-orange-600'
                        : isCommentOrLive
                        ? 'bg-rose-600'
                        : 'bg-blue-600'
                    }`}
                  >
                    {activeConversation.customer?.name?.[0] || 'K'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-slate-900 text-base truncate">
                        {activeConversation.customer?.name || 'Khách hàng'}
                      </h3>

                      {/* Tag Dropdown Badge */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setIsTagDropdownOpen(!isTagDropdownOpen)}
                          className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border flex items-center gap-1.5 transition-all shadow-2xs hover:opacity-90 ${
                            activeTag?.color || 'text-blue-700 border-blue-200 bg-blue-50'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              activeTag?.badgeBg || 'bg-blue-500'
                            }`}
                          />
                          <span>{activeTag?.label || 'Khách mới'}</span>
                          <ChevronDown className="h-3 w-3 opacity-60" />
                        </button>

                        {isTagDropdownOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-30"
                              onClick={() => setIsTagDropdownOpen(false)}
                            />
                            <div className="absolute left-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl z-40 py-1.5 text-xs">
                              <div className="px-3 py-1.5 flex items-center justify-between border-b border-slate-100">
                                <span className="font-bold text-slate-500 uppercase text-[10px]">
                                  Phân loại khách
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-blue-50 text-blue-700">
                                  {isManualOverride ? 'Thủ công' : 'Tự động'}
                                </span>
                              </div>
                              <div className="py-1">
                                {(Object.keys(CUSTOMER_TAGS) as CustomerTagKey[]).map((k) => {
                                  const t = CUSTOMER_TAGS[k];
                                  const isSelected = activeTagKey === k;
                                  return (
                                    <button
                                      key={k}
                                      type="button"
                                      onClick={() => handleSelectTag(k)}
                                      className="w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50"
                                    >
                                      <span className="flex items-center gap-2">
                                        <span className={`h-2 w-2 rounded-full ${t.badgeBg}`} />
                                        <span className="font-semibold text-slate-800">
                                          {t.label}
                                        </span>
                                      </span>
                                      {isSelected && <Check className="h-3.5 w-3.5 text-blue-600" />}
                                    </button>
                                  );
                                })}
                              </div>
                              {isManualOverride && (
                                <div className="p-1 border-t border-slate-100">
                                  <button
                                    type="button"
                                    onClick={handleResetTag}
                                    className="w-full px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg flex items-center gap-1.5"
                                  >
                                    <RotateCcw className="h-3 w-3 text-blue-600" />
                                    <span>
                                      Khôi phục tự động ({getCustomerTag(autoTagInfo.tag).label})
                                    </span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mt-0.5">
                      <span
                        className={`px-1.5 py-0.2 rounded border text-[10px] font-bold ${activeChannelMeta.className}`}
                      >
                        {activeChannelMeta.full}
                      </span>
                      {activeConversation.postTitle && (
                        <span className="text-[11px] text-rose-700 font-semibold truncate">
                          · {activeConversation.postTitle}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Header Action Controls */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg">
                    <span className="text-xs font-semibold text-slate-700 hidden xl:inline">
                      AI Tự chốt:
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={autoOrderClosing}
                      disabled={toggleLoading}
                      onClick={handleToggleAutoOrder}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        autoOrderClosing ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                          autoOrderClosing ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <a
                    href="/demo-customer-chat"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-lg transition-colors"
                    title="Mở Cổng Giả Lập Đa Kênh (Messenger / Livestream / Shopee Chat)"
                  >
                    <Smartphone className="h-4 w-4" />
                  </a>

                  <button
                    onClick={() => {
                      setDetectedOrderPhone(
                        detectedPhone || activeConversation.customer?.phone || ''
                      );
                      setDetectedOrderAddress(
                        detectedAddress || activeConversation.customer?.address || ''
                      );
                      setIsQuickOrderOpen(true);
                    }}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tạo đơn</span>
                  </button>
                </div>
              </div>

              {/* Livestream / Comment Moderation Banner */}
              {isCommentOrLive && (
                <div className="px-5 py-2 bg-rose-50/80 border-b border-rose-200 flex items-center justify-between text-xs text-rose-900">
                  <div className="flex items-center gap-2 font-medium">
                    <Video className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>
                      Luồng bình luận công khai:{' '}
                      <strong>
                        {activeConversation.postTitle || 'Bài viết Fanpage / Phiên Livestream'}
                      </strong>
                    </span>
                  </div>
                  <span className="text-[11px] text-rose-700 font-semibold">
                    Ẩn bình luận chứa SĐT để chống đối thủ cướp khách
                  </span>
                </div>
              )}

              {activeChannel === 'SHOPEE_CHAT' && (
                <div className="px-5 py-2 bg-orange-50/80 border-b border-orange-200 flex items-center justify-between text-xs text-orange-900">
                  <div className="flex items-center gap-2 font-medium">
                    <Store className="h-4 w-4 text-orange-600 shrink-0" />
                    <span>
                      Luồng chat người mua từ <strong>Shopee Official Store</strong> — phản hồi trực tiếp không cần mở Shopee Seller Center.
                    </span>
                  </div>
                </div>
              )}

              {/* Messages Scroll Thread */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-[#f8fafc]">
                {messages.map((m, idx) => {
                  const isCustomer = m.senderType === 'CUSTOMER';
                  const isQR = m.messageType === 'QR_CODE';
                  const isProductCard = m.messageType === 'PRODUCT_CARD';
                  const cardMeta = (m.metadata || null) as ProductCardMetadata | null;
                  const containsPhone = isCustomer && PHONE_REGEX.test(m.content);
                  const isOrderConfirm =
                    !isCustomer &&
                    (m.content.includes('xác nhận lên đơn hàng') ||
                      m.content.includes('chốt đơn thành công'));

                  return (
                    <div
                      key={m.id || `msg-${idx}`}
                      className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-lg p-3.5 rounded-2xl text-sm leading-relaxed shadow-xs ${
                          isCustomer
                            ? m.isHidden
                              ? 'bg-slate-100 text-slate-500 border border-dashed border-slate-300 rounded-bl-none'
                              : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                            : isQR
                            ? 'bg-blue-50 text-blue-900 border border-blue-200 rounded-br-none'
                            : isProductCard
                            ? 'bg-white text-slate-900 border border-indigo-200 rounded-br-none'
                            : isOrderConfirm
                            ? 'bg-emerald-50 text-slate-900 border border-emerald-200 rounded-br-none'
                            : 'bg-blue-600 text-white rounded-br-none'
                        }`}
                      >
                        {/* Phone Leak Warning / Hidden Badge on Public Comments */}
                        {isCustomer && isCommentOrLive && m.isHidden && (
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 pb-1.5 mb-1.5 border-b border-slate-200">
                            <EyeOff className="h-3.5 w-3.5 text-amber-600" />
                            <span>Đã ẩn bình luận này khỏi bài viết công khai</span>
                          </div>
                        )}

                        {isCustomer && isCommentOrLive && containsPhone && !m.isHidden && (
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-1 rounded-md mb-2 border border-rose-200">
                            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                            <span>Phát hiện SĐT khách hàng trên bình luận công khai!</span>
                          </div>
                        )}

                        {isOrderConfirm && (
                          <div className="flex items-center gap-2 font-bold text-emerald-800 pb-2 mb-2 border-b border-emerald-200 text-xs">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>XÁC NHẬN ĐƠN HÀNG THÀNH CÔNG</span>
                          </div>
                        )}

                        {/* Product Card Attachment */}
                        {isProductCard && cardMeta && (
                          <div className="mb-2.5 p-3 bg-indigo-50/60 border border-indigo-200 rounded-xl flex items-center gap-3">
                            {cardMeta.imageUrl ? (
                              <img
                                src={cardMeta.imageUrl}
                                alt={cardMeta.name}
                                className="h-14 w-14 rounded-lg object-cover border border-white shadow-2xs shrink-0"
                              />
                            ) : (
                              <div className="h-14 w-14 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                                <Package className="h-6 w-6" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-[10px] font-mono font-bold text-indigo-600 uppercase">
                                THẺ SẢN PHẨM · {cardMeta.sku || 'KHO CHÍNH'}
                              </div>
                              <div className="font-bold text-slate-900 text-sm truncate">
                                {cardMeta.name}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-bold text-blue-700 font-mono text-xs">
                                  {Number(cardMeta.price || 0).toLocaleString('vi-VN')}đ
                                </span>
                                {cardMeta.stock !== undefined && (
                                  <span className="text-[11px] text-emerald-700 font-semibold">
                                    · Sẵn kho {cardMeta.stock}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* VietQR Card */}
                        {isQR && (
                          <div className="space-y-2.5">
                            <div className="flex items-center gap-2 font-bold text-blue-700 pb-2 border-b border-blue-200 text-sm">
                              <QrCode className="h-4.5 w-4.5 text-blue-600" />
                              <span>MÃ THANH TOÁN VIETQR</span>
                            </div>
                            <div className="p-3 bg-white rounded-xl border border-blue-200 flex flex-col items-center justify-center my-2.5 shadow-xs">
                              <img
                                src={(() => {
                                  const matchAmount = m.content.match(/(\d[\d.]*)\s*đ/);
                                  const amountStr = matchAmount
                                    ? matchAmount[1].replace(/\./g, '')
                                    : '180000';
                                  const matchCode = m.content.match(/#(\w+)/);
                                  const code = matchCode ? matchCode[1] : '';
                                  return `https://img.vietqr.io/image/970422-0123456789-compact2.png?amount=${amountStr}&addInfo=TDMU${code}%20thanh%20toan&accountName=OMNICHANNEL%20HUB`;
                                })()}
                                alt="Mã VietQR Thanh Toán"
                                className="w-44 h-44 object-contain rounded-lg"
                              />
                              <span className="text-xs text-slate-500 font-medium mt-1.5">
                                Quét mã VietQR để thanh toán tự động
                              </span>
                            </div>
                          </div>
                        )}

                        <p className="whitespace-pre-line leading-relaxed">{m.content}</p>
                        <span
                          className={`text-[11px] mt-1.5 block text-right ${
                            isCustomer
                              ? 'text-slate-400'
                              : isQR
                              ? 'text-blue-500'
                              : isProductCard
                              ? 'text-slate-400'
                              : isOrderConfirm
                              ? 'text-emerald-700'
                              : 'text-blue-100'
                          }`}
                        >
                          {new Date(m.createdAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      {/* Comment Moderation Actions (Hide Phone / Reply Comment) */}
                      {isCustomer && isCommentOrLive && (
                        <div className="mt-1 flex items-center gap-2 pl-1">
                          <button
                            type="button"
                            onClick={() => handleToggleHideComment(m)}
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded border inline-flex items-center gap-1 transition-colors ${
                              m.isHidden
                                ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                                : containsPhone
                                ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {m.isHidden ? (
                              <>
                                <Eye className="h-3 w-3" />
                                <span>Hiện lại comment</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3 w-3" />
                                <span>{containsPhone ? 'Ẩn ngay SĐT' : 'Ẩn comment'}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleReplyComment(m)}
                            className="text-[11px] font-semibold px-2 py-0.5 rounded border bg-white text-blue-700 border-blue-200 hover:bg-blue-50 inline-flex items-center gap-1"
                          >
                            <Reply className="h-3 w-3" />
                            <span>Trả lời comment</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Response & Product Card Toolbar */}
              <div className="px-4 py-2 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs relative">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <span className="font-semibold text-slate-500 shrink-0">Mẫu nhanh:</span>
                  {QUICK_REPLIES.map((qr) => (
                    <button
                      key={qr.label}
                      type="button"
                      onClick={() => setInputText(qr.text)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-medium text-slate-600 shrink-0"
                    >
                      {qr.label}
                    </button>
                  ))}
                </div>

                {/* Product Card Sender Popover */}
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsProductPickerOpen(!isProductPickerOpen)}
                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg font-bold inline-flex items-center gap-1.5"
                    title="Gửi thẻ & ảnh sản phẩm từ kho vào khung chat"
                  >
                    <Package className="h-3.5 w-3.5" />
                    <span>Gửi SP</span>
                  </button>

                  {isProductPickerOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setIsProductPickerOpen(false)}
                      />
                      <div className="absolute right-0 bottom-9 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl z-30 overflow-hidden">
                        <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 font-bold text-slate-700 text-xs">
                          Chọn sản phẩm gửi tư vấn cho khách
                        </div>
                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                          {catalogProducts.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleSendProductCard(p)}
                              className="w-full p-2.5 text-left hover:bg-indigo-50/60 flex items-center gap-2.5 transition-colors"
                            >
                              {p.imageUrl ? (
                                <img
                                  src={p.imageUrl}
                                  alt={p.name}
                                  className="h-10 w-10 rounded-lg object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                                  <Package className="h-4 w-4 text-slate-400" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="font-bold text-slate-900 text-xs truncate">
                                  {p.name}
                                </div>
                                <div className="text-[11px] text-slate-500 flex items-center justify-between mt-0.5">
                                  <span className="font-mono font-bold text-blue-600">
                                    {p.price.toLocaleString('vi-VN')}đ
                                  </span>
                                  <span>Tồn: {p.stock}</span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Input Form Footer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3.5 border-t border-slate-200 flex items-center gap-2.5 bg-white"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    isCommentOrLive
                      ? 'Nhập phản hồi bình luận hoặc nhắn riêng cho khách...'
                      : activeChannel === 'SHOPEE_CHAT'
                      ? 'Nhập phản hồi tới người mua Shopee...'
                      : 'Nhập tin nhắn tư vấn khách hàng...'
                  }
                  className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
                >
                  <Send className="h-4 w-4" />
                  <span>Gửi</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-sm text-slate-400">
              <MessageSquare className="h-12 w-12 text-slate-300 mb-2" />
              <span>Chọn một hội thoại bên trái để tư vấn & chốt đơn đa kênh!</span>
            </div>
          )}
        </div>

        {/* CỘT 3: HỒ SƠ CRM & LỊCH SỬ ĐƠN KHÁCH HÀNG */}
        {activeConversation && (
          <div className="hidden lg:flex w-60 xl:w-72 border-l border-slate-200 p-4 bg-slate-50/50 flex-col justify-between shrink-0 overflow-x-hidden overflow-y-auto">
            <div className="space-y-4">
              <div className="text-center pb-3 border-b border-slate-200">
                <div className="h-12 w-12 rounded-full bg-blue-600 text-white font-bold text-lg flex items-center justify-center mx-auto mb-2 shadow-xs">
                  {activeConversation.customer?.name?.[0] || 'K'}
                </div>
                <h4 className="font-bold text-slate-900 text-base">
                  {activeConversation.customer?.name || 'Khách hàng'}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">Nguồn: {activeChannelMeta.full}</p>
                <div className="mt-2.5 flex flex-col items-center gap-1">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full border shadow-2xs ${
                      activeTag?.color || 'text-blue-700 border-blue-200 bg-blue-50'
                    }`}
                  >
                    {activeTag?.label || 'Khách mới'}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {isManualOverride ? 'Đã chỉnh sửa thủ công' : `Tự động: ${autoTagInfo.reason}`}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <h5 className="font-bold text-slate-700 uppercase tracking-wider text-xs">
                  Hồ Sơ Khách Hàng
                </h5>
                <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2 text-slate-600 text-sm shadow-xs">
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="text-xs text-slate-500">SĐT:</span>
                    <strong className="text-slate-900 font-mono text-xs tabular-nums">
                      {activeConversation.customer?.phone || detectedPhone || 'Chưa cập nhật'}
                    </strong>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="text-xs text-slate-500">Địa chỉ:</span>
                    <strong className="text-slate-900 text-xs">
                      {activeConversation.customer?.address || detectedAddress || 'Chưa cập nhật'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Lịch sử đơn hàng */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-slate-700 uppercase tracking-wider text-xs">
                    Lịch sử đơn hàng
                  </h5>
                  <span className="text-xs text-slate-500 font-medium">
                    {customerOrders.length} đơn
                  </span>
                </div>
                {customerOrders.length > 0 ? (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {customerOrders.slice(0, 6).map((o, idx) => (
                      <div
                        key={o.id || `order-${idx}`}
                        className="p-2.5 bg-white border border-slate-200 rounded-lg text-xs space-y-1 shadow-2xs"
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span className="text-slate-900 font-mono">
                            #{o.orderCode}{' '}
                            <span className="text-[10px] text-slate-400">({o.channel})</span>
                          </span>
                          <span className="text-blue-600 font-bold">
                            {Number(o.totalAmount).toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-500">
                          <span>{new Date(o.createdAt).toLocaleDateString('vi-VN')}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                            {o.status === 'PAID'
                              ? 'Đã TT'
                              : o.status === 'PACKED'
                              ? 'Đã soạn'
                              : o.status === 'SHIPPED'
                              ? 'Đang giao'
                              : o.status === 'COMPLETED'
                              ? 'Hoàn tất'
                              : o.status === 'RETURNED'
                              ? 'Hoàn hàng'
                              : o.status === 'CANCELLED'
                              ? 'Đã hủy'
                              : 'Đang xử lý'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 bg-white border border-slate-200 rounded-lg text-center text-xs text-slate-400">
                    Chưa có đơn hàng nào
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Quick Order Drawer */}
        {activeConversation && (
          <QuickOrderDrawer
            isOpen={isQuickOrderOpen}
            onClose={() => setIsQuickOrderOpen(false)}
            customerId={activeConversation.customerId}
            customerName={activeConversation.customer?.name || 'Khách hàng'}
            conversationId={activeConversation.id}
            orderChannel={activeChannel === 'SHOPEE_CHAT' ? 'SHOPEE' : 'FACEBOOK'}
            initialPhone={detectedOrderPhone || activeConversation.customer?.phone || ''}
            initialAddress={detectedOrderAddress || activeConversation.customer?.address || ''}
            originalPhone={activeConversation.customer?.phone || ''}
            originalAddress={activeConversation.customer?.address || ''}
            onCustomerUpdated={(updated) => {
              setActiveConversation((prev) => {
                if (!prev) return null;
                return {
                  ...prev,
                  customer: {
                    ...prev.customer,
                    phone: updated.phone ?? prev.customer?.phone,
                    address: updated.address ?? prev.customer?.address,
                  },
                };
              });
              setConversations((prev) =>
                prev.map((c) =>
                  c.customerId === activeConversation.customerId
                    ? {
                        ...c,
                        customer: {
                          ...c.customer,
                          phone: updated.phone ?? c.customer?.phone,
                          address: updated.address ?? c.customer?.address,
                        },
                      }
                    : c
                )
              );
            }}
            onOrderCreated={() => {
              fetchMessages(activeConversation.id);
              fetchOrdersAndProducts();
              fetchConversations();
            }}
          />
        )}
      </div>
    </div>
  );
};
