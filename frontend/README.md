# 💻 OmniHub Frontend — Giao Diện Vận Hành Bán Hàng Đa Kênh

Giao diện người dùng của hệ thống **OmniHub**, được xây dựng trên nền tảng **React 19**, **TypeScript** và **Vite**, áp dụng phong cách thiết kế **Impeccable Operate Mode** (tập trung vào mật độ thông tin cao, dữ liệu số chính xác, không dùng các hiệu ứng gradient lòe loẹt nhận diện của AI).

---

## 🚀 Khởi Chạy Nhanh (Development)

Từ thư mục gốc dự án:
```bash
# Di chuyển vào thư mục frontend
cd frontend

# Cài đặt thư viện nếu chưa có
npm install

# Khởi chạy dev server (Port 5173)
npm run dev
```

Hoặc biên dịch bản Production:
```bash
# Kiểm tra TypeScript và đóng gói ứng dụng
npm run build

# Xem trước bản build Production
npm run preview
```

---

## 🌐 Cơ Chế Reverse Proxy & Kết Nối Backend

File cấu hình [`vite.config.ts`](file:///e:/School/TotNghiep/frontend/vite.config.ts) đã được thiết lập sẵn reverse proxy chuyển tiếp các yêu cầu từ port `5173` sang port `3000`:
- Toàn bộ lời gọi API dạng `/api/*` ➔ chuyển tiếp đến `http://localhost:3000/api/*`.
- Kênh WebSocket realtime `/socket.io/*` ➔ chuyển tiếp đến `http://localhost:3000/socket.io/*`.

Vì vậy, bạn không cần phải cấu hình file `.env` phức tạp ở frontend; ứng dụng sẽ tự động kết nối liền mạch với máy chủ Backend API.

---

## 🗺️ Bản Đồ Điều Hướng & Các Trang Giao Diện (Page Routes)

| Đường dẫn (Route) | Trang giao diện | Chức năng nghiệp vụ chính |
| :--- | :--- | :--- |
| **`/login`** | Đăng nhập | Đăng nhập phân quyền Chủ shop (Admin) hoặc Nhân viên bán hàng (Staff). |
| **`/dashboard`** | Tổng quan | Dashboard chỉ số GMV, đơn hàng, biểu đồ doanh thu ngày và cảnh báo kho. |
| **`/chat`** | Hộp thư Messenger | Chat trực tiếp với khách hàng, drawer tạo đơn nhanh, xem lịch sử đơn, công tắc bật/tắt AI. |
| **`/demo-customer-chat`** | Giả lập Chat Khách | Cổng mô phỏng khách gửi tin nhắn Messenger để kiểm thử luồng tự động chốt đơn COD. |
| **`/orders`** | Quản lý Đơn hàng | Xử lý trạng thái đơn, in phiếu soạn hàng, đẩy vận đơn GHN, tải báo cáo đơn hàng (CSV). |
| **`/products`** | Quản lý Sản phẩm | Danh mục kho thời trang, mức tồn an toàn, trạng thái liên kết Shopee, xuất kho (CSV). |
| **`/customers`** | Quản lý Khách hàng | CRM phân khúc RFM (VIP, Thân thiết, Mới), lịch sử chi tiêu, xuất danh sách khách (CSV). |
| **`/analytics`** | Báo cáo & Phân tích | Phân tích doanh thu FB/Shopee, so sánh mô hình dự báo nhu cầu SMA/WMA/EMA, xuất CSV P&L. |
| **`/reconciliation`** | Quyết toán Dòng tiền | Bóc tách tiền ký quỹ Shopee Escrow, COD bưu tá GHN, dòng tiền thực nhận, xuất file đối soát (CSV). |

---

## 📂 Cấu Trúc Mã Nguồn (Frontend Architecture)

```
frontend/src/
├── core/
│   ├── api/axiosClient.ts      # Axios instance gắn JWT Bearer token và xử lý 401
│   ├── socket/socketClient.ts  # Kết nối Socket.io realtime với Backend
│   └── router/AppRouter.tsx    # Cấu hình định tuyến và dynamic title từng trang
│
├── features/                   # Phân hệ giao diện theo mô hình Feature-based
│   ├── auth/                   # Trang đăng nhập, đăng ký
│   ├── chat/                   # Giao diện chat, simulator khách hàng, thẻ đơn hàng
│   ├── order/                  # Danh sách đơn hàng, modal in phiếu soạn, QR VietQR
│   ├── product/                # Danh mục sản phẩm, modal tạo/sửa SKU, badge Shopee
│   ├── customer/               # CRM danh sách khách hàng, bộ lọc phân khúc RFM
│   └── analytics/              # Dashboard BI, dự báo nhu cầu kho, quyết toán đối soát
│
├── shared/
│   ├── components/             # Status badges, Layout, Sidebar, Navbar
│   └── utils/csvExport.ts      # Hàm xuất CSV chuẩn RFC 4180 có UTF-8 BOM cho Excel
│
└── main.tsx                    # Điểm khởi tạo React 19 Root
```

---

## 📊 Chuẩn Xuất File CSV Doanh Nghiệp (RFC 4180 + UTF-8 BOM)

Tất cả các chức năng xuất báo cáo trên giao diện đều sử dụng module dùng chung [csvExport.ts](file:///e:/School/TotNghiep/frontend/src/shared/utils/csvExport.ts):
1. **Byte Order Mark (`\uFEFF`)**: Giúp Microsoft Excel tự động nhận diện bảng mã UTF-8 tiếng Việt, không bị lỗi font khi nhấp đúp mở file.
2. **Cơ chế tải bằng Blob URL**: Thay thế hoàn toàn cách tạo `data:text/csv` cũ, không bị lỗi cắt chuỗi khi gặp ký tự `#` trong mã đơn hàng.
3. **Chống CSV Formula Injection**: Tự động vô hiệu hóa các ký tự đầu ô nguy hiểm (`=`, `+`, `-`, `@`).
