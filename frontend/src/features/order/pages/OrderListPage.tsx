import React, { useState, useEffect } from 'react';
import { orderApi, type Order, type OrderStatus } from '../services/orderApi';
import { ActivityTimeline } from '../components/ActivityTimeline';
import { PayOSQRModal } from '../components/PayOSQRModal';
import { GHNLabelModal } from '../components/GHNLabelModal';
import { PackingSlipModal } from '../components/PackingSlipModal';
import { CreateManualOrderModal } from '../components/CreateManualOrderModal';
import {
  ShoppingBag,
  Search,
  QrCode,
  Truck,
  RefreshCw,
  Eye,
  X,
  Download,
  Ban,
  CheckCircle2,
  PackageCheck,
  FileText,
  RotateCcw,
  Plus,
  BellRing,
  Send,
} from 'lucide-react';
import { getSocketClient } from '../../../core/socket/socketClient';
import { exportToCSV } from '../../../shared/utils/csvExport';

export const OrderListPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected Order Drawer
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Modals state
  const [qrModalOrder, setQrModalOrder] = useState<Order | null>(null);
  const [ghnModalOrder, setGhnModalOrder] = useState<Order | null>(null);
  const [packingSlipOrder, setPackingSlipOrder] = useState<Order | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await orderApi.getOrders(selectedStatus);
      if (res.success && res.data) {
        const list: Order[] = Array.isArray(res.data)
          ? res.data
          : (res.data as any).orders || [];
        setOrders(list);
        if (selectedOrder) {
          const updated = list.find((item) => item.id === selectedOrder.id);
          if (updated) setSelectedOrder(updated);
        }
      }
    } catch (err) {
      console.error('Failed to load orders', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [selectedStatus]);

  useEffect(() => {
    const socket = getSocketClient();
    const handleSync = () => {
      fetchOrders();
    };

    socket.on('order:created', handleSync);
    socket.on('order:status-changed', handleSync);

    return () => {
      socket.off('order:created', handleSync);
      socket.off('order:status-changed', handleSync);
    };
  }, [selectedStatus]);

  const handlePackOrder = async (order: Order) => {
    setActionLoading(true);
    try {
      const res = await orderApi.packOrder(order.id);
      await fetchOrders();
      if (res.data && selectedOrder?.id === order.id) {
        setSelectedOrder(res.data);
      }
      showToast(`Đã xác nhận đóng gói đơn #${order.orderCode} & cấp mã vận đơn GHN.`);
    } catch (err: any) {
      alert(err?.message || 'Không thể xác nhận soạn đơn.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleHandoverOrder = async (order: Order) => {
    setActionLoading(true);
    try {
      const res = await orderApi.handoverOrder(order.id);
      await fetchOrders();
      if (res.data && selectedOrder?.id === order.id) {
        setSelectedOrder(res.data);
      }
      showToast(`Đã bàn giao đơn #${order.orderCode} cho đơn vị vận chuyển GHN.`);
    } catch (err: any) {
      alert(err?.message || 'Không thể bàn giao vận chuyển.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemindPayment = async (order: Order) => {
    setActionLoading(true);
    try {
      await orderApi.remindPayment(order.id);
      showToast(`Đã gửi tin nhắn nhắc thanh toán kèm mã VietQR cho khách ${order.customer.name}!`);
    } catch (err: any) {
      alert(err?.message || 'Không thể gửi nhắc thanh toán.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
    if (
      newStatus === 'CANCELLED' &&
      !window.confirm(
        'Bạn có chắc chắn muốn hủy đơn hàng này? Hệ thống sẽ tự động hoàn trả lại tồn kho đã khóa.'
      )
    ) {
      return;
    }
    if (
      newStatus === 'RETURNED' &&
      !window.confirm(
        'Xác nhận giả lập: Khách bom hàng / Hoàn hàng về kho? Hệ thống sẽ tự động cộng trả tồn kho và ghi nhận vào Thẻ kho (StockAuditLog).'
      )
    ) {
      return;
    }

    setActionLoading(true);
    try {
      await orderApi.updateStatus(orderId, newStatus);
      await fetchOrders();
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      if (newStatus === 'COMPLETED') {
        showToast('Đã giả lập giao hàng thành công! Đơn sẵn sàng đối soát dòng tiền.');
      } else if (newStatus === 'RETURNED') {
        showToast('Đã xử lý hoàn hàng về kho & cộng trả tồn kho tự động!');
      } else if (newStatus === 'CANCELLED') {
        showToast('Đã hủy đơn hàng & hoàn trả tồn kho.');
      }
    } catch (err) {
      console.error('Failed to update status', err);
      alert('Không thể cập nhật trạng thái đơn hàng. Vui lòng thử lại.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredOrders = orders.filter(
    (o) =>
      o.customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(o.orderCode).includes(searchQuery) ||
      (o.ghnOrderCode || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const statusBadges: Record<OrderStatus, { label: string; class: string }> = {
    PENDING_PAYMENT: { label: 'Chờ Quét QR', class: 'bg-amber-50 text-amber-700 border-amber-200' },
    PAID: { label: 'Đã Thanh Toán', class: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    PROCESSING: { label: 'Đang Chuẩn Bị', class: 'bg-blue-50 text-blue-700 border-blue-200' },
    PACKED: { label: 'Đã Soạn Đơn', class: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    SHIPPED: { label: 'Đang Giao GHN', class: 'bg-purple-50 text-purple-700 border-purple-200' },
    COMPLETED: { label: 'Giao Thành Công', class: 'bg-green-50 text-green-700 border-green-200' },
    RETURNED: { label: 'Hoàn Hàng / Bom', class: 'bg-orange-50 text-orange-700 border-orange-200' },
    CANCELLED: { label: 'Đã Hủy', class: 'bg-red-50 text-red-700 border-red-200' },
  };

  const handleExportOrdersCSV = () => {
    if (filteredOrders.length === 0) {
      alert('Không có dữ liệu đơn hàng để xuất.');
      return;
    }

    const headers = [
      'STT',
      'Mã Đơn Hàng',
      'Kênh Bán',
      'Tên Khách Hàng',
      'Số Điện Thoại',
      'Địa Chỉ Nhận Hàng',
      'Chi Tiết Sản Phẩm & SL',
      'Tiền Hàng (VNĐ)',
      'Phí Vận Chuyển (VNĐ)',
      'Tổng Thanh Toán (VNĐ)',
      'Phương Thức Thanh Toán',
      'Trạng Thái Thanh Toán',
      'Trạng Thái Xử Lý',
      'Mã Vận Đơn / Mã Sàn',
      'Thời Gian Tạo Đơn',
    ];

    const rows = filteredOrders.map((o, idx) => {
      const itemsDetail =
        o.items && o.items.length > 0
          ? o.items
              .map((it) => {
                const varTxt = it.variant
                  ? ` [${[it.variant.size, it.variant.color].filter(Boolean).join('/')}]`
                  : '';
                return `${it.product?.name || 'Sản phẩm'}${varTxt} (SL: ${it.quantity})`;
              })
              .join('; ')
          : '1x Sản phẩm';
      const merchandiseTotal = Math.max(0, o.totalAmount - (o.shippingFee || 0));
      const channelLabel = o.channel === 'SHOPEE' ? 'Shopee Sàn' : 'Facebook';
      const payMethodLabel =
        o.paymentMethod === 'VIETQR' ? 'Chuyển khoản QR PayOS' : 'Ship COD (Thu hộ)';
      const payStatusLabel = o.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chờ thu tiền';
      const statusLabel = statusBadges[o.status]?.label || o.status;
      const trackingCode = o.ghnOrderCode || o.shopeeOrderId || 'Chưa bàn giao';
      const dateStr = new Date(o.createdAt).toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });

      return [
        idx + 1,
        `ORD-${o.orderCode || o.id.slice(0, 8)}`,
        channelLabel,
        o.customer?.name || 'Khách hàng',
        o.customer?.phone || '',
        o.customer?.address || '',
        itemsDetail,
        merchandiseTotal,
        o.shippingFee || 0,
        o.totalAmount,
        payMethodLabel,
        payStatusLabel,
        statusLabel,
        trackingCode,
        dateStr,
      ];
    });

    exportToCSV({
      filename: `Bao_Cao_Don_Hang_${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-[9990] bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Quản Lý & Vận Hành Đơn Hàng Khép Kín
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Lên đơn, soạn hàng, in phiếu kho/nhãn GHN, bàn giao bưu tá và xử lý giao/hoàn hàng trên một màn hình.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleExportOrdersCSV}
            className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors shadow-xs"
            title="Xuất danh sách đơn hàng ra file CSV (Excel)"
          >
            <Download className="h-4 w-4" />
            <span>Tải báo cáo (CSV)</span>
          </button>
          <button
            onClick={fetchOrders}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-slate-700 text-sm font-semibold flex items-center gap-2 transition-colors shadow-xs"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Làm mới</span>
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold flex items-center gap-1.5 transition-colors shadow-md shadow-blue-600/20"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo đơn mới</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs space-y-3.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs sm:text-sm">
          {[
            { id: '', label: 'Tất cả đơn' },
            { id: 'PENDING_PAYMENT', label: 'Chờ Quét QR' },
            { id: 'PROCESSING', label: 'Đang chuẩn bị' },
            { id: 'PAID', label: 'Đã thanh toán' },
            { id: 'PACKED', label: 'Đã soạn đơn' },
            { id: 'SHIPPED', label: 'Đang giao' },
            { id: 'COMPLETED', label: 'Hoàn tất' },
            { id: 'RETURNED', label: 'Hoàn hàng' },
            { id: 'CANCELLED', label: 'Đã hủy' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedStatus(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors shrink-0 ${
                selectedStatus === tab.id
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'text-slate-600 hover:bg-slate-100 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-80 max-w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo mã đơn (#1), tên khách hoặc mã GHN..."
            className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
            <span className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent" />
            <span>Đang tải danh sách đơn hàng...</span>
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                  <th className="py-3.5 px-4">Mã đơn</th>
                  <th className="py-3.5 px-4">Kênh / TT</th>
                  <th className="py-3.5 px-4">Khách hàng</th>
                  <th className="py-3.5 px-4">Tổng tiền</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4">Vận đơn GHN</th>
                  <th className="py-3.5 px-4 text-right">Thao tác vận hành</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredOrders.map((o) => {
                  const badge = statusBadges[o.status] || {
                    label: o.status,
                    class: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        #{o.orderCode}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 text-[11px] font-bold rounded border ${
                              o.channel === 'FACEBOOK'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-orange-50 text-orange-700 border-orange-200'
                            }`}
                          >
                            {o.channel}
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">
                            {o.paymentMethod === 'VIETQR' ? 'VietQR' : 'COD'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{o.customer.name}</div>
                        {o.customer.phone && (
                          <div className="text-xs text-slate-500 font-mono">{o.customer.phone}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {o.totalAmount.toLocaleString('vi-VN')}đ
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-bold border rounded ${badge.class}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {o.ghnOrderCode ? (
                          <span className="text-emerald-700 font-bold">{o.ghnOrderCode}</span>
                        ) : o.shopeeOrderId ? (
                          <span className="text-orange-700 font-bold">{o.shopeeOrderId}</span>
                        ) : (
                          <span className="text-slate-400 font-normal">Chờ soạn đơn</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {/* Lifecycle Quick Actions */}
                          {o.status === 'PENDING_PAYMENT' && (
                            <button
                              disabled={actionLoading}
                              onClick={() => handleRemindPayment(o)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg inline-flex items-center gap-1"
                              title="Gửi tin nhắn nhắc thanh toán VietQR vào hộp thư khách"
                            >
                              <BellRing className="h-3.5 w-3.5" />
                              <span>Nhắc QR</span>
                            </button>
                          )}

                          {(o.status === 'PROCESSING' || o.status === 'PAID') && (
                            <button
                              disabled={actionLoading}
                              onClick={() => handlePackOrder(o)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg inline-flex items-center gap-1"
                              title="Xác nhận đã đóng gói xong tại kho & tạo mã vận đơn GHN"
                            >
                              <PackageCheck className="h-3.5 w-3.5" />
                              <span>Soạn đơn</span>
                            </button>
                          )}

                          {o.status === 'PACKED' && (
                            <button
                              disabled={actionLoading}
                              onClick={() => handleHandoverOrder(o)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg inline-flex items-center gap-1"
                              title="Bàn giao kiện hàng cho bưu tá GHN"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span>Giao GHN</span>
                            </button>
                          )}

                          {o.status === 'SHIPPED' && (
                            <>
                              <button
                                disabled={actionLoading}
                                onClick={() => handleUpdateStatus(o.id, 'COMPLETED')}
                                className="px-2 py-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg inline-flex items-center gap-1"
                                title="Giả lập bưu tá giao thành công tới người nhận"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Đã giao</span>
                              </button>
                              <button
                                disabled={actionLoading}
                                onClick={() => handleUpdateStatus(o.id, 'RETURNED')}
                                className="px-2 py-1.5 text-[11px] font-bold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg inline-flex items-center gap-1"
                                title="Giả lập khách bom hàng / Hoàn hàng tự động cộng lại kho"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Hoàn kho</span>
                              </button>
                            </>
                          )}

                          {/* Print & View Icons */}
                          <button
                            onClick={() => setPackingSlipOrder(o)}
                            className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-indigo-100"
                            title="In Phiếu Soạn Hàng (Packing Slip)"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          {o.paymentMethod === 'VIETQR' && (
                            <button
                              onClick={() => setQrModalOrder(o)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-blue-100"
                              title="Mã thanh toán VietQR"
                            >
                              <QrCode className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => setGhnModalOrder(o)}
                            className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors border border-emerald-100"
                            title="In Nhãn Vận Đơn GHN"
                          >
                            <Truck className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setSelectedOrder(o)}
                            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200"
                            title="Chi tiết & Vận hành đơn hàng"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-sm text-slate-500">
            <ShoppingBag className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <span>Chưa có đơn hàng nào trong trạng thái này.</span>
          </div>
        )}
      </div>

      {/* Selected Order Detail & Lifecycle Control Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white h-full shadow-2xl p-6 overflow-y-auto space-y-6 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">
                    Chi Tiết Đơn Hàng #{selectedOrder.orderCode}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ngày tạo: {new Date(selectedOrder.createdAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Customer and Delivery Details */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                  Thông tin nhận hàng
                </h4>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <p>
                    Khách hàng:{' '}
                    <strong className="text-slate-900">{selectedOrder.customer.name}</strong>
                  </p>
                  <p>
                    Số điện thoại:{' '}
                    <strong className="text-slate-900">
                      {selectedOrder.customer.phone || 'Chưa cập nhật'}
                    </strong>
                  </p>
                  <p className="col-span-2">
                    Địa chỉ giao:{' '}
                    <strong className="text-slate-900">
                      {selectedOrder.customer.address || 'Chưa cập nhật'}
                    </strong>
                  </p>
                  <p>
                    Kênh bán: <strong className="text-slate-900">{selectedOrder.channel}</strong>
                  </p>
                  <p>
                    Mã vận đơn:{' '}
                    <strong className="text-slate-900">
                      {selectedOrder.ghnOrderCode || selectedOrder.shopeeOrderId || 'Chưa cấp'}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Sản phẩm ({selectedOrder.items.length})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{item.product.name}</p>
                        <p className="text-slate-500 font-mono mt-0.5">
                          SKU: {item.variant?.sku || item.product.sku}
                          {item.variant &&
                            ` · ${[
                              item.variant.size && `Size ${item.variant.size}`,
                              item.variant.color,
                            ]
                              .filter(Boolean)
                              .join(' - ')}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-900">
                          {item.price.toLocaleString('vi-VN')}đ
                        </span>
                        <p className="text-slate-500 mt-0.5">x{item.quantity}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Financial Summary */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>Tiền hàng:</span>
                    <span>
                      {(
                        selectedOrder.totalAmount - (selectedOrder.shippingFee || 0)
                      ).toLocaleString('vi-VN')}
                      đ
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Phí vận chuyển:</span>
                    <span>{(selectedOrder.shippingFee || 0).toLocaleString('vi-VN')}đ</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-1.5 border-t border-slate-200">
                    <span>Tổng thanh toán:</span>
                    <span className="text-blue-600">
                      {selectedOrder.totalAmount.toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                </div>
              </div>

              {/* Warehouse & Logistics Lifecycle Controls */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Trạng thái:{' '}
                    <span className="text-blue-700">
                      {statusBadges[selectedOrder.status]?.label || selectedOrder.status}
                    </span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPackingSlipOrder(selectedOrder)}
                      className="px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-md inline-flex items-center gap-1"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Phiếu soạn</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGhnModalOrder(selectedOrder)}
                      className="px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-md inline-flex items-center gap-1"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      <span>Nhãn GHN</span>
                    </button>
                  </div>
                </div>

                {/* Contextual Step Buttons */}
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.status === 'PENDING_PAYMENT' && (
                    <button
                      onClick={() => handleRemindPayment(selectedOrder)}
                      disabled={actionLoading}
                      className="flex-1 py-2 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      <span>Gửi nhắc thanh toán VietQR</span>
                    </button>
                  )}

                  {(selectedOrder.status === 'PROCESSING' || selectedOrder.status === 'PAID') && (
                    <button
                      onClick={() => handlePackOrder(selectedOrder)}
                      disabled={actionLoading}
                      className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <PackageCheck className="h-4 w-4" />
                      <span>Xác nhận đã đóng gói (PACKED)</span>
                    </button>
                  )}

                  {selectedOrder.status === 'PACKED' && (
                    <button
                      onClick={() => handleHandoverOrder(selectedOrder)}
                      disabled={actionLoading}
                      className="flex-1 py-2 px-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Send className="h-4 w-4" />
                      <span>Bàn giao bưu tá GHN (SHIPPED)</span>
                    </button>
                  )}

                  {selectedOrder.status === 'SHIPPED' && (
                    <>
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, 'COMPLETED')}
                        disabled={actionLoading}
                        className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Giả lập: Giao thành công</span>
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, 'RETURNED')}
                        disabled={actionLoading}
                        className="flex-1 py-2 px-3 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>Giả lập: Bom / Hoàn kho</span>
                      </button>
                    </>
                  )}

                  {!['CANCELLED', 'COMPLETED', 'RETURNED'].includes(selectedOrder.status) && (
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, 'CANCELLED')}
                      disabled={actionLoading}
                      className="py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Hủy đơn</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Activity Timeline */}
              <ActivityTimeline order={selectedOrder} />
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-2">
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-lg transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PayOS VietQR Modal */}
      {qrModalOrder && (
        <PayOSQRModal
          isOpen={!!qrModalOrder}
          onClose={() => setQrModalOrder(null)}
          orderCode={qrModalOrder.orderCode}
          amount={qrModalOrder.totalAmount}
          customerName={qrModalOrder.customer.name}
          onSuccess={fetchOrders}
        />
      )}

      {/* GHN Label Print Modal */}
      {ghnModalOrder && (
        <GHNLabelModal
          isOpen={!!ghnModalOrder}
          onClose={() => setGhnModalOrder(null)}
          orderCode={ghnModalOrder.orderCode}
          ghnOrderCode={ghnModalOrder.ghnOrderCode}
          customerName={ghnModalOrder.customer.name}
          phone={ghnModalOrder.customer.phone}
          address={ghnModalOrder.customer.address}
        />
      )}

      {/* Packing Slip Print Modal */}
      <PackingSlipModal
        isOpen={!!packingSlipOrder}
        onClose={() => setPackingSlipOrder(null)}
        order={packingSlipOrder}
      />

      {/* Manual Order Creation Modal */}
      <CreateManualOrderModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onOrderCreated={() => {
          fetchOrders();
          showToast('Đã tạo đơn hàng mới thành công!');
        }}
      />
    </div>
  );
};
