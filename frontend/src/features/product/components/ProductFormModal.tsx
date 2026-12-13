import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Product, CreateProductInput, ProductVariant } from '../services/productApi';
import { X, Package, Store, Check, Plus, Trash2, Image as ImageIcon, Layers } from 'lucide-react';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: CreateProductInput) => Promise<void>;
  initialData?: Product | null;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [price, setPrice] = useState<number>(0);
  const [costPrice, setCostPrice] = useState<number>(0);
  const [stock, setStock] = useState<number>(0);
  const [weight, setWeight] = useState<number>(500);

  // Variants (Size / Color)
  const [variants, setVariants] = useState<ProductVariant[]>([]);

  // Shopee Mapping toggle & fields
  const [enableShopee, setEnableShopee] = useState(false);
  const [shopeeItemId, setShopeeItemId] = useState<string>('');
  const [shopeePrice, setShopeePrice] = useState<number | undefined>(undefined);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      setSku(initialData.sku);
      setName(initialData.name);
      setDescription(initialData.description || '');
      setImageUrl(initialData.imageUrl || '');
      setPrice(initialData.price);
      setCostPrice(initialData.costPrice ?? Math.round(initialData.price * 0.58));
      setStock(initialData.stock);
      setWeight(initialData.weight);
      setVariants(
        initialData.variants && initialData.variants.length > 0
          ? initialData.variants.map((v) => ({ ...v }))
          : []
      );

      if (initialData.shopeeItemMapping) {
        setEnableShopee(true);
        setShopeeItemId(String(initialData.shopeeItemMapping.shopeeItemId));
        setShopeePrice(initialData.shopeeItemMapping.shopeePrice);
      } else {
        setEnableShopee(false);
        setShopeeItemId('');
        setShopeePrice(undefined);
      }
    } else {
      setSku('');
      setName('');
      setDescription('');
      setImageUrl('');
      setPrice(250000);
      setCostPrice(140000);
      setStock(50);
      setWeight(500);
      setVariants([]);
      setEnableShopee(false);
      setShopeeItemId('');
      setShopeePrice(undefined);
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const hasVariants = variants.length > 0;
  const totalVariantStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
  const effectiveStock = hasVariants ? totalVariantStock : stock;
  const estimatedMargin =
    price > 0 ? Math.round(((price - (costPrice || 0)) / price) * 100) : 0;

  const handleAddVariant = () => {
    const idx = variants.length + 1;
    const baseSku = sku.trim() || 'PROD';
    setVariants((prev) => [
      ...prev,
      {
        sku: `${baseSku}-V${idx}`,
        size: idx === 1 ? 'M' : idx === 2 ? 'L' : 'XL',
        color: 'Đen',
        price: price || 250000,
        costPrice: costPrice || 140000,
        stock: 20,
      },
    ]);
  };

  const handleUpdateVariant = (index: number, patch: Partial<ProductVariant>) => {
    setVariants((prev) => prev.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  };

  const handleRemoveVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({
        sku,
        name,
        description,
        imageUrl: imageUrl.trim() || undefined,
        price,
        costPrice,
        stock: effectiveStock,
        weight,
        shopeeItemId: enableShopee && shopeeItemId ? shopeeItemId : undefined,
        shopeePrice: enableShopee ? shopeePrice : undefined,
        variants: hasVariants ? variants : [],
      });
      onClose();
    } catch (error: any) {
      console.error(error);
      alert(error?.message || 'Lưu sản phẩm thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] relative z-10">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                {initialData ? 'Chỉnh Sửa Sản Phẩm & Phân Loại' : 'Thêm Sản Phẩm Mới'}
              </h3>
              <p className="text-xs text-slate-500">
                Quản lý giá bán, giá vốn thực tế, biến thể Size/Màu & đồng bộ Shopee
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-sm">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Mã SKU Gốc *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="PROD-JEANS-001"
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Cân nặng (Grams) *
              </label>
              <input
                type="number"
                required
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                placeholder="500"
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Tên Sản Phẩm *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Quần Jeans Slimfit Nam..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          {/* Image URL + Preview */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Ảnh Sản Phẩm (URL)
            </label>
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                {imageUrl ? (
                  <img src={imageUrl} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="h-4 w-4 text-slate-400" />
                )}
              </div>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
          </div>

          {/* Price, Cost Price & Total Stock */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Giá Bán (VNĐ) *
              </label>
              <input
                type="number"
                required
                min={1000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Giá Vốn (VNĐ)
                </label>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                  Lãi gộp {estimatedMargin}%
                </span>
              </div>
              <input
                type="number"
                min={0}
                value={costPrice}
                onChange={(e) => setCostPrice(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tổng Tồn Kho {hasVariants && '(Tự cộng)'}
              </label>
              <input
                type="number"
                required
                disabled={hasVariants}
                value={effectiveStock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full bg-slate-50 disabled:bg-slate-100 disabled:text-slate-600 border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold text-slate-900"
              />
            </div>
          </div>

          {/* Product Variants Section (Size / Color) */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-600" />
                <span className="font-bold text-slate-800 text-sm">
                  Biến thể phân loại hàng (Size / Màu sắc)
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddVariant}
                className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm Size / Màu</span>
              </button>
            </div>

            {hasVariants ? (
              <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="grid grid-cols-12 gap-2 text-[10px] font-bold text-slate-500 uppercase px-1">
                  <div className="col-span-3">SKU Biến thể</div>
                  <div className="col-span-2">Size</div>
                  <div className="col-span-2">Màu sắc</div>
                  <div className="col-span-2">Giá bán</div>
                  <div className="col-span-2">Tồn kho</div>
                  <div className="col-span-1 text-right">Xóa</div>
                </div>
                {variants.map((v, idx) => (
                  <div key={v.id || idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      required
                      value={v.sku}
                      onChange={(e) => handleUpdateVariant(idx, { sku: e.target.value })}
                      placeholder="SKU-M-DEN"
                      className="col-span-3 bg-white border border-slate-300 rounded-md px-2 py-1.5 text-xs font-mono"
                    />
                    <input
                      type="text"
                      value={v.size || ''}
                      onChange={(e) => handleUpdateVariant(idx, { size: e.target.value })}
                      placeholder="S/M/L"
                      className="col-span-2 bg-white border border-slate-300 rounded-md px-2 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={v.color || ''}
                      onChange={(e) => handleUpdateVariant(idx, { color: e.target.value })}
                      placeholder="Đen/Trắng"
                      className="col-span-2 bg-white border border-slate-300 rounded-md px-2 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={1000}
                      value={v.price}
                      onChange={(e) => handleUpdateVariant(idx, { price: Number(e.target.value) })}
                      className="col-span-2 bg-white border border-slate-300 rounded-md px-2 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={v.stock}
                      onChange={(e) => handleUpdateVariant(idx, { stock: Number(e.target.value) })}
                      className="col-span-2 bg-white border border-slate-300 rounded-md px-2 py-1.5 text-xs font-bold"
                    />
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Sản phẩm đơn (không chia Size/Màu). Nhấn &ldquo;Thêm Size / Màu&rdquo; nếu cần quản lý tồn kho theo từng phân loại.
              </p>
            )}
          </div>

          {/* Shopee Integration Mapping Switch */}
          <div className="pt-3 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <Store className="h-4.5 w-4.5 text-orange-600" />
                <span className="font-bold text-slate-800 text-sm">Liên kết & Đồng bộ tồn kho Shopee</span>
              </div>
              <input
                type="checkbox"
                checked={enableShopee}
                onChange={(e) => setEnableShopee(e.target.checked)}
                className="h-4.5 w-4.5 accent-orange-600 cursor-pointer"
              />
            </div>

            {enableShopee && (
              <div className="p-3.5 bg-orange-50/60 border border-orange-200 rounded-lg space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Shopee Item ID *</label>
                    <input
                      type="text"
                      required={enableShopee}
                      value={shopeeItemId}
                      onChange={(e) => setShopeeItemId(e.target.value)}
                      placeholder="22134567890"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Giá Bán Shopee (VNĐ) *</label>
                    <input
                      type="number"
                      required={enableShopee}
                      value={shopeePrice || ''}
                      onChange={(e) => setShopeePrice(Number(e.target.value))}
                      placeholder="280000"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Submit Button */}
          <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold flex items-center gap-1.5 transition-colors shadow-md shadow-blue-600/20"
            >
              {loading ? (
                <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <Check className="h-4.5 w-4.5" />
                  <span>Lưu Sản Phẩm</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
