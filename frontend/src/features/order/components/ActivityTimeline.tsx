import React from 'react';
import type { Order } from '../services/orderApi';
import {
  CheckCircle2,
  Clock,
  Zap,
  PackageCheck,
  Truck,
  CreditCard,
  RotateCcw,
  Ban,
} from 'lucide-react';

interface ActivityTimelineProps {
  order: Order;
}

const fmtTime = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : undefined;

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ order }) => {
  const isCod = order.paymentMethod === 'COD' || !order.paymentMethod;
  const isStockHeld = ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED', 'COMPLETED'].includes(order.status);
  const isPacked = ['PACKED', 'SHIPPED', 'COMPLETED', 'RETURNED'].includes(order.status) || Boolean(order.packedAt);
  const isShipped = ['SHIPPED', 'COMPLETED', 'RETURNED'].includes(order.status) || Boolean(order.shippedAt);
  const isCompleted = order.status === 'COMPLETED';
  const isReturned = order.status === 'RETURNED';
  const isCancelled = order.status === 'CANCELLED';

  const steps: Array<{
    title: string;
    desc: string;
    time: string;
    icon: any;
    tone: 'done' | 'pending' | 'warning' | 'danger';
  }> = [
    {
      title: 'Khởi Tạo Đơn Hàng',
      desc: `Đơn #${order.orderCode} từ kênh ${order.channel} (${isCod ? 'Ship COD' : 'VietQR PayOS'})`,
      time: fmtTime(order.createdAt) || 'Vừa xong',
      icon: Clock,
      tone: 'done',
    },
    isCod
      ? {
          title: 'Khóa Tồn Kho & Đồng Bộ Shopee',
          desc: isStockHeld
            ? 'Đã khấu trừ tồn kho nguyên tử (chống bán âm) và đồng bộ tồn kho sàn'
            : isCancelled || isReturned
            ? 'Tồn kho đã được cộng trả an toàn vào thẻ kho'
            : 'Chờ xử lý kho',
          time: isStockHeld ? 'Tự động' : 'Đã hoàn kho',
          icon: Zap,
          tone: isStockHeld ? 'done' : 'warning',
        }
      : {
          title: 'Xác Thực Thanh Toán VietQR',
          desc:
            order.paymentStatus === 'PAID' || isStockHeld
              ? `Đã nhận tiền qua PayOS ${order.payosPaymentId ? `(${order.payosPaymentId})` : ''} & trừ kho`
              : 'Đang chờ khách quét mã VietQR...',
          time: order.paymentStatus === 'PAID' || isStockHeld ? 'Đã thanh toán' : 'Chờ thanh toán',
          icon: CreditCard,
          tone: order.paymentStatus === 'PAID' || isStockHeld ? 'done' : 'pending',
        },
    {
      title: 'Soạn Hàng & Đóng Gói Tại Kho (PACKED)',
      desc: isPacked
        ? `Đã đóng gói và cấp mã vận đơn ${order.ghnOrderCode ? `(${order.ghnOrderCode})` : ''}`
        : 'Chờ nhân viên kho xác nhận soạn đơn & in phiếu soạn',
      time: fmtTime(order.packedAt) || (isPacked ? 'Đã đóng gói' : 'Chờ soạn'),
      icon: PackageCheck,
      tone: isPacked ? 'done' : 'pending',
    },
    {
      title: 'Bàn Giao Đơn Vị Vận Chuyển (SHIPPED)',
      desc: isShipped
        ? `Bưu tá đã nhận kiện hàng ${order.ghnOrderCode || ''} và gửi thông báo cho khách`
        : 'Chờ bàn giao kiện hàng cho bưu tá GHN',
      time: fmtTime(order.shippedAt) || (isShipped ? 'Đang vận chuyển' : 'Chờ bàn giao'),
      icon: Truck,
      tone: isShipped ? 'done' : 'pending',
    },
  ];

  if (isReturned) {
    steps.push({
      title: 'Khách Bom Hàng / Hoàn Về Kho (RETURNED)',
      desc: 'Đơn hàng giao không thành công, hệ thống đã tự động cộng trả tồn kho & ghi StockAuditLog',
      time: fmtTime(order.returnedAt) || fmtTime(order.updatedAt) || 'Đã hoàn kho',
      icon: RotateCcw,
      tone: 'warning',
    });
  } else if (isCancelled) {
    steps.push({
      title: 'Đơn Hàng Đã Hủy (CANCELLED)',
      desc: 'Đơn hàng đã hủy và hoàn trả toàn bộ số lượng tồn kho đã khóa',
      time: fmtTime(order.updatedAt) || 'Đã hủy',
      icon: Ban,
      tone: 'danger',
    });
  } else {
    steps.push({
      title: 'Giao Hàng Thành Công (COMPLETED)',
      desc: isCompleted
        ? 'Khách đã nhận hàng thành công, sẵn sàng đối soát quyết toán dòng tiền'
        : 'Đang chờ bưu tá giao hàng tới tay người nhận',
      time: fmtTime(order.completedAt) || (isCompleted ? 'Hoàn tất' : 'Đang chờ'),
      icon: CheckCircle2,
      tone: isCompleted ? 'done' : 'pending',
    });
  }

  return (
    <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-4 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
          Tiến trình vòng đời đơn hàng
        </h4>
        <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded font-bold">
          Khép kín đa kênh
        </span>
      </div>

      <div className="relative pl-4 space-y-3.5 before:absolute before:left-6 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const badgeStyle =
            step.tone === 'done'
              ? 'bg-blue-600 text-white shadow-xs'
              : step.tone === 'warning'
              ? 'bg-amber-500 text-white shadow-xs'
              : step.tone === 'danger'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-slate-100 text-slate-400 border border-slate-300';

          return (
            <div key={idx} className="relative flex items-start gap-3 text-xs">
              <div
                className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 z-10 text-[10px] ${badgeStyle}`}
              >
                <Icon className="h-3 w-3" />
              </div>
              <div className="flex-1 bg-white border border-slate-200 rounded-lg p-2.5 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-bold ${
                      step.tone === 'pending' ? 'text-slate-500' : 'text-slate-900'
                    }`}
                  >
                    {step.title}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">{step.time}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
