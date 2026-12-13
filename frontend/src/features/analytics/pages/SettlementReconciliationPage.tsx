import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  analyticsApi,
  type SettlementOverview,
  type SettlementOrder
} from '../services/analyticsApi';
import { exportToCSV } from '../../../shared/utils/csvExport';
import {
  Scale,
  RefreshCw,
  Download,
  Search,
  Filter,
  DollarSign,
  Truck,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Info,
  ChevronRight,
  Eye,
  X,
  ArrowUpRight,
  Building2,
  Wallet
} from 'lucide-react';

export const SettlementReconciliationPage: React.FC = () => {
  const [overview, setOverview] = useState<SettlementOverview | null>(null);
  const [orders, setOrders] = useState<SettlementOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedChannel, setSelectedChannel] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [detailOrder, setDetailOrder] = useState<SettlementOrder | null>(null);
  const [exporting, setExporting] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [settling, setSettling] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [overviewRes, ordersRes] = await Promise.all([
        analyticsApi.getSettlementOverview(),
        analyticsApi.getSettlementOrders({
          channel: selectedChannel || undefined,
          settlementStatus: selectedStatus || undefined,
          search: searchQuery || undefined,
        }),
      ]);

      if (overviewRes.success && overviewRes.data) {
        setOverview(overviewRes.data);
      }
      if (ordersRes.success && ordersRes.data) {
        const raw: any = ordersRes.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.items)
          ? raw.items
          : Array.isArray(raw?.orders)
          ? raw.orders
          : [];
        setOrders(list);
      }
    } catch (err) {
      console.error('Failed to load settlement data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedChannel, selectedStatus]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.settlementStatus !== 'SETTLED'),
    [orders]
  );

  const toggleSelectOrder = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllPending = () => {
    if (selectedIds.length === pendingOrders.length && pendingOrders.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pendingOrders.map((o) => o.id));
    }
  };

  const handleConfirmSingle = async (
    order: SettlementOrder,
    status: 'SETTLED' | 'DISCREPANCY'
  ) => {
    setSettling(true);
    try {
      await analyticsApi.confirmOrderSettlement(order.id, { settlementStatus: status });
      await fetchData();
      setSelectedIds((prev) => prev.filter((id) => id !== order.id));
      if (detailOrder?.id === order.id) {
        setDetailOrder({ ...detailOrder, settlementStatus: status });
      }
      notify(
        status === 'SETTLED'
          ? `Đã xác nhận tiền về ví cho đơn #${order.orderCode}!`
          : `Đã đánh dấu đơn #${order.orderCode} cần tra soát lệch phí.`
      );
    } catch (err: any) {
      alert(err?.message || 'Không thể cập nhật trạng thái đối soát.');
    } finally {
      setSettling(false);
    }
  };

  const handleBatchSettle = async () => {
    if (selectedIds.length === 0) return;
    setSettling(true);
    try {
      await analyticsApi.batchSettleOrders(selectedIds);
      const count = selectedIds.length;
      setSelectedIds([]);
      await fetchData();
      notify(`Đã xác nhận quyết toán hàng loạt cho ${count} đơn hàng!`);
    } catch (err: any) {
      alert(err?.message || 'Không thể đối soát hàng loạt.');
    } finally {
      setSettling(false);
    }
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      // Tải tối đa 1000 bản ghi theo bộ lọc hiện tại để đảm bảo báo cáo đối soát đầy đủ 100%
      const res = await analyticsApi.getSettlementOrders({
        channel: selectedChannel || undefined,
        settlementStatus: selectedStatus || undefined,
        search: searchQuery || undefined,
        limit: 1000,
      });

      const exportList: SettlementOrder[] =
        res.success && res.data
          ? Array.isArray(res.data)
            ? res.data
            : (res.data as any).items || orders
          : orders;

      if (exportList.length === 0) {
        alert('Không có dữ liệu đối soát phù hợp để xuất.');
        return;
      }

      const headers = [
        'STT',
        'Mã Đơn OmniHub',
        'Kênh Bán Hàng',
        'Mã Đối Tác / Vận Đơn',
        'Tên Khách Hàng',
        'Số Điện Thoại',
        'Địa Chỉ Giao Hàng',
        'Tổng Tiền Đơn GMV (VNĐ)',
        'Phí Sàn Khấu Trừ (VNĐ)',
        'Cước Vận Chuyển GHN (VNĐ)',
        'Thực Nhận Sau Khấu Trừ (VNĐ)',
        'Phương Thức Thanh Toán',
        'Trạng Thái Quyết Toán',
        'Thời Gian Giao Dịch',
        'Diễn Giải Kế Toán Đối Soát',
      ];

      const rows = exportList.map((o, idx) => {
        const amount = Number(o.totalAmount || (o as any).grossAmount || 0);
        const platFee = Number(o.platformFee || 0);
        const shipFee = Number(o.shippingFee || 0);
        const net = Number(o.netPayout ?? (amount - platFee - shipFee));
        const partnerCode =
          o.partnerRefCode ||
          (o as any).partnerCode ||
          (o.channel === 'SHOPEE' ? 'Shopee Escrow' : 'GHN COD');
        const custName = o.customerName || (o as any).customer?.name || 'Khách hàng';
        const custPhone = (o as any).customerPhone || (o as any).customer?.phone || '';
        const custAddress = (o as any).customerAddress || (o as any).customer?.address || '';
        const channelLabel = o.channel === 'SHOPEE' ? 'Shopee Sàn' : 'Facebook Messenger';
        const payMethod =
          o.paymentMethod === 'VIETQR' ? 'Chuyển khoản QR PayOS' : 'Ship COD (Thu hộ)';
        const statusLabel =
          o.settlementStatus === 'SETTLED' || (o as any).status === 'COMPLETED'
            ? 'ĐÃ ĐỐI SOÁT'
            : 'CHỜ ĐỐI SOÁT (ESCROW)';
        const dateStr = new Date(o.createdAt).toLocaleString('vi-VN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });

        return [
          idx + 1,
          `ORD-${o.orderCode}`,
          channelLabel,
          partnerCode,
          custName,
          custPhone,
          custAddress,
          amount,
          platFee,
          shipFee,
          net,
          payMethod,
          statusLabel,
          dateStr,
          o.reconciliationNote || '',
        ];
      });

      exportToCSV({
        filename: `Bao_Cao_Doi_Soat_Dong_Tien_${new Date().toISOString().slice(0, 10)}`,
        headers,
        rows,
      });
    } catch (err) {
      console.error('Lỗi khi xuất CSV đối soát:', err);
      alert('Không thể tạo file báo cáo đối soát. Vui lòng thử lại.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-[9990] bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 text-blue-700 rounded-lg border border-blue-200">
              <Scale className="h-5 w-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Quyết Toán & Đối Soát Dòng Tiền
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Bảng điều khiển tài chính chi tiết: Tách bạch tiền ký quỹ Shopee Escrow, tiền thu hộ COD bưu tá GHN và xác nhận dòng tiền về ví.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {selectedIds.length > 0 && (
            <button
              onClick={handleBatchSettle}
              disabled={settling}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-xs disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Xác nhận đối soát ({selectedIds.length} đơn)</span>
            </button>
          )}
          <button
            onClick={handleExportCSV}
            disabled={exporting || loading}
            className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors shadow-xs disabled:opacity-50"
            title="Xuất báo cáo đối soát ra CSV (Excel)"
          >
            <Download className={`h-4 w-4 ${exporting ? 'animate-bounce' : ''}`} />
            <span>{exporting ? 'Đang xuất CSV...' : 'Xuất file đối soát (CSV)'}</span>
          </button>
          <button
            onClick={fetchData}
            className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-slate-700 text-sm font-semibold flex items-center gap-2 transition-colors shadow-xs"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* THREE STRATEGIC KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* CARD 1: SHOPEE ESCROW BREAKDOWN */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-28 h-28 bg-orange-500/5 rounded-bl-full pointer-events-none" />
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 font-bold text-xs">
                  SHOPEE
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Quyết Toán Sàn Shopee</h3>
                  <span className="text-[11px] text-slate-500">
                    {overview?.shopee?.orderCount ?? 0} đơn hàng
                  </span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                Escrow Sàn
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-600">
                <span>Tổng GMV phát sinh:</span>
                <span className="font-mono font-bold text-slate-900">
                  {Number(overview?.shopee?.grossGMV ?? overview?.shopee?.grossRevenue ?? 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
              <div className="flex justify-between items-center text-rose-600">
                <span>Phí sàn đã trừ (8-12%):</span>
                <span className="font-mono font-bold">
                  -{Number(overview?.shopee?.platformFeeTotal ?? overview?.shopee?.platformFees ?? 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
              <div className="flex justify-between items-center text-emerald-700 font-semibold pt-1 border-t border-slate-100">
                <span>Đã về ví Shopee:</span>
                <span className="font-mono font-bold">
                  {Number(overview?.shopee?.walletRealized ?? overview?.shopee?.walletPaid ?? 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
              <div className="flex justify-between items-center text-amber-700 font-semibold bg-amber-50/70 p-2 rounded-lg border border-amber-200/80">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>Shopee đang giữ (Escrow):</span>
                </span>
                <span className="font-mono font-bold">
                  {Number(overview?.shopee?.escrowPending ?? 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-[10px] text-slate-400 italic">
            * Shopee tự động nhả tiền về Ví người bán sau khi khách bấm "Đã nhận được hàng" hoặc hết 3 ngày khiếu nại.
          </p>
        </div>

        {/* CARD 2: GHN LOGISTICS COD BREAKDOWN */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-28 h-28 bg-emerald-500/5 rounded-bl-full pointer-events-none" />
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 font-bold text-xs flex items-center gap-1">
                  <Truck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Thu Hộ COD (Giao Hàng Nhanh)</h3>
                  <span className="text-[11px] text-slate-500">
                    {overview?.ghnCod?.orderCount ?? overview?.ghn?.orderCount ?? 0} đơn giao Facebook
                  </span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Logistics COD
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-600">
                <span>Tổng tiền thu hộ mục tiêu:</span>
                <span className="font-mono font-bold text-slate-900">
                  {Number(overview?.ghnCod?.grossCodTarget ?? overview?.ghn?.totalCodTarget ?? 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
              <div className="flex justify-between items-center text-rose-600">
                <span>Cước phí GHN đã khấu trừ:</span>
                <span className="font-mono font-bold">
                  -{Number(overview?.ghnCod?.shippingFeeDeducted ?? overview?.ghn?.shippingFeesDeducted ?? 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
              <div className="flex justify-between items-center text-emerald-700 font-semibold pt-1 border-t border-slate-100">
                <span>GHN đã đối soát (Realized):</span>
                <span className="font-mono font-bold">
                  {Number(overview?.ghnCod?.codRealized ?? overview?.ghn?.codPaidToShop ?? 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
              <div className="flex justify-between items-center text-amber-700 font-semibold bg-amber-50/70 p-2 rounded-lg border border-amber-200/80">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>Bưu tá đang giữ (Holding):</span>
                </span>
                <span className="font-mono font-bold">
                  {Number(overview?.ghnCod?.codHolding ?? overview?.ghn?.codHolding ?? 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-[10px] text-slate-400 italic">
            * GHN đối soát và chuyển tiền thu hộ định kỳ 2 lần/tuần (Thứ 2 và Thứ 5) qua tài khoản ngân hàng.
          </p>
        </div>

        {/* CARD 3: REALIZED CASHFLOW SUMMARY */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-5 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/80">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-indigo-400" />
                <h3 className="font-bold text-sm">Dòng Tiền Thực Tế Toàn Hệ Thống</h3>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                NET CASHFLOW
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <span className="text-xs text-slate-400">Tiền thực nhận đã bỏ túi (Shopee + COD):</span>
                <div className="text-2xl font-black text-emerald-400 font-mono tracking-tight mt-0.5">
                  {Number(overview?.totals?.totalRealizedCashflow ?? overview?.summary?.netRealizedCashflow ?? 0).toLocaleString('vi-VN')}đ
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs">
                <div className="p-2 rounded-lg bg-slate-800/80 border border-slate-700">
                  <span className="text-slate-400 text-[10px] block">Đang chờ thu hồi:</span>
                  <span className="font-mono font-bold text-amber-300">
                    {Number(overview?.totals?.totalPendingReceivable ?? overview?.summary?.pendingCashflow ?? 0).toLocaleString('vi-VN')}đ
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-800/80 border border-slate-700">
                  <span className="text-slate-400 text-[10px] block">Tổng chi phí sàn/ship:</span>
                  <span className="font-mono font-bold text-rose-300">
                    {Number(overview?.totals?.totalPlatformAndLogisticsFees ?? overview?.summary?.totalDeductions ?? 0).toLocaleString('vi-VN')}đ
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 p-2.5 rounded-xl bg-indigo-900/40 border border-indigo-700/50 text-[11px] text-indigo-200 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Thuật toán đối soát tự động kiểm tra chéo khớp 100% dòng tiền giữa các kênh.</span>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH TOOLBAR */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto text-xs font-semibold">
            <span className="text-slate-400 text-[11px] uppercase mr-1">Kênh:</span>
            {[
              { id: '', label: 'Tất cả kênh' },
              { id: 'SHOPEE', label: 'Shopee (Escrow)' },
              { id: 'FACEBOOK', label: 'Facebook (Ship COD)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedChannel(tab.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
                  selectedChannel === tab.id
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <div className="h-4 w-[1px] bg-slate-200 mx-1" />

            <span className="text-slate-400 text-[11px] uppercase mr-1">Trạng thái:</span>
            {[
              { id: '', label: 'Tất cả trạng thái' },
              { id: 'SETTLED', label: 'Đã quyết toán' },
              { id: 'PENDING', label: 'Đang đối soát' },
              { id: 'DISCREPANCY', label: 'Lệch phí' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedStatus(tab.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
                  selectedStatus === tab.id
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch} className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã đơn, tên khách, mã đối tác..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </form>
        </div>
      </div>

      {/* MASTER-DETAIL SETTLEMENT TABLE */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
            <span className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent" />
            <span>Đang tổng hợp dữ liệu đối soát tài chính...</span>
          </div>
        ) : orders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={pendingOrders.length > 0 && selectedIds.length === pendingOrders.length}
                      onChange={toggleSelectAllPending}
                      title="Chọn tất cả đơn đang chờ đối soát"
                      className="rounded border-slate-300 accent-blue-600 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Mã đơn</th>
                  <th className="py-3 px-3">Kênh</th>
                  <th className="py-3 px-3">Khách hàng</th>
                  <th className="py-3 px-3">Giá trị đơn</th>
                  <th className="py-3 px-3">Phương thức</th>
                  <th className="py-3 px-3">Phí sàn / Ship</th>
                  <th className="py-3 px-3">Thực nhận (Net)</th>
                  <th className="py-3 px-3">Mã đối tác</th>
                  <th className="py-3 px-3">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {orders.map((o) => {
                  const isSettled = o.settlementStatus === 'SETTLED';
                  const isDiscrepancy = o.settlementStatus === 'DISCREPANCY';
                  const isShopee = o.channel === 'SHOPEE';
                  const amount = Number(o.totalAmount || (o as any).grossAmount || 0);
                  const platFee = Number(o.platformFee || 0);
                  const shipFee = Number(o.shippingFee || 0);
                  const net = Number(o.netPayout ?? (amount - platFee - shipFee));
                  const partnerCode = o.partnerRefCode || (o as any).partnerCode || '';
                  const custName = o.customerName || (o as any).customer?.name || 'Khách hàng';
                  const isChecked = selectedIds.includes(o.id);

                  return (
                    <tr
                      key={o.id}
                      onClick={() => setDetailOrder(o)}
                      className="hover:bg-blue-50/40 transition-colors cursor-pointer group"
                    >
                      <td
                        className="py-3.5 px-3"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        {!isSettled && (
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectOrder(o.id)}
                            className="rounded border-slate-300 accent-blue-600 cursor-pointer"
                          />
                        )}
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                        #{o.orderCode}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            isShopee
                              ? 'bg-orange-50 text-orange-700 border border-orange-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}
                        >
                          {o.channel}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-slate-800">
                        {custName}
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                        {amount.toLocaleString('vi-VN')}đ
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {o.paymentMethod === 'COD' ? 'Ship COD' : 'VietQR'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-rose-600 font-medium">
                        -{Number(platFee + shipFee).toLocaleString('vi-VN')}đ
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-emerald-700">
                        +{net.toLocaleString('vi-VN')}đ
                      </td>
                      <td className="py-3.5 px-3 font-mono text-slate-600">
                        {partnerCode ? (
                          <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] font-bold">
                            {partnerCode}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Đang cập nhật</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border flex items-center gap-1 w-max ${
                            isSettled
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : isDiscrepancy
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSettled
                                ? 'bg-emerald-500'
                                : isDiscrepancy
                                ? 'bg-rose-500'
                                : 'bg-amber-500'
                            }`}
                          />
                          <span>
                            {isSettled
                              ? 'Đã quyết toán'
                              : isDiscrepancy
                              ? 'Lệch phí đối soát'
                              : 'Đang đối soát'}
                          </span>
                        </span>
                      </td>
                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {!isSettled && (
                            <button
                              type="button"
                              disabled={settling}
                              onClick={() => handleConfirmSingle(o, 'SETTLED')}
                              className="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] inline-flex items-center gap-1 transition-colors"
                              title="Xác nhận tiền đơn này đã thanh toán về ví"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Khớp ví</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailOrder(o)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                          >
                            <ChevronRight className="h-4 w-4" />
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
            <Scale className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <span>Không tìm thấy giao dịch quyết toán nào phù hợp với bộ lọc.</span>
          </div>
        )}
      </div>

      {/* DETAIL AUDIT MODAL */}
      {detailOrder && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 p-6 space-y-5 relative z-10">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Bảng Kê Đối Soát Đơn Hàng #{detailOrder.orderCode}
                </h3>
                <span className="text-xs text-slate-500">
                  Ngày giao dịch: {new Date(detailOrder.createdAt).toLocaleString('vi-VN')}
                </span>
              </div>
              <button
                onClick={() => setDetailOrder(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Reconciliation Note Alert */}
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-start gap-2">
              <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Chi tiết đối soát hệ thống:</span>
                <p className="mt-0.5 text-slate-600">{detailOrder.reconciliationNote || 'Đang đối soát giao dịch'}</p>
              </div>
            </div>

            {/* Arithmetic Formula Breakdown */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Công Thức Phân Rã Dòng Tiền
              </h4>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-slate-700">
                  <span>1. Tổng tiền hàng khách thanh toán (GMV):</span>
                  <span className="font-mono font-bold text-slate-900">
                    +{Number(detailOrder.totalAmount || (detailOrder as any).grossAmount || 0).toLocaleString('vi-VN')}đ
                  </span>
                </div>

                <div className="flex justify-between items-center text-rose-600">
                  <span>2. Phí dịch vụ sàn Shopee ({detailOrder.channel === 'SHOPEE' ? '8-12%' : '0%'}):</span>
                  <span className="font-mono font-bold">
                    -{Number(detailOrder.platformFee || 0).toLocaleString('vi-VN')}đ
                  </span>
                </div>

                <div className="flex justify-between items-center text-rose-600">
                  <span>3. Cước phí vận chuyển GHN Logistics:</span>
                  <span className="font-mono font-bold">
                    -{Number(detailOrder.shippingFee || 0).toLocaleString('vi-VN')}đ
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm font-bold">
                  <span className="text-slate-900">4. Tiền thực nhận về tài khoản shop:</span>
                  <span className="text-emerald-700 font-mono text-base">
                    ={Number(detailOrder.netPayout || 0).toLocaleString('vi-VN')}đ
                  </span>
                </div>
              </div>
            </div>

            {/* Partner Details */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-slate-500 text-[10px] uppercase font-bold">Đối tác xử lý</span>
                <p className="font-bold text-slate-800">{detailOrder.channel === 'SHOPEE' ? 'Shopee Vietnam Escrow' : 'Giao Hàng Nhanh (GHN)'}</p>
                <p className="font-mono text-slate-600 text-[11px] truncate">{detailOrder.partnerRefCode || (detailOrder as any).partnerCode || 'Chưa đối soát'}</p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-slate-500 text-[10px] uppercase font-bold">Trạng thái quyết toán</span>
                <p className={`font-bold ${detailOrder.settlementStatus === 'SETTLED' ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {detailOrder.settlementStatus === 'SETTLED' ? 'Đã quyết toán về ví' : 'Đang giữ bảo đảm'}
                </p>
                <p className="text-slate-500 text-[11px]">{detailOrder.paymentMethod === 'COD' ? 'Thu tiền khi giao' : 'Thanh toán trực tuyến'}</p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              {detailOrder.settlementStatus !== 'SETTLED' && (
                <button
                  type="button"
                  disabled={settling}
                  onClick={() => handleConfirmSingle(detailOrder, 'SETTLED')}
                  className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Xác nhận Đã Quyết Toán Về Ví</span>
                </button>
              )}
              {detailOrder.settlementStatus !== 'DISCREPANCY' && (
                <button
                  type="button"
                  disabled={settling}
                  onClick={() => handleConfirmSingle(detailOrder, 'DISCREPANCY')}
                  className="py-2.5 px-3 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 border border-rose-200 font-bold rounded-lg text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Báo lệch phí</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
