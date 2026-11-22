import React from 'react';
import { createPortal } from 'react-dom';
import { type Order } from '../services/orderApi';
import { X, Printer, CheckSquare, PackageCheck, Truck, MapPin, Phone, User } from 'lucide-react';

interface PackingSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
}

export const PackingSlipModal: React.FC<PackingSlipModalProps> = ({
  isOpen,
  onClose,
  order,
}) => {
  if (!isOpen || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const isCod = order.paymentMethod === 'COD';

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] relative z-10">
        {/* Modal Controls Header (Hidden in Print) */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-5 w-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-sm">
              Phiếu Soạn Hàng & Kiểm Đếm Kho (Packing Slip)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>In phiếu soạn</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Packing Slip Area */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-800 print:p-0">
          {/* Header */}
          <div className="border-b-2 border-slate-800 pb-3 flex justify-between items-start">
            <div>
              <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                OMNIHUB STORE
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Kho vận hành & Đóng gói: Ký túc xá ĐH Thủ Dầu Một, Bình Dương
              </p>
              <p className="text-[11px] text-slate-500">Hotline: 0912.345.678</p>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold font-mono px-2 py-1 bg-slate-100 rounded border border-slate-300">
                #{order.orderCode}
              </span>
              <p className="text-[11px] text-slate-500 mt-1">
                Ngày: {new Date(order.createdAt).toLocaleDateString('vi-VN')}
              </p>
            </div>
          </div>

          {/* Delivery & Logistics Details */}
          <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
            <div>
              <span className="font-bold text-slate-500 uppercase text-[10px] block mb-1">
                Người nhận hàng:
              </span>
              <p className="font-bold text-slate-900 text-sm">{order.customer?.name || 'Khách hàng'}</p>
              <p className="font-mono text-slate-700 mt-0.5">SĐT: {order.customer?.phone || 'Chưa có'}</p>
              <p className="text-slate-600 mt-0.5 leading-snug">
                Đ/c: {order.customer?.address || 'Chưa có'}
              </p>
            </div>

            <div className="space-y-1.5 border-l border-slate-200 pl-4">
              <span className="font-bold text-slate-500 uppercase text-[10px] block mb-1">
                Vận chuyển & Thu hộ:
              </span>
              <div className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-indigo-600" />
                <span className="font-semibold text-slate-900">
                  {order.channel === 'SHOPEE' ? 'Shopee Express' : 'Giao Hàng Nhanh (GHN)'}
                </span>
              </div>
              <p className="font-mono font-bold text-slate-800 text-[11px]">
                Mã vận đơn: {order.ghnOrderCode || 'Đang tạo mã GHN'}
              </p>
              <div className="pt-1 border-t border-slate-200">
                <span className="font-bold text-slate-700">Hình thức: </span>
                <span
                  className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                    isCod
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-emerald-100 text-emerald-900'
                  }`}
                >
                  {isCod ? 'SHIP COD - THU TIỀN KHI GIAO' : 'ĐÃ THANH TOÁN ONLINE'}
                </span>
              </div>
            </div>
          </div>

          {/* Items Checklist for Warehouse Packers */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-bold text-slate-900 uppercase text-xs tracking-wider">
                Danh sách hàng cần soạn ({(order.items || []).length} món)
              </h4>
              <span className="text-[10px] text-slate-500 italic">
                * Tích chọn khi đã nhặt hàng vào hộp
              </span>
            </div>

            <table className="w-full text-left border-collapse border border-slate-200 text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-bold text-[11px]">
                  <th className="p-2.5 w-10 text-center">Kiểm</th>
                  <th className="p-2.5">Mã SKU</th>
                  <th className="p-2.5">Tên sản phẩm</th>
                  <th className="p-2.5 text-center w-16">SL</th>
                  <th className="p-2.5 text-right w-24">Đơn giá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(order.items || []).map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-2.5 text-center">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </td>
                    <td className="p-2.5 font-mono font-semibold text-slate-700">{item.product?.sku || 'N/A'}</td>
                    <td className="p-2.5 font-bold text-slate-900">{item.product?.name || 'Sản phẩm'}</td>
                    <td className="p-2.5 font-mono font-bold text-center text-slate-900">{item.quantity}</td>
                    <td className="p-2.5 font-mono text-right text-slate-700">
                      {Number(item.price || 0).toLocaleString('vi-VN')}đ
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span>Tiền hàng:</span>
              <span className="font-mono">
                {Number(order.totalAmount - (order.shippingFee || 0)).toLocaleString('vi-VN')}đ
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Cước vận chuyển GHN:</span>
              <span className="font-mono">
                {Number(order.shippingFee || 0).toLocaleString('vi-VN')}đ
              </span>
            </div>
            <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-sm">
              <span className="text-slate-900">
                {isCod ? 'TỔNG THU HỘ BƯU TÁ (COD):' : 'TỔNG GIÁ TRỊ ĐƠN:'}
              </span>
              <span className="font-mono text-indigo-700 text-base">
                {Number(order.totalAmount).toLocaleString('vi-VN')}đ
              </span>
            </div>
          </div>

          {/* Signatures */}
          <div className="pt-4 grid grid-cols-2 text-center text-xs">
            <div className="space-y-10">
              <span className="font-bold text-slate-700 block">Nhân viên soạn hàng</span>
              <span className="text-slate-400 block text-[10px]">(Ký & ghi rõ họ tên)</span>
            </div>
            <div className="space-y-10">
              <span className="font-bold text-slate-700 block">Bưu tá GHN lấy hàng</span>
              <span className="text-slate-400 block text-[10px]">(Ký & ghi rõ họ tên)</span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
