# 🎨 OmniHub Design System & UI Tokens

Tài liệu này cung cấp các đoạn mã mẫu chuẩn Tailwind CSS để áp dụng đồng bộ trên toàn bộ giao diện của dự án.

---

## 1. Bảng màu Chuẩn (Curated Color Tokens)

| Vai trò | Mã Tailwind | Giá trị HEX | Ứng dụng |
|---|---|---|---|
| **Primary Brand** | `bg-indigo-600` / `hover:bg-indigo-700` | `#4F46E5` | Nút chính, Active Tab, Icon chủ đạo |
| **Secondary Accent** | `bg-blue-600` / `hover:bg-blue-700` | `#2563EB` | Facebook Messenger, Liên kết, Actions |
| **Success State** | `bg-emerald-500` / `text-emerald-700` | `#10B981` | Đã thanh toán (PAID), Giao hàng thành công, Meta Verified |
| **Warning State** | `bg-amber-500` / `text-amber-700` | `#F59E0B` | Chờ thanh toán (PENDING), Cảnh báo tồn kho thấp |
| **Danger State** | `bg-rose-500` / `text-rose-700` | `#F43F5E` | Hết hàng, Đơn bị hủy, Nút xóa / ngắt kết nối |
| **Surface Dark** | `bg-slate-900` / `border-slate-800` | `#0F172A` | Sidebar, Modal Header cao cấp |
| **Surface Light** | `bg-white` / `bg-slate-50` | `#FFFFFF` | Nền Card, Bảng biểu, Background chung |

---

## 2. Các Mẫu Thành Phần Giao Diện Chuẩn (Reusable Component Snippets)

### A. Thẻ KPI Card Thống Kê
```tsx
<div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all">
  <div className="flex items-center justify-between">
    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Doanh Thu Thuần</span>
    <div className="p-2.5 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-xl">
      <DollarSign className="h-5 w-5" />
    </div>
  </div>
  <div className="mt-3 flex items-baseline gap-2">
    <p className="text-2xl font-black text-slate-900 tracking-tight">12.500.000đ</p>
    <span className="inline-flex items-center text-xs font-bold text-emerald-600">
      <ArrowUpRight className="h-3.5 w-3.5" /> +15.4%
    </span>
  </div>
  <p className="text-[11px] text-slate-400 mt-1">So với chu kỳ 30 ngày trước</p>
</div>
```

### B. Nút Bấm Chính (Primary Action Button)
```tsx
<button className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-500/20 transition-all flex items-center gap-2 active:scale-95">
  <Plus className="w-4 h-4" />
  <span>Thêm Sản Phẩm Mới</span>
</button>
```

### C. Huy Hiệu Trạng Thái Viên Thuốc (Pill Badge)
```tsx
// Trạng thái Thành Công:
<span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
  Đã Thanh Toán
</span>

// Trạng thái Chờ Xử Lý:
<span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
  <Clock className="w-3 h-3 text-amber-600" />
  Chờ Quét QR
</span>
```

### D. Hàng Trong Bảng Dữ Liệu (Table Row)
```tsx
<tr className="hover:bg-slate-50/80 transition-colors border-b border-slate-100 last:border-none">
  <td className="py-3.5 px-4 font-bold text-slate-900">...</td>
  <td className="py-3.5 px-4 text-slate-600 text-xs">...</td>
  <td className="py-3.5 px-4 text-right">
    <button className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors">
      Chi tiết
    </button>
  </td>
</tr>
```
