import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../app/store';
import { productApi, type Product, type CreateProductInput } from '../services/productApi';
import { ShopeeSyncBadge } from '../../../shared/components/status-badges/ShopeeSyncBadge';
import { ProductFormModal } from '../components/ProductFormModal';
import { StockHistoryDrawer } from '../components/StockHistoryDrawer';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Download,
  History,
  Image as ImageIcon,
} from 'lucide-react';
import { exportToCSV } from '../../../shared/utils/csvExport';

export const ProductListPage: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');

  // Modal & Drawer State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await productApi.getProducts();
      if (res.success && res.data) {
        const list = Array.isArray(res.data) ? res.data : (res.data as any).products || [];
        setProducts(list);
        if (historyProduct) {
          const refreshed = list.find((p: Product) => p.id === historyProduct.id);
          if (refreshed) setHistoryProduct(refreshed);
        }
      }
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleCreateOrUpdate = async (input: CreateProductInput) => {
    if (editingProduct) {
      await productApi.updateProduct(editingProduct.id, input);
    } else {
      await productApi.createProduct(input);
    }
    await fetchProducts();
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này không?')) {
      await productApi.deleteProduct(id);
      await fetchProducts();
    }
  };

  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (stockFilter === 'IN_STOCK') return p.stock > 5;
    if (stockFilter === 'LOW_STOCK') return p.stock > 0 && p.stock <= 5;
    if (stockFilter === 'OUT_OF_STOCK') return p.stock === 0;
    return true;
  });

  const handleExportStockCSV = () => {
    if (filteredProducts.length === 0) {
      alert('Không có dữ liệu sản phẩm để xuất.');
      return;
    }

    const headers = [
      'STT',
      'Mã SKU',
      'Tên Sản Phẩm',
      'Phân Loại (Size/Màu)',
      'Giá Bán Niêm Yết (VNĐ)',
      'Giá Vốn Thực Tế (VNĐ)',
      'Tồn Kho Thực Tế',
      'Mức Tồn Tối Thiểu',
      'Tình Trạng Kho',
      'Trọng Lượng (g)',
      'Trạng Thái Shopee',
      'Mã Shopee Item ID',
      'Giá Bán Shopee (VNĐ)',
    ];

    const rows = filteredProducts.map((p, idx) => {
      const stockStatus = p.stock === 0 ? 'Hết hàng' : p.stock <= 5 ? 'Sắp hết hàng' : 'Ổn định';
      const shopeeStatus = p.shopeeItemMapping?.shopeeItemId
        ? 'Đã liên kết Shopee'
        : 'Chưa kết nối Shopee';
      const variantSummary =
        p.variants && p.variants.length > 0
          ? p.variants
              .map((v) => `${[v.size, v.color].filter(Boolean).join('/') || v.sku}:${v.stock}`)
              .join('; ')
          : 'Mặc định';
      return [
        idx + 1,
        p.sku,
        p.name,
        variantSummary,
        p.price,
        p.costPrice ?? Math.round(p.price * 0.6),
        p.stock,
        5,
        stockStatus,
        p.weight || 0,
        shopeeStatus,
        p.shopeeItemMapping?.shopeeItemId || 'N/A',
        p.shopeeItemMapping?.shopeePrice || p.price,
      ];
    });

    exportToCSV({
      filename: `Bao_Cao_Ton_Kho_SanPham_${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Quản Lý Sản Phẩm, Biến Thể & Đồng Bộ Kho
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý danh mục, phân loại Size/Màu, giá vốn, thẻ kho xuất nhập và liên kết Shopee.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportStockCSV}
            className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
            title="Xuất danh mục tồn kho ra CSV (Excel)"
          >
            <Download className="h-4 w-4" />
            <span>Xuất kho (CSV)</span>
          </button>
          <button
            onClick={fetchProducts}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-slate-700 text-sm font-medium flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Làm mới</span>
          </button>
          {isAdmin && (
            <button
              onClick={() => {
                setEditingProduct(null);
                setIsModalOpen(true);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold flex items-center gap-1.5 transition-colors shadow-md shadow-blue-600/20"
            >
              <Plus className="h-4.5 w-4.5" />
              <span>Thêm Sản Phẩm Mới</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs space-y-3.5">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-sm">
          {[
            { id: 'ALL', label: 'Tất cả sản phẩm', count: products.length },
            { id: 'IN_STOCK', label: 'Còn hàng', count: products.filter((p) => p.stock > 5).length },
            { id: 'LOW_STOCK', label: 'Sắp hết hàng (≤5)', count: lowStockCount, alert: lowStockCount > 0 },
            { id: 'OUT_OF_STOCK', label: 'Hết hàng (0)', count: outOfStockCount, alert: outOfStockCount > 0 },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStockFilter(tab.id as any)}
              className={`px-3.5 py-2 rounded-lg font-semibold transition-colors shrink-0 flex items-center gap-2 ${
                stockFilter === tab.id
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'text-slate-600 hover:bg-slate-100 border border-transparent'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                  tab.alert
                    ? 'bg-rose-100 text-rose-700'
                    : stockFilter === tab.id
                    ? 'bg-blue-200/60 text-blue-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="relative w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Hiển thị <strong className="text-slate-900 font-bold">{filteredProducts.length}</strong> /{' '}
            {products.length} sản phẩm
          </span>
        </div>
      </div>

      {/* High-density Enterprise Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500 flex flex-col items-center justify-center gap-2">
            <span className="animate-spin rounded-full h-7 w-7 border-2 border-blue-600 border-t-transparent" />
            <span>Đang tải danh sách sản phẩm...</span>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">
                  <th className="py-3.5 px-5">Sản phẩm & Phân loại</th>
                  <th className="py-3.5 px-4">Giá bán / Giá vốn</th>
                  <th className="py-3.5 px-4">Tồn kho liên kênh</th>
                  <th className="py-3.5 px-4">Trọng lượng</th>
                  <th className="py-3.5 px-4">Trạng thái Shopee</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((p) => {
                  const unitCost = p.costPrice && p.costPrice > 0 ? p.costPrice : Math.round(p.price * 0.6);
                  const marginPct = p.price > 0 ? Math.round(((p.price - unitCost) / p.price) * 100) : 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-5 min-w-[280px]">
                        <div className="flex items-start gap-3">
                          <div className="h-11 w-11 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                            ) : (
                              <ImageIcon className="h-4 w-4 text-slate-400" />
                            )}
                          </div>
                          <div className="space-y-1">
                            <div className="font-bold text-slate-900 text-sm leading-snug">{p.name}</div>
                            <div className="font-mono text-xs text-slate-500">{p.sku}</div>
                            {p.variants && p.variants.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {p.variants.map((v) => (
                                  <span
                                    key={v.id || v.sku}
                                    className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${
                                      v.stock === 0
                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                        : 'bg-indigo-50/70 text-indigo-700 border-indigo-200'
                                    }`}
                                  >
                                    {[v.size, v.color].filter(Boolean).join(' · ') || v.sku}:{' '}
                                    <strong>{v.stock}</strong>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900 text-sm tabular-nums">
                          {p.price.toLocaleString('vi-VN')}đ
                        </div>
                        {isAdmin && (
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                            <span>Vốn: {unitCost.toLocaleString('vi-VN')}đ</span>
                            <span className="text-emerald-700 bg-emerald-50 px-1.5 rounded font-semibold">
                              +{marginPct}%
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <span className="font-bold text-slate-900 tabular-nums text-sm">
                              {p.stock}
                            </span>
                            <span className="text-xs text-slate-500 font-normal">tổng tồn</span>
                            {p.stock === 0 ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                Hết hàng
                              </span>
                            ) : p.stock <= 5 ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3 shrink-0" /> Sắp hết
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Ổn định
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            {p.variants && p.variants.length > 0
                              ? `${p.variants.length} phân loại Size/Màu`
                              : 'SKU đơn tiêu chuẩn'}
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-slate-600 text-sm whitespace-nowrap">{p.weight}g</td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <ShopeeSyncBadge mapping={p.shopeeItemMapping} stock={p.stock} />
                      </td>
                      <td className="py-4 px-5 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => setHistoryProduct(p)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg inline-flex items-center gap-1 transition-colors"
                          title="Xem lịch sử xuất nhập kho & Nhập hàng nhanh"
                        >
                          <History className="h-3.5 w-3.5" />
                          <span>Thẻ kho</span>
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => {
                                setEditingProduct(p);
                                setIsModalOpen(true);
                              }}
                              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Chỉnh sửa sản phẩm & biến thể"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(p.id)}
                              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Xóa"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-sm text-slate-500">
            <Package className="h-9 w-9 text-slate-300 mx-auto mb-2" />
            <span>Không tìm thấy sản phẩm nào trong bộ lọc này.</span>
          </div>
        )}
      </div>

      {/* Product Form Modal */}
      <ProductFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateOrUpdate}
        initialData={editingProduct}
      />

      {/* Stock History & Quick Import Drawer */}
      <StockHistoryDrawer
        isOpen={Boolean(historyProduct)}
        onClose={() => setHistoryProduct(null)}
        product={historyProduct}
        onStockUpdated={fetchProducts}
      />
    </div>
  );
};
