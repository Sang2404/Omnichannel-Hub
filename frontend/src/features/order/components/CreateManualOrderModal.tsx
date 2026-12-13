import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { axiosClient } from '../../../core/api/axiosClient';
import { productApi, type Product } from '../../product/services/productApi';
import {
  orderApi,
  type OrderChannel,
  type PaymentMethod,
} from '../services/orderApi';
import { X, ShoppingBag, Plus, Trash2, Check, UserPlus, Users } from 'lucide-react';

interface CreateManualOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderCreated: () => void;
}

interface CustomerOption {
  id: string;
  name: string;
  phone?: string;
  address?: string;
}

interface DraftOrderLine {
  productId: string;
  variantId?: string;
  quantity: number;
}

export const CreateManualOrderModal: React.FC<CreateManualOrderModalProps> = ({
  isOpen,
  onClose,
  onOrderCreated,
}) => {
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerMode, setCustomerMode] = useState<'EXISTING' | 'NEW'>('EXISTING');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerAddress, setNewCustomerAddress] = useState('');

  const [channel, setChannel] = useState<OrderChannel>('FACEBOOK');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [shippingFee, setShippingFee] = useState<number>(30000);
  const [lines, setLines] = useState<DraftOrderLine[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    Promise.all([
      axiosClient.get('/customers?limit=100').catch(() => null),
      productApi.getProducts().catch(() => null),
    ]).then(([custRes, prodRes]: any[]) => {
      const custList: CustomerOption[] =
        custRes?.data?.customers || (Array.isArray(custRes?.data) ? custRes.data : []);
      setCustomers(custList);
      if (custList.length > 0) {
        setSelectedCustomerId(custList[0].id);
        setCustomerMode('EXISTING');
      } else {
        setCustomerMode('NEW');
      }

      const prodList: Product[] =
        prodRes?.data?.products || (Array.isArray(prodRes?.data) ? prodRes.data : []);
      setProducts(prodList);
      if (prodList.length > 0) {
        const first = prodList[0];
        setLines([
          {
            productId: first.id,
            variantId: first.variants && first.variants.length > 0 ? first.variants[0].id : undefined,
            quantity: 1,
          },
        ]);
      }
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddLine = () => {
    if (products.length === 0) return;
    const first = products[0];
    setLines((prev) => [
      ...prev,
      {
        productId: first.id,
        variantId: first.variants && first.variants.length > 0 ? first.variants[0].id : undefined,
        quantity: 1,
      },
    ]);
  };

  const handleUpdateLine = (index: number, patch: Partial<DraftOrderLine>) => {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== index) return line;
        const updated = { ...line, ...patch };
        if (patch.productId) {
          const prod = products.find((p) => p.id === patch.productId);
          updated.variantId =
            prod?.variants && prod.variants.length > 0 ? prod.variants[0].id : undefined;
        }
        return updated;
      })
    );
  };

  const handleRemoveLine = (index: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const itemsTotal = lines.reduce((sum, line) => {
    const prod = products.find((p) => p.id === line.productId);
    const variant = prod?.variants?.find((v) => v.id === line.variantId);
    const price = variant?.price ?? prod?.price ?? 0;
    return sum + price * line.quantity;
  }, 0);

  const grandTotal = itemsTotal + (Number(shippingFee) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) return;

    setSubmitting(true);
    try {
      let targetCustomerId = selectedCustomerId;

      if (customerMode === 'NEW') {
        if (!newCustomerName.trim()) {
          alert('Vui lòng nhập tên khách hàng.');
          setSubmitting(false);
          return;
        }
        const createdCust: any = await axiosClient.post('/customers', {
          name: newCustomerName.trim(),
          phone: newCustomerPhone.trim() || undefined,
          address: newCustomerAddress.trim() || undefined,
          districtId: 1544,
          wardCode: '290913',
        });
        targetCustomerId = createdCust?.data?.id;
      }

      if (!targetCustomerId) {
        alert('Không xác định được khách hàng.');
        setSubmitting(false);
        return;
      }

      await orderApi.createOrder({
        customerId: targetCustomerId,
        channel,
        paymentMethod,
        shippingFee: Number(shippingFee) || 0,
        items: lines.map((l) => ({
          productId: l.productId,
          variantId: l.variantId || undefined,
          quantity: l.quantity,
        })),
      });

      onOrderCreated();
      onClose();
    } catch (err: any) {
      alert(err?.message || 'Không thể tạo đơn hàng mới.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Tạo Đơn Hàng Đa Kênh Mới</h3>
              <p className="text-xs text-slate-500">
                Lên đơn trực tiếp tại quầy / hotline / Facebook / Shopee và khóa kho tức thì
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1 text-sm">
          {/* Channel & Payment Method */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                Kênh bán hàng
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as OrderChannel)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900"
              >
                <option value="FACEBOOK">Facebook / Fanpage / Livestream</option>
                <option value="SHOPEE">Shopee Official Store</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                Phương thức thanh toán
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900"
              >
                <option value="COD">Ship COD (Thu hộ khi giao hàng)</option>
                <option value="VIETQR">Chuyển khoản VietQR (PayOS)</option>
              </select>
            </div>
          </div>

          {/* Customer Selection */}
          <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase">Thông tin khách hàng</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setCustomerMode('EXISTING')}
                  className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 ${
                    customerMode === 'EXISTING'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Khách có sẵn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode('NEW')}
                  className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 ${
                    customerMode === 'NEW'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Khách mới</span>
                </button>
              </div>
            </div>

            {customerMode === 'EXISTING' ? (
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `- ${c.phone}` : ''} {c.address ? `(${c.address})` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="Họ tên người nhận *"
                  className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                  placeholder="Số điện thoại (VD: 0988776655)"
                  className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newCustomerAddress}
                  onChange={(e) => setNewCustomerAddress(e.target.value)}
                  placeholder="Địa chỉ nhận hàng chi tiết..."
                  className="col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>
            )}
          </div>

          {/* Order Items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase">
                Danh sách sản phẩm & Phân loại
              </label>
              <button
                type="button"
                onClick={handleAddLine}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm dòng sản phẩm</span>
              </button>
            </div>

            <div className="space-y-2">
              {lines.map((line, idx) => {
                const prod = products.find((p) => p.id === line.productId);
                const variants = prod?.variants || [];
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <select
                      value={line.productId}
                      onChange={(e) => handleUpdateLine(idx, { productId: e.target.value })}
                      className="col-span-5 bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-900"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.price.toLocaleString('vi-VN')}đ · Tồn {p.stock})
                        </option>
                      ))}
                    </select>

                    <select
                      value={line.variantId || ''}
                      disabled={variants.length === 0}
                      onChange={(e) =>
                        handleUpdateLine(idx, { variantId: e.target.value || undefined })
                      }
                      className="col-span-4 bg-white disabled:bg-slate-100 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-800"
                    >
                      {variants.length === 0 ? (
                        <option value="">Mặc định</option>
                      ) : (
                        variants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {[v.size && `Size ${v.size}`, v.color].filter(Boolean).join(' - ') || v.sku}{' '}
                            (Còn {v.stock})
                          </option>
                        ))
                      )}
                    </select>

                    <input
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) =>
                        handleUpdateLine(idx, { quantity: Math.max(1, Number(e.target.value)) })
                      }
                      className="col-span-2 bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-bold text-center"
                    />

                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        disabled={lines.length <= 1}
                        onClick={() => handleRemoveLine(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shipping & Totals */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Tạm tính tiền hàng:</span>
              <span className="font-bold text-slate-900">{itemsTotal.toLocaleString('vi-VN')}đ</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Phí vận chuyển (GHN):</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={shippingFee}
                onChange={(e) => setShippingFee(Math.max(0, Number(e.target.value)))}
                className="w-28 bg-white border border-slate-300 rounded-md px-2 py-1 text-right font-mono font-semibold"
              />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-sm font-bold">
              <span className="text-slate-900">Tổng thanh toán:</span>
              <span className="text-blue-600">{grandTotal.toLocaleString('vi-VN')}đ</span>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-bold flex items-center gap-1.5 shadow-xs"
            >
              <Check className="h-4 w-4" />
              <span>{submitting ? 'Đang tạo đơn...' : 'Xác Nhận Tạo Đơn'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
