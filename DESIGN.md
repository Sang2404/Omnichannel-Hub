---
name: OmniHub Design System
description: Impeccable Operate-mode design language for high-density enterprise omnichannel commerce.
colors:
  primary: "#2563eb"
  primary-hover: "#1d4ed8"
  neutral-bg: "#f8fafc"
  neutral-card: "#ffffff"
  neutral-border: "#e2e8f0"
  neutral-border-subtle: "#f1f5f9"
  text-primary: "#0f172a"
  text-secondary: "#475569"
  text-muted: "#64748b"
  status-success: "#059669"
  status-success-bg: "#ecfdf5"
  status-warning: "#d97706"
  status-warning-bg: "#fffbeb"
  status-danger: "#dc2626"
  status-danger-bg: "#fef2f2"
typography:
  family: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
---

# Quy Chuẩn Thiết Kế Giao Diện OmniHub (Impeccable Operate Mode)

## 1. Triết Lý Thiết Kế Cốt Lõi (Core Principles)

Giao diện **OmniHub** được xây dựng phục vụ người dùng vận hành hàng ngày (Chủ shop, Nhân viên kho, Kế toán), tuân thủ triết lý **Operate Mode** tương tự tiêu chuẩn của Linear, Stripe, và GitHub Enterprise:

1. **Loại bỏ hoàn toàn các dấu hiệu AI (The Product Slop Test):**
   - Tuyệt đối không dùng dải chuyển màu tím/neon (`from-purple-500`, `from-indigo-600` làm nền toàn trang).
   - Không đặt icon tròn lơ lửng trong ô vuông bo góc phía trên tiêu đề mục.
   - Không lồng card trong card vô nghĩa (`card-in-card nesting`).
2. **Bảng màu kiềm chế & Mang tính ngữ nghĩa (Restrained Palette):**
   - Màu nền trung tính: `#f8fafc` (Slate 50) và `#ffffff` (White).
   - Đường viền chia tách rõ nét: `#e2e8f0` (Slate 200).
   - Màu nhấn chỉ dùng khi có ý nghĩa: Emerald cho Hoàn tất / Tiền vào, Amber cho Chờ duyệt / Escrow tạm giữ, Rose cho Khấu trừ / Hủy, Blue cho Tương tác chính.
3. **Hiển thị số liệu kế toán thẳng hàng (Tabular Numerals):**
   - Toàn bộ giá tiền (VNĐ), mã đơn hàng (`ORD-xx`), mã vận đơn GHN, phần trăm lợi nhuận đều dùng `tabular-nums font-mono font-bold` giúp quét mắt so sánh nhanh chóng.
4. **Mật độ thông tin cao (High Information Density):**
   - Sử dụng các dải số liệu hợp nhất (`divide-x divide-slate-200`) cho khu vực KPI.
   - Sử dụng bảng danh sách có dòng phân cách (`divide-y divide-slate-100`) cho hàng đợi đơn hàng và bảng kê đối soát thay vì các khối hộp chiếm diện tích.

---

## 2. Tiêu Chuẩn Thành Phần Giao Diện (Component Standards)

### A. Dải Chỉ Số KPI (Unified Metrics Strip)
- Cấu trúc: 1 container bo góc `rounded-xl`, nền trắng `bg-white`, đường viền `border border-slate-200`, chia các cột bằng `divide-y md:divide-y-0 md:divide-x divide-slate-200`.
- Mỗi ô KPI gồm:
  - Nhãn tiêu đề: `text-sm font-semibold text-slate-500`
  - Con số chính: `text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 tabular-nums`
  - Chú thích phụ: `text-sm text-slate-500` kèm tỷ lệ tăng trưởng.

### B. Huy Hiệu Trạng Thái (Semantic Status Badges)
- Kích thước: `px-2.5 py-1 text-xs font-semibold rounded-full border inline-flex items-center gap-1.5`.
- Bảng màu ngữ nghĩa:
  - **Đang xử lý / Đang giao:** `bg-blue-50 text-blue-700 border-blue-200`
  - **Đã soạn đơn (Chờ GHN):** `bg-indigo-50 text-indigo-700 border-indigo-200`
  - **Đã thanh toán / Hoàn tất:** `bg-emerald-50 text-emerald-700 border-emerald-200`
  - **Chờ quét QR / Tạm giữ Escrow:** `bg-amber-50 text-amber-700 border-amber-200`
  - **Đã hủy:** `bg-rose-50 text-rose-700 border-rose-200`
  - **Shopee Synced:** `bg-emerald-50 text-emerald-700 border-emerald-200`

### C. Nút Bấm Thao Tác (Action Buttons)
- Nút Chính (Primary): `bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg px-4 py-2 shadow-xs transition-colors`.
- Nút Xuất CSV (Export): `bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold rounded-lg px-3.5 py-2 text-xs flex items-center gap-1.5`.
- Nút Làm Mới (Refresh): `bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg p-2.5 text-xs flex items-center`.

### D. Thẻ Xác Nhận Đơn Hàng Chat (Order Receipt Card)
- Thay thế hoàn toàn tin nhắn chữ thô `🤖 [OmniHub Auto-Bot]` trước đây.
- Sử dụng thẻ hóa đơn viền mỏng: `bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 text-xs text-slate-800 space-y-2`.
- Có biểu tượng xác nhận `CheckCircle2` màu xanh ngọc, hiển thị rõ Mã đơn, Tên mặt hàng, Tổng tiền COD, Địa chỉ và Trạng thái sẵn sàng giao.
