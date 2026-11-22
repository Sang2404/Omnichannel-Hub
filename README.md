# 🛒 OmniHub — Hệ Thống Quản Lý & Tự Động Hóa Bán Hàng Đa Kênh
> **Omnichannel Social Commerce Hub**  
> **Đồ án Tốt nghiệp Đại học — Viện Công nghệ Số — Trường Đại học Thủ Dầu Một (TDMU)**  
> - **Sinh viên thực hiện**: Huỳnh Văn Sang — **MSSV**: `2224802010365` — **Lớp**: `D22CNTT05`  
> - **Giảng viên hướng dẫn**: ThS. Nguyễn Trung Vũ  

---

## ⚡ Hướng Dẫn Khởi Chạy Dự Án Nhanh (Quick Start)

Dự án đã được tích hợp sẵn các script khởi động một chạm, tự động kiểm tra môi trường và chạy đồng thời cả Backend lẫn Frontend.

### Cách 1: Khởi chạy 1 chạm trên Windows (Khuyên dùng)
Chỉ cần nhấp đúp (Double-click) vào file **[`start-dev.bat`](file:///e:/School/TotNghiep/start-dev.bat)** hoặc mở Terminal gõ:
```cmd
.\start-dev.bat
```
*(Hoặc dùng PowerShell: `.\start-dev.ps1`)*

### Cách 2: Khởi chạy bằng npm (Đa nền tảng Windows / macOS / Linux)
Từ thư mục gốc dự án, chạy lệnh:
```bash
npm run dev:all
```

### Cách 3: Khởi chạy thủ công bằng 2 cửa sổ Terminal
Nếu bạn muốn theo dõi log độc lập của từng service:
```bash
# Terminal 1: Khởi chạy Backend API (Port 3000)
npm install
npx prisma generate
npm start

# Terminal 2: Khởi chạy Frontend Web App (Port 5173)
cd frontend
npm install
npm run dev
```

---

## 🔑 Thông Tin Đăng Nhập Mặc Định

Hệ thống đã có sẵn 2 tài khoản phân quyền chuẩn Role-Based Access Control (RBAC):

| Vai trò | Email đăng nhập | Mật khẩu | Quyền hạn trong hệ thống |
| :--- | :--- | :--- | :--- |
| **Chủ Shop (Admin)** | `skillsanh@gmail.com` | `admin123` | Toàn quyền hệ thống: Xem báo cáo doanh thu, chi phí, P&L, đối soát dòng tiền và cấp tài khoản nhân viên. |
| **Nhân viên (Staff)** | `sinfour503@gmail.com` | `staff123` | Quyền nhân viên: Tư vấn chat Messenger, tạo đơn nhanh, xác nhận đóng gói kho. **Ẩn 100% báo cáo tài chính nhạy cảm**. |

---

## 🌐 Danh Mục Cổng Kết Nối & Địa Chỉ Truy Cập

| Phân hệ / Dịch vụ | Địa chỉ URL | Chức năng chính |
| :--- | :--- | :--- |
| **Giao diện Web Quản trị** | [`http://localhost:5173`](http://localhost:5173) | Dashboard tổng quan, Quản lý đơn hàng, Sản phẩm, Khách hàng, Báo cáo đối soát. |
| **Cổng giả lập Chat Khách Hàng** | [`http://localhost:5173/demo-customer-chat`](http://localhost:5173/demo-customer-chat) | Mô phỏng tin nhắn khách hàng gửi từ Messenger để kiểm thử AI tự động chốt đơn COD. |
| **Máy chủ Backend API** | [`http://localhost:3000/api`](http://localhost:3000/api) | Cung cấp RESTful API cho toàn bộ hệ thống. |
| **Tài liệu Swagger OpenAPI** | [`http://localhost:3000/api-docs`](http://localhost:3000/api-docs) | Xem và kiểm thử trực tiếp danh sách hơn 30+ endpoints API có mô tả chi tiết. |
| **Kiểm tra trạng thái (Health Check)** | [`http://localhost:3000/api/health`](http://localhost:3000/api/health) | Giám sát tình trạng sống của API server và database. |

---

## 🌟 5 Trụ Cột Công Nghệ & Tính Năng Lõi

```
                     ┌─────────────────────────────────────────┐
                     │          OMNIHUB PLATFORM CORE          │
                     └────────────────────┬────────────────────┘
                                          │
       ┌──────────────────┬───────────────┴───────────────┬──────────────────┐
       ▼                  ▼                               ▼                  ▼
┌──────────────┐   ┌──────────────┐                ┌──────────────┐   ┌──────────────┐
│  AI Parsing  │   │ Atomic Stock │                │  Escrow/COD  │   │  Enterprise  │
│  Auto-Order  │   │  Isolation   │                │Reconciliation│   │  CSV Export  │
│ (Chat 100%)  │   │(Shopee Sync) │                │ (Cashflow)   │   │ (UTF-8 BOM)  │
└──────────────┘   └──────────────┘                └──────────────┘   └──────────────┘
```

### 1. Tự Động Chốt Đơn Bằng AI & Trích Xuất Thực Thể (NER Parser)
- Tự động nhận diện Họ tên, Số điện thoại, Địa chỉ nhận hàng và Mặt hàng thời trang trong tin nhắn chat của khách.
- Khởi tạo đơn hàng COD tức thì và phản hồi tin nhắn dạng **Thẻ Hóa Đơn (Order Receipt Card)** trang nhã, loại bỏ hoàn toàn tiền tố robot `🤖 [OmniHub Auto-Bot]` hay emoji rác.
- Tích hợp công tắc bật/tắt linh hoạt ngay tại Header giao diện Chat.

### 2. Quyết Toán & Đối Soát Dòng Tiền Đa Kênh (Settlement & Cashflow Reconciliation)
- Bóc tách minh bạch dòng tiền kinh doanh giữa các kênh:
  - **Kênh Sàn Shopee**: Quản lý tiền ký quỹ Shopee Escrow, phí cố định, phí dịch vụ và tiền đã về ví.
  - **Kênh Facebook Ship COD**: Theo dõi cước vận chuyển GHN đã khấu trừ, tiền bưu tá đang giữ và tiền COD đã đối soát về tài khoản shop.
  - **Chuyển khoản VietQR PayOS**: Dòng tiền thanh toán trực tiếp qua ngân hàng không qua trung gian.
- Bảng kê chi tiết từng mã vận đơn phục vụ kiểm toán tài chính.

### 3. Khóa Tồn Kho Nguyên Tử & Đồng Bộ Thời Gian Thực (Atomic Inventory Isolation)
- Khóa tồn kho nguyên tử ở tầng cơ sở dữ liệu (`WHERE "stock" >= $quantity`) ngăn chặn 100% rủi ro bán vượt (overselling) khi khách đặt đồng thời trên Shopee và Facebook.
- Đồng bộ tồn kho 2 chiều tức thời với Shopee Open Platform API v2.

### 4. Quản Trị Khách Hàng & Phân Khúc RFM Tự Động (Customer CRM & RFM)
- Phân khúc khách hàng tự động dựa trên tần suất và giá trị chi tiêu:
  - **VIP**: Khách chi tiêu trên 1.000.000đ hoặc mua từ 3 đơn trở lên.
  - **LOYAL**: Khách hàng trung thành.
  - **ORDERED / NEW**: Khách đã mua hoặc khách mới tiếp cận.
  - **WARNING**: Cảnh báo rủi ro boom hàng.
- Đồng bộ dữ liệu 3 khách hàng chuẩn của shop: **Trần Đại Nghĩa**, **Nguyễn Thanh Liêm**, và **Huỳnh Văn Khá**.

### 5. Xuất Báo Cáo CSV Chuẩn Doanh Nghiệp (RFC 4180 + UTF-8 BOM)
- Tích hợp Byte Order Mark (`\uFEFF`) đảm bảo mở trực tiếp trên Microsoft Excel không bị lỗi font Tiếng Việt.
- Cơ chế tải xuống qua `Blob` + `URL.createObjectURL()` loại bỏ hoàn toàn lỗi cắt cụt chuỗi khi gặp ký tự `#`.
- Báo cáo 15 cột đầy đủ thông tin cho Kế toán, Kho và Ban giám đốc tại 5 phân hệ: Đơn hàng, Đối soát, Doanh thu, Kho hàng và Khách hàng.

---

## 🛠️ Ngăn Xếp Công Nghệ (Tech Stack)

### Backend API:
- **Ngôn ngữ & Nền tảng**: Node.js, Express.js, TypeScript 5
- **Cơ sở dữ liệu**: PostgreSQL (Cloud Supabase)
- **ORM & Quản lý Migration**: Prisma ORM v5
- **Giao thức Realtime**: Socket.io v4
- **Bộ nhớ đệm & Hàng đợi**: Redis / Upstash (có cơ chế Fallback in-process khi offline)
- **Bảo mật & Xác thực**: JWT, BcryptJS, Zod validation, CORS, Helmet
- **Tích hợp bên thứ ba**:
  - Cổng thanh toán VietQR PayOS SDK
  - Giao Hàng Nhanh (GHN Express API)
  - Shopee Open Platform v2 (HMAC-SHA256 Sandbox)
  - Meta Graph API (Facebook Messenger Webhook)

### Frontend Web App:
- **Thư viện & Công cụ**: React 19, TypeScript, Vite 8, React Router v7
- **Giao diện & Styling**: Tailwind CSS v4, Lucide React Icons
- **Biểu đồ & Báo cáo**: Recharts
- **HTTP Client**: Axios (với JWT interceptor tự động)
- **Triết lý thiết kế**: Impeccable Operate Mode (Data-first, high density, không hiệu ứng AI lòe loẹt)

---

## 🧪 Kiểm Thử Hệ Thống (Quality Assurance)

Hệ thống được bảo vệ bởi bộ test tích hợp và kịch bản kiểm toán E2E:

```bash
# 1. Chạy toàn bộ 47 Unit & Integration Tests
npm test

# 2. Kiểm toán tự động 8 bước luồng vận hành khép kín (E2E Audit)
node scripts/verify-all.js

# 3. Kiểm toán chất lượng và tính toàn vẹn 5 file CSV xuất ra
node scripts/verify-csv-exports.js

# 4. Kiểm tra TypeScript & Build Production Frontend
npm --prefix frontend run build
```

---

## 📁 Cấu Trúc Thư Mục Dự Án (Project Structure)

```
E:\School\TotNghiep/
├── start-dev.bat                 # 🚀 Script khởi chạy 1 chạm trên Windows
├── start-dev.ps1                 # 🚀 Script khởi chạy 1 chạm trên PowerShell
├── scripts/
│   ├── start-all.js              # Script node chạy song song Backend + Frontend
│   ├── verify-all.js             # Kịch bản kiểm toán 8 luồng vận hành toàn hệ thống
│   ├── verify-csv-exports.js     # Kịch bản kiểm tra tính toàn vẹn 5 file CSV
│   └── rename-customers-to-top3.js # Script đồng bộ hóa dữ liệu khách hàng
│
├── src/                          # ⚙️ MÃ NGUỒN BACKEND EXPRESS TYPESCRIPT
│   ├── config/                   # Cấu hình môi trường, DB, Swagger, logger
│   ├── core/                     # Middleware xác thực, phân quyền, xử lý lỗi
│   ├── integrations/             # Module tích hợp PayOS, GHN, Shopee, Meta API
│   ├── modules/
│   │   ├── auth/                 # Xác thực người dùng, đăng ký, đăng nhập
│   │   ├── chat/                 # Xử lý tin nhắn Facebook, AI NER Parser
│   │   ├── order/                # Quản lý đơn hàng, quy trình đóng gói
│   │   ├── product/              # Quản lý danh mục kho, ánh xạ Shopee
│   │   ├── customer/             # Quản lý khách hàng, phân hạng RFM
│   │   └── analytics/            # Tính toán chỉ số BI, dự báo kho, đối soát
│   └── server.ts                 # Điểm khởi động Backend server
│
├── frontend/                     # 💻 MÃ NGUỒN FRONTEND REACT 19 + VITE
│   ├── src/
│   │   ├── core/                 # Axios client, Socket.io, React Router
│   │   ├── shared/               # Components dùng chung, hàm xuất CSV chuẩn RFC 4180
│   │   └── features/             # Các phân hệ giao diện: Dashboard, Chat, Orders,
│   │                             # Products, Customers, Analytics, Reconciliation
│   ├── public/                   # Favicon, assets tĩnh
│   └── vite.config.ts            # Cấu hình Vite reverse proxy sang port 3000
│
├── prisma/
│   ├── schema.prisma             # Định nghĩa lược đồ cơ sở dữ liệu
│   └── seed.ts                   # Dữ liệu mẫu khởi tạo hệ thống
│
├── DESIGN.md                     # Tài liệu quy chuẩn thiết kế Impeccable Operate Mode
├── PRODUCT.md                    # Bản cam kết và định vị sản phẩm phần mềm
└── package.json                  # Cấu hình dependencies và lệnh thực thi dự án
```

---

## 📄 Bản Quyền & Giấy Phép
Dự án được thực hiện bởi sinh viên **Huỳnh Văn Sang** làm Đồ án Tốt nghiệp Đại học ngành Công nghệ Thông tin tại Trường Đại học Thủ Dầu Một (TDMU). Mọi quyền được bảo lưu.
