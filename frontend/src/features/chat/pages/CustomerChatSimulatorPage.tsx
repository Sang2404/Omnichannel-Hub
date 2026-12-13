import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { chatApi, type ConversationChannel } from '../services/chatApi';
import { getSocketClient } from '../../../core/socket/socketClient';
import {
  Send,
  Zap,
  ShoppingBag,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Smartphone,
  ShieldCheck,
  Video,
  MessageSquare,
  Store,
  EyeOff,
} from 'lucide-react';

interface SimulatedMessage {
  id: string;
  messageId?: string;
  sender: 'customer' | 'bot';
  text: string;
  timestamp: string;
  channel: ConversationChannel;
  isHidden?: boolean;
  autoClosed?: boolean;
  order?: any;
  productCard?: {
    name: string;
    price: number;
    sku?: string;
    imageUrl?: string | null;
    stock?: number;
  };
}

interface ScenarioItem {
  title: string;
  desc: string;
  channel: ConversationChannel;
  postTitle?: string;
  payload: {
    name: string;
    phone: string;
    text: string;
  };
}

const CHANNEL_TABS: Array<{
  id: ConversationChannel;
  label: string;
  badge: string;
  accent: string;
  icon: any;
}> = [
  {
    id: 'FB_MESSENGER',
    label: 'FB Messenger',
    badge: 'Tin nhắn riêng',
    accent: 'border-blue-500 bg-blue-600/20 text-blue-300',
    icon: MessageSquare,
  },
  {
    id: 'FB_LIVESTREAM',
    label: 'FB Livestream / Comment',
    badge: 'Bình luận công khai',
    accent: 'border-rose-500 bg-rose-600/20 text-rose-300',
    icon: Video,
  },
  {
    id: 'SHOPEE_CHAT',
    label: 'Shopee Chat',
    badge: 'Chat gian hàng sàn',
    accent: 'border-orange-500 bg-orange-600/20 text-orange-300',
    icon: Store,
  },
];

const SAMPLE_SCENARIOS: ScenarioItem[] = [
  {
    title: 'Messenger 1: Đặt Áo Khoác Gió Chống Nước (Tự động chốt COD)',
    desc: 'Khách nhắn đủ sản phẩm, SĐT và địa chỉ nhận hàng trên Messenger',
    channel: 'FB_MESSENGER',
    payload: {
      name: 'Trần Đại Nghĩa',
      phone: '0988776655',
      text: 'Shop ơi ship cho mình 1 Áo Khoác Gió Chống Nước về 123 Lê Duẩn, Hoàn Kiếm, Hà Nội nhé, SĐT 0988776655 giao hàng mới trả tiền (COD)',
    },
  },
  {
    title: 'Livestream 2: Khách bình luận lộ SĐT chốt đơn trên sóng Live',
    desc: 'Bình luận công khai chứa SĐT ➔ Shop có thể bấm Ẩn comment chống cướp khách',
    channel: 'FB_LIVESTREAM',
    postTitle: 'LIVESTREAM XẢ KHO THU ĐÔNG - ÁO KHOÁC GIÓ & QUẦN JEANS',
    payload: {
      name: 'Huỳnh Văn Khá',
      phone: '0933888999',
      text: 'Chốt 1 Áo Khoác Gió Chống Nước size L về 99 Đại lộ Bình Dương, Thủ Dầu Một nha shop! SĐT 0933888999',
    },
  },
  {
    title: 'Bình luận Bài viết 3: Khách hỏi tư vấn thiếu SĐT (AI không chốt ẩu)',
    desc: 'Bình luận dưới bài đăng Fanpage nhưng chưa để lại số điện thoại',
    channel: 'FB_LIVESTREAM',
    postTitle: 'BST Áo T-Shirt Cotton Unisex Mới Về Kho',
    payload: {
      name: 'Khách Bình Luận Mới',
      phone: '',
      text: 'Shop ơi mẫu Áo T-Shirt Cotton Unisex còn size M giao về Thủ Dầu Một không shop?',
    },
  },
  {
    title: 'Shopee Chat 4: Khách sàn Shopee hỏi size & đặt Quần Jeans',
    desc: 'Tin nhắn từ người mua Shopee đổ thẳng về hộp thư hợp nhất OmniHub',
    channel: 'SHOPEE_CHAT',
    payload: {
      name: 'Nguyễn Thanh Liêm',
      phone: '0977112233',
      text: 'Shop ơi trên Shopee mẫu Quần Jeans Slimfit Nam còn màu xanh đậm không? Giao giúp mình 1 cái về 55 Nguyễn Huệ, Quận 1, TP. HCM, SĐT 0977112233 nhé',
    },
  },
];

