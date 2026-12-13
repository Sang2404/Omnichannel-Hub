import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  productApi,
  type Product,
  type StockAuditLogItem,
} from '../services/productApi';
import {
  X,
  History,
  Plus,
  Minus,
  ArrowUpRight,
  ArrowDownRight,
  Package,
  RefreshCw,
} from 'lucide-react';

interface StockHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onStockUpdated: () => void;
}

const LOG_TYPE_LABELS: Record<string, { label: string; className: string }> = {
  AUTO_ORDER_HOLD: {
    label: 'Xuất/Giữ đơn hàng',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  ORDER_CANCEL_RESTORE: {
    label: 'Hoàn kho do hủy đơn',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  ORDER_RETURN_RESTORE: {
    label: 'Hoàn kho đơn bom/trả',
    className: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  MANUAL_IMPORT: {
    label: 'Nhập hàng vào kho',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  STOCK_ADJUST: {
    label: 'Kiểm kê điều chỉnh',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export const StockHistoryDrawer: React.FC<StockHistoryDrawerProps> = ({
  isOpen,
  onClose,
  product,
  onStockUpdated,
}) => {
  const [logs, setLogs] = useState<StockAuditLogItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Quick Stock Adjustment state
  const [mode, setMode] = useState<'IMPORT' | 'DEDUCT'>('IMPORT');
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState<number>(10);
  const [note, setNote] = useState<string>('');

  const loadLogs = async () => {
    if (!product) return;
    setLoading(true);
    try {
      const res = await productApi.getStockLogs(product.id);
      if (res.success && Array.isArray(res.data)) {
        setLogs(res.data);
      } else {
        setLogs([]);
      }
    } catch (err) {
      console.error('Failed to load stock logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && product) {
      setSelectedVariantId(product.variants && product.variants.length > 0 ? product.variants[0].id || '' : '');
      setMode('IMPORT');
      setQty(10);
      setNote('');
      loadLogs();
    }
  }, [isOpen, product?.id]);

  if (!isOpen || !product) return null;

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qty || qty <= 0) return;

    setSubmitting(true);
    try {
      const changeQty = mode === 'IMPORT' ? Math.abs(qty) : -Math.abs(qty);
      await productApi.adjustStock(product.id, {
        variantId: selectedVariantId || undefined,
        changeQty,
        type: mode === 'IMPORT' ? 'MANUAL_IMPORT' : 'STOCK_ADJUST',
        note:
          note.trim() ||
          (mode === 'IMPORT'
            ? `Nhập thêm +${qty} sản phẩm vào kho`
            : `Kiểm kê xuất/giảm -${qty} sản phẩm`),
      });
      setNote('');
      await loadLogs();
      onStockUpdated();
    } catch (err: any) {
      alert(err?.message || 'Không thể cập nhật tồn kho.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Thẻ Kho & Lịch Sử Xuất Nhập</h3>
              <p className="text-xs text-slate-500 font-mono">
                {product.sku} · {product.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Import / Stocktaking Form */}
          <form
            onSubmit={handleAdjustSubmit}
            className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Nhập Hàng / Kiểm Kê Nhanh
              </span>
              <span className="text-slate-500">
                Tổng tồn hiện tại:{' '}
                <strong className="text-slate-900 font-mono text-sm">{product.stock}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('IMPORT')}
                className={`py-2 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  mode === 'IMPORT'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Nhập thêm hàng (+)</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('DEDUCT')}
                className={`py-2 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  mode === 'DEDUCT'
                    ? 'bg-amber-50 border-amber-500 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Minus className="h-3.5 w-3.5" />
                <span>Kiểm kê hao hụt (-)</span>
              </button>
            </div>

            {product.variants && product.variants.length > 0 && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Chọn phân loại (Size / Màu)
                </label>
                <select
                  value={selectedVariantId}
                  onChange={(e) => setSelectedVariantId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {product.variants.map((v) => (
                    <option key={v.id || v.sku} value={v.id || ''}>
                      {[v.size && `Size ${v.size}`, v.color].filter(Boolean).join(' - ') || v.sku} (Tồn: {v.stock})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Số lượng</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Ghi chú phiếu kho</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Nhập lô hàng xưởng đợt 2..."
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-bold text-xs transition-colors shadow-xs"
            >
              {submitting ? 'Đang ghi thẻ kho...' : 'Ghi nhận biến động tồn kho'}
            </button>
          </form>

          {/* Audit Logs Timeline */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-xs">
                Nhật ký biến động ({logs.length})
              </h4>
              <button
                type="button"
                onClick={loadLogs}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold inline-flex items-center gap-1"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
                <span>Làm mới</span>
              </button>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-400">Đang tải nhật ký kho...</div>
            ) : logs.length === 0 ? (
              <div className="p-8 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400 space-y-1.5">
                <Package className="h-7 w-7 mx-auto text-slate-300" />
                <p>Chưa có biến động tồn kho nào được ghi nhận cho sản phẩm này.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {logs.map((log) => {
                  const isPositive = log.changeQty > 0;
                  const meta = LOG_TYPE_LABELS[log.type] || {
                    label: log.type,
                    className: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                  return (
                    <div
                      key={log.id}
                      className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1.5 text-xs shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(log.createdAt).toLocaleString('vi-VN')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-0.5">
                        <div className="flex items-center gap-1.5 font-mono">
                          {isPositive ? (
                            <span className="text-emerald-600 font-bold inline-flex items-center">
                              <ArrowUpRight className="h-3.5 w-3.5" />+{log.changeQty}
                            </span>
                          ) : (
                            <span className="text-rose-600 font-bold inline-flex items-center">
                              <ArrowDownRight className="h-3.5 w-3.5" />
                              {log.changeQty}
                            </span>
                          )}
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-600">
                            Tồn: {log.previousStock} ➔{' '}
                            <strong className="text-slate-900">{log.newStock}</strong>
                          </span>
                        </div>

                        {log.order && (
                          <span className="font-mono font-bold text-blue-600">
                            Đơn #{log.order.orderCode}
                          </span>
                        )}
                      </div>

                      {log.variant && (
                        <div className="text-[11px] text-indigo-700 font-medium">
                          Phân loại:{' '}
                          {[log.variant.size && `Size ${log.variant.size}`, log.variant.color]
                            .filter(Boolean)
                            .join(' - ') || log.variant.sku}
                        </div>
                      )}

                      {log.note && <p className="text-slate-600 leading-snug">{log.note}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-200/80 hover:bg-slate-300/70 text-slate-800 rounded-lg text-xs font-bold transition-colors"
          >
            Đóng thẻ kho
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
