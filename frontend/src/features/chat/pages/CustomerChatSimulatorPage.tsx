import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { chatApi } from '../services/chatApi';
import {
  Send,
  Zap,
  ShoppingBag,
  ArrowLeft,
  Truck,
  CheckCircle2,
  Clock,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Smartphone,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

interface SimulatedMessage {
  id: string;
  sender: 'customer' | 'bot';
  text: string;
  timestamp: string;
  autoClosed?: boolean;
  order?: any;
}

const SAMPLE_SCENARIOS = [
  {
    title: 'Kịch bản 1: Đặt Áo Khoác Gió Chống Nước (COD 100%)',
    desc: 'Khách nhắn rõ sản phẩm thời trang, SĐT và địa chỉ nhận hàng',
    payload: {
      name: 'Trần Đại Nghĩa',
      phone: '0988776655',
      text: 'Shop ơi ship cho mình 1 Áo Khoác Gió Chống Nước về 123 Lê Duẩn, Hoàn Kiếm, Hà Nội nhé, SĐT 0988776655 giao hàng mới trả tiền (COD)',
    },
  },
  {
    title: 'Kịch bản 2: Đặt Quần Jeans Slimfit Nam',
    desc: 'Tin nhắn tự nhiên, AI tự trích xuất thực thể sản phẩm kho',
    payload: {
      name: 'Nguyễn Thanh Liêm',
      phone: '0977112233',
      text: 'Shop còn Quần Jeans Slimfit Nam không? Ship giúp mình 1 cái về 55 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. HCM, SĐT 0977112233, mình thanh toán tiền mặt khi nhận hàng nha',
    },
  },
  {
    title: 'Kịch bản 3: Khách mới thiếu số điện thoại (AI không chốt ẩu)',
    desc: 'Chỉ có địa chỉ nhưng thiếu SĐT ➔ Hệ thống xin thêm thông tin',
    payload: {
      name: 'Khách Hỏi Mua Hàng',
      phone: '',
      text: 'Shop ơi giao cho mình 1 Áo T-Shirt Cotton Unisex về 88 Cách Mạng Tháng 8, Thủ Dầu Một với shop',
    },
  },
  {
    title: 'Kịch bản 4: Đặt 2 Áo T-Shirt Cotton Unisex (COD)',
    desc: 'Khách đặt số lượng 2 sản phẩm quần áo và yêu cầu ship COD',
    payload: {
      name: 'Trần Đại Nghĩa',
      phone: '0988776655',
      text: 'Em lấy 2 Áo T-Shirt Cotton Unisex giao qua 123 Lê Duẩn, Hoàn Kiếm, Hà Nội, SĐT em 0988776655 nha shop, ship COD nha',
    },
  },
];

export const CustomerChatSimulatorPage: React.FC = () => {
  const [customerName, setCustomerName] = useState('Trần Đại Nghĩa');
  const [customerPhone, setCustomerPhone] = useState('0988776655');
  const [inputText, setInputText] = useState(
    'Shop ơi ship cho mình 1 Áo Khoác Gió Chống Nước về 123 Lê Duẩn, Hoàn Kiếm, Hà Nội nhé, SĐT 0988776655 giao hàng mới trả tiền (COD)'
  );
  const [autoOrderClosing, setAutoOrderClosing] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [toggleLoading, setToggleLoading] = useState<boolean>(false);

  const [messages, setMessages] = useState<SimulatedMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Dạ shop OmniHub xin chào bạn ạ! Bạn đang quan tâm mẫu sản phẩm nào để shop tư vấn cho mình nhé! ❤️',
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch current toggle state
    chatApi.getAutoOrderSetting().then((res) => {
      if (res.success && res.data) {
        setAutoOrderClosing(res.data.autoOrderClosing);
      }
    }).catch(console.error);
  }, []);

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

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || loading) return;

    const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    // 1. Append Customer message
    const custMsg: SimulatedMessage = {
      id: String(Date.now()),
      sender: 'customer',
      text,
      timestamp: timeStr,
    };

    setMessages((prev) => [...prev, custMsg]);
    setInputText('');
    setLoading(true);

    try {
      const res = await chatApi.simulateCustomerMessage({
        name: customerName,
        phone: customerPhone,
        text,
      });

      if (res.success && res.data) {
        const botReply = res.data.content || (res as any).content || 'Đã nhận được tin nhắn của bạn.';
        const autoClosed = Boolean(res.data.autoClosed ?? (res as any).autoClosed);
        const order = res.data.order ?? (res as any).order ?? null;

        setMessages((prev) => [
          ...prev,
          {
            id: String(Date.now() + 1),
            sender: 'bot',
            text: botReply,
            timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            autoClosed,
            order,
          },
        ]);
      }
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          sender: 'bot',
          text: 'Dạ xin lỗi bạn, hệ thống xử lý đang bận. Bạn vui lòng gửi lại tin nhắn nhé!',
          timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyScenario = (scenario: typeof SAMPLE_SCENARIOS[0]) => {
    setCustomerName(scenario.payload.name);
    setCustomerPhone(scenario.payload.phone);
    setInputText(scenario.payload.text);
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'bot',
        text: 'Dạ shop OmniHub xin chào bạn ạ! Bạn đang quan tâm mẫu sản phẩm nào để shop tư vấn cho mình nhé! ❤️',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <Link
            to="/chat"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại trang quản lý</span>
          </Link>
          <div className="h-4 w-[1px] bg-slate-700" />
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <Smartphone className="h-4 w-4" />
            </div>
            <div>
              <h1 className="font-bold text-sm text-white tracking-tight flex items-center gap-2">
                <span>Mô Phỏng Trải Nghiệm Khách Hàng (Customer Channel Simulator)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  INTERACTIVE
                </span>
              </h1>
              <p className="text-[11px] text-slate-400">
                Kênh trải nghiệm gửi tin nhắn đa kênh từ góc nhìn người mua hàng trên Facebook Messenger
              </p>
            </div>
          </div>
        </div>

        {/* Global Auto-Order Toggle Switch */}
        <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-800 px-3.5 py-1.5 rounded-xl">
          <div className="flex items-center gap-2">
            <Zap className={`h-4 w-4 ${autoOrderClosing ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`} />
            <span className="text-xs font-semibold text-slate-300">Tự động chốt đơn:</span>
          </div>
          <button
            onClick={handleToggle}
            disabled={toggleLoading}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              autoOrderClosing
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${autoOrderClosing ? 'bg-white' : 'bg-slate-500'}`} />
            <span>{autoOrderClosing ? 'ĐANG BẬT' : 'ĐÃ TẮT'}</span>
          </button>
        </div>
      </header>

      {/* Main Content Area: 2 Columns */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Controls, Test Scenarios & Explanations (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Info Card */}
          <div className="p-5 rounded-2xl bg-slate-800/60 border border-slate-700/80 backdrop-blur-sm space-y-3">
            <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider">
              <ShieldCheck className="h-4 w-4" />
              <span>Môi Trường Kiểm Thử Hội Thoại Tự Động</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Trang kiểm thử hoạt động đồng bộ với tiến trình tiếp nhận tin nhắn đa kênh. Cho phép kiểm tra khả năng bóc tách thực thể (NER), nhận diện ý định đặt hàng và quy trình tự động khởi tạo đơn COD, trừ tồn kho và đồng bộ dữ liệu thời gian thực.
            </p>
          </div>

          {/* Customer Profile Controls */}
          <div className="p-5 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-4">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">
              Thông Tin Khách Hàng Mô Phỏng
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 font-medium mb-1">Tên khách hàng</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 font-medium mb-1">Số điện thoại</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* 1-Click Test Scenarios */}
          <div className="p-5 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span>Kịch Bản Thử Nghiệm Nhanh (1-Click)</span>
              </h3>
              <button
                onClick={handleResetChat}
                className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
                title="Làm mới lại khung chat"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Xóa chat</span>
              </button>
            </div>

            <div className="space-y-2">
              {SAMPLE_SCENARIOS.map((sc, idx) => (
                <button
                  key={idx}
                  onClick={() => handleApplyScenario(sc)}
                  className="w-full text-left p-3 rounded-xl bg-slate-900/70 hover:bg-slate-900 border border-slate-700/60 hover:border-blue-500/60 transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200 group-hover:text-blue-400 transition-colors">
                      {sc.title}
                    </span>
                    <span className="text-[10px] text-slate-500">Áp dụng</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-1 italic">
                    "{sc.payload.text}"
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Quick link to Orders Management */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-blue-950/40 border border-blue-900/50 text-xs">
            <span className="text-blue-300">Đơn hàng tự chốt sẽ xuất hiện tại:</span>
            <Link
              to="/orders"
              target="_blank"
              className="text-white font-bold underline flex items-center gap-1 hover:text-blue-200"
            >
              <span>Xem trang Đơn hàng</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* RIGHT COLUMN: Mobile Messenger Chat Mockup (7 cols) */}
        <div className="lg:col-span-7 flex justify-center">
          {/* Smartphone Frame */}
          <div className="w-full max-w-md bg-slate-950 rounded-[40px] border-4 border-slate-800 shadow-2xl overflow-hidden flex flex-col h-[740px] ring-1 ring-slate-700/50 relative">
            {/* Top Phone Speaker & Notch */}
            <div className="h-6 bg-slate-950 flex items-center justify-center relative">
              <div className="w-24 h-4 bg-slate-900 rounded-full flex items-center justify-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-700" />
                <span className="h-1 w-8 rounded-full bg-slate-800" />
              </div>
            </div>

            {/* Messenger Header Bar */}
            <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-md">
                    OH
                  </div>
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-slate-900" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm text-white">OmniHub Store</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-blue-400 fill-blue-400/20" />
                  </div>
                  <span className="text-[11px] text-emerald-400 font-medium">Đang hoạt động · Trả lời tức thì</span>
                </div>
              </div>

              <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                <span>Facebook Bot</span>
              </div>
            </div>

            {/* Message Thread Scroll Area */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-950 text-xs">
              {messages.map((m) => {
                const isCustomer = m.sender === 'customer';
                return (
                  <div key={m.id} className={`flex ${isCustomer ? 'justify-end' : 'justify-start'} animate-in fade-in`}>
                    <div
                      className={`max-w-[85%] rounded-2xl p-3.5 leading-relaxed shadow-sm ${
                        isCustomer
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-slate-800/90 text-slate-200 border border-slate-700/80 rounded-bl-none'
                      }`}
                    >
                      {/* Bot Message Header if Auto-Closed */}
                      {m.autoClosed && (
                        <div className="mb-2.5 pb-2 border-b border-slate-700/80 flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                            <span>XÁC NHẬN ĐƠN HÀNG THÀNH CÔNG</span>
                          </span>
                        </div>
                      )}

                      <p className="whitespace-pre-line text-xs leading-normal">{m.text}</p>

                      {/* Structured Order Card Preview if Bot Created Order */}
                      {m.order && (
                        <div className="mt-3 p-3 rounded-xl bg-slate-900/90 border border-slate-700 text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white font-mono">Đơn hàng #{m.order?.orderCode}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                              <Truck className="h-3 w-3" />
                              <span>{m.order?.paymentMethod || 'COD'}</span>
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 space-y-1 pt-1 border-t border-slate-800">
                            <div>Tổng thanh toán: <strong className="text-emerald-400 font-mono">{Number(m.order?.totalAmount || 0).toLocaleString('vi-VN')}đ</strong></div>
                            <div>Vận đơn GHN: <strong className="text-white font-mono">{m.order?.ghnOrderCode || 'Chờ bưu tá'}</strong></div>
                            <div>Trạng thái: <strong className="text-blue-400">Đang chuẩn bị hàng (Kho đã khóa tồn)</strong></div>
                          </div>
                        </div>
                      )}

                      <span
                        className={`text-[9px] mt-1.5 block text-right ${
                          isCustomer ? 'text-blue-200' : 'text-slate-400'
                        }`}
                      >
                        {m.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-slate-800 text-slate-400 rounded-2xl rounded-bl-none px-4 py-2.5 text-xs flex items-center gap-2 border border-slate-700">
                    <span className="animate-spin rounded-full h-3 w-3 border-2 border-blue-400 border-t-transparent" />
                    <span>OmniHub Bot đang phân tích tin nhắn & chốt đơn...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Nhập tin nhắn khách..."
                disabled={loading}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={loading || !inputText.trim()}
                className="h-9 w-9 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white flex items-center justify-center transition-all shrink-0 cursor-pointer shadow-md shadow-blue-600/30"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