export const CustomerChatSimulatorPage: React.FC = () => {
  const [selectedChannel, setSelectedChannel] = useState<ConversationChannel>('FB_MESSENGER');
  const [postTitle, setPostTitle] = useState(
    'LIVESTREAM XẢ KHO THU ĐÔNG - ÁO KHOÁC GIÓ & QUẦN JEANS'
  );
  const [customerName, setCustomerName] = useState('Trần Đại Nghĩa');
  const [customerPhone, setCustomerPhone] = useState('0988776655');
  const [inputText, setInputText] = useState(
    'Shop ơi ship cho mình 1 Áo Khoác Gió Chống Nước về 123 Lê Duẩn, Hoàn Kiếm, Hà Nội nhé, SĐT 0988776655 giao hàng mới trả tiền (COD)'
  );
  const [autoOrderClosing, setAutoOrderClosing] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [toggleLoading, setToggleLoading] = useState<boolean>(false);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);

  const [messages, setMessages] = useState<SimulatedMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      channel: 'FB_MESSENGER',
      text: 'Dạ shop OmniHub xin chào bạn ạ! Bạn có thể giả lập gửi tin nhắn từ Messenger, Bình luận Livestream hoặc Shopee Chat để kiểm tra hộp thư hợp nhất nhé.',
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatApi
      .getAutoOrderSetting()
      .then((res) => {
        if (res.success && res.data) {
          setAutoOrderClosing(res.data.autoOrderClosing);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const socket = getSocketClient();

    const handleMessageUpdated = (payload: any) => {
      const updatedMsg = payload?.message;
      if (!updatedMsg?.id) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.messageId === updatedMsg.id ? { ...m, isHidden: Boolean(updatedMsg.isHidden) } : m
        )
      );
    };

    const handleNewStaffMessage = (payload: any) => {
      const msg = payload?.message;
      if (!msg || msg.senderType !== 'STAFF') return;
      if (activeConvId && payload.conversationId === activeConvId) {
        setMessages((prev) => {
          if (prev.some((m) => m.messageId === msg.id)) return prev;
          return [
            ...prev,
            {
              id: `staff-${msg.id}`,
              messageId: msg.id,
              sender: 'bot',
              channel: selectedChannel,
              text: msg.content,
              productCard:
                msg.messageType === 'PRODUCT_CARD' && msg.metadata
                  ? (msg.metadata as any)
                  : undefined,
              timestamp: new Date(msg.createdAt || Date.now()).toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            },
          ];
        });
      }
    };

    socket.on('chat:message-updated', handleMessageUpdated);
    socket.on('chat:new-message', handleNewStaffMessage);

    return () => {
      socket.off('chat:message-updated', handleMessageUpdated);
      socket.off('chat:new-message', handleNewStaffMessage);
    };
  }, [activeConvId, selectedChannel]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleToggle = async () => {
    setToggleLoading(true);
    try {
      const res = await chatApi.updateAutoOrderSetting(!autoOrderClosing);
      if (res.success && res.data) {
        setAutoOrderClosing(res.data.autoOrderClosing);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setToggleLoading(false);
    }
  };

  const handleSendMessage = async (
    textToSend?: string,
    overrideChannel?: ConversationChannel,
    overrideName?: string,
    overridePhone?: string,
    overridePostTitle?: string
  ) => {
    const text = (textToSend ?? inputText).trim();
    if (!text || loading) return;

    const ch = overrideChannel || selectedChannel;
    const name = overrideName ?? customerName;
    const phone = overridePhone ?? customerPhone;
    const pTitle =
      ch === 'FB_LIVESTREAM' || ch === 'FB_COMMENT'
        ? overridePostTitle || postTitle
        : undefined;

    const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const tempCustId = `cust-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      {
        id: tempCustId,
        sender: 'customer',
        channel: ch,
        text,
        timestamp: timeStr,
      },
    ]);

    if (textToSend === undefined) setInputText('');
    setLoading(true);

    try {
      const res = await chatApi.simulateCustomerMessage({
        name: name.trim() || 'Khách Hàng Demo',
        phone: phone.trim() || undefined,
        text,
        channel: ch,
        postTitle: pTitle,
      });

      const payload = res.data || res;
      if (payload?.conversation?.id) {
        setActiveConvId(payload.conversation.id);
      }
      if (payload?.message?.id) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempCustId ? { ...m, messageId: payload.message.id } : m))
        );
      }

      const replyContent =
        payload?.autoCloseResult?.content ||
        payload?.content ||
        'Dạ shop đã nhận được tương tác của bạn, nhân viên sẽ phản hồi ngay ạ!';
      const autoClosed = Boolean(payload?.autoCloseResult?.autoClosed ?? payload?.autoClosed);
      const orderObj = payload?.autoCloseResult?.order ?? payload?.order ?? null;
      const botMsgId = payload?.autoCloseResult?.botMessage?.id;

      setMessages((prev) => {
        if (botMsgId && prev.some((m) => m.messageId === botMsgId)) return prev;
        return [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            messageId: botMsgId,
            sender: 'bot',
            channel: ch,
            text: replyContent,
            timestamp: new Date().toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            autoClosed,
            order: orderObj,
          },
        ];
      });
    } catch (err) {
      console.error('Simulator send failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const applyScenario = (scenario: ScenarioItem) => {
    setSelectedChannel(scenario.channel);
    if (scenario.postTitle) setPostTitle(scenario.postTitle);
    setCustomerName(scenario.payload.name);
    setCustomerPhone(scenario.payload.phone);
    setInputText(scenario.payload.text);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/chat"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về Hộp Thư Quản Trị</span>
          </Link>
          <div>
            <h1 className="font-bold text-sm sm:text-base text-white flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-blue-400" />
              <span>Cổng Giả Lập Tương Tác Khách Hàng Đa Kênh (Omnichannel Simulator)</span>
            </h1>
            <p className="text-xs text-slate-400">
              Mô phỏng khép kín Facebook Messenger, Bình luận/Livestream & Shopee Chat (100% tự chủ không cần OAuth thật)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleToggle}
            disabled={toggleLoading}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
              autoOrderClosing
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>AI Tự Chốt Đơn: {autoOrderClosing ? 'ĐANG BẬT' : 'ĐANG TẮT'}</span>
          </button>

          <Link
            to="/orders"
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Xem Đơn Hàng</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </header>

      {/* Main 2-Column Simulator */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Channel Selector, Customer Identity & Sample Scenarios */}
        <div className="lg:col-span-5 space-y-5">
          {/* Channel Switcher */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
              1. Chọn kênh khách hàng đang tương tác
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {CHANNEL_TABS.map((ch) => {
                const Icon = ch.icon;
                const active = selectedChannel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannel(ch.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? ch.accent
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="h-4 w-4 mb-1.5" />
                    <div className="text-xs font-bold text-white leading-tight">{ch.label}</div>
                    <div className="text-[10px] opacity-80 mt-0.5">{ch.badge}</div>
                  </button>
                );
              })}
            </div>

            {selectedChannel === 'FB_LIVESTREAM' && (
              <div className="pt-1">
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Tiêu đề phiên Livestream / Bài viết Fanpage:
                </label>
                <input
                  type="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200"
                />
              </div>
            )}
          </div>

          {/* Customer Profile */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
              2. Hồ sơ người mua giả lập
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Tên hiển thị</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">SĐT (nếu có sẵn)</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Để trống nếu khách mới"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white"
                />
              </div>
            </div>
          </div>

          {/* Preset Scenarios */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span>3. Kịch bản Demo 1-Click</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      id: 'reset',
                      sender: 'bot',
                      channel: selectedChannel,
                      text: 'Đã làm mới khung chat mô phỏng. Mời bạn chọn kịch bản bên trái để gửi thử!',
                      timestamp: new Date().toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      }),
                    },
                  ])
                }
                className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Xóa màn hình</span>
              </button>
            </div>

            <div className="space-y-2">
              {SAMPLE_SCENARIOS.map((sc, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-blue-500/50 transition-all space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-100">{sc.title}</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{sc.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => applyScenario(sc)}
                      className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200"
                    >
                      Điền nội dung
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        applyScenario(sc);
                        handleSendMessage(
                          sc.payload.text,
                          sc.channel,
                          sc.payload.name,
                          sc.payload.phone,
                          sc.postTitle
                        );
                      }}
                      className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-[11px] font-bold text-white"
                    >
                      Gửi ngay ➔
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Simulated Phone / Stream Screen */}
        <div className="lg:col-span-7 flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl min-h-[560px]">
          {/* Phone Header */}
          <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className={`h-9 w-9 rounded-full flex items-center justify-center font-bold text-xs ${
                  selectedChannel === 'SHOPEE_CHAT'
                    ? 'bg-orange-600 text-white'
                    : selectedChannel === 'FB_LIVESTREAM'
                    ? 'bg-rose-600 text-white'
                    : 'bg-blue-600 text-white'
                }`}
              >
                {selectedChannel === 'SHOPEE_CHAT'
                  ? 'SP'
                  : selectedChannel === 'FB_LIVESTREAM'
                  ? 'LIVE'
                  : 'FB'}
              </div>
              <div>
                <div className="text-sm font-bold text-white">OmniHub Official Store</div>
                <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  <span>
                    {selectedChannel === 'SHOPEE_CHAT'
                      ? 'Shopee Mall Chat trực tuyến'
                      : selectedChannel === 'FB_LIVESTREAM'
                      ? `Đang phát trực tiếp: ${postTitle}`
                      : 'Facebook Messenger chính thức'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-950/60">
            {messages.map((m) => {
              const isCust = m.sender === 'customer';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isCust ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-md rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                      isCust
                        ? m.isHidden
                          ? 'bg-slate-800/80 border border-amber-500/40 text-slate-400'
                          : 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-slate-800 text-slate-100 border border-slate-700 rounded-bl-none'
                    }`}
                  >
                    {m.isHidden && (
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-400 mb-1">
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Bình luận này đã được Shop ẩn công khai để bảo vệ SĐT khách hàng</span>
                      </div>
                    )}

                    {m.productCard && (
                      <div className="mb-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-700 flex items-center gap-3">
                        {m.productCard.imageUrl && (
                          <img
                            src={m.productCard.imageUrl}
                            alt={m.productCard.name}
                            className="h-12 w-12 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-white text-xs truncate">
                            {m.productCard.name}
                          </div>
                          <div className="text-emerald-400 font-mono font-bold text-xs mt-0.5">
                            {Number(m.productCard.price || 0).toLocaleString('vi-VN')}đ
                          </div>
                          {m.productCard.stock !== undefined && (
                            <div className="text-[10px] text-slate-400">
                              Còn {m.productCard.stock} sản phẩm tại kho
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <p className="whitespace-pre-line">{m.text}</p>

                    {m.autoClosed && m.order && (
                      <div className="mt-2.5 pt-2 border-t border-slate-700 flex items-center justify-between text-[11px] text-emerald-400 font-bold">
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đã tự động tạo đơn #{m.order.orderCode}
                        </span>
                        <span>{Number(m.order.totalAmount || 0).toLocaleString('vi-VN')}đ</span>
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 px-1">{m.timestamp}</span>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3.5 border-t border-slate-800 bg-slate-900 flex items-center gap-2.5"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                selectedChannel === 'FB_LIVESTREAM'
                  ? 'Nhập bình luận công khai trên Livestream...'
                  : selectedChannel === 'SHOPEE_CHAT'
                  ? 'Nhập tin nhắn từ người mua Shopee...'
                  : 'Nhập tin nhắn khách hàng gửi vào Fanpage...'
              }
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>{loading ? 'Đang gửi...' : 'Gửi'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
