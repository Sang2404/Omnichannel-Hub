# 📋 KẾ HOẠCH CHI TIẾT SỬA CHỮA, NÂNG CẤP & CHUẨN HÓA SAAS ONBOARDING OMNIHUB
## ĐỀ TÀI TỐT NGHIỆP: HỆ THỐNG QUẢN LÝ BÁN HÀNG TÍCH HỢP ĐA KÊNH OMNIHUB
- **Sinh viên thực hiện**: Huỳnh Văn Sang — MSSV: 2224802010365
- **Lớp**: D22CNTT05 — Khoá: 2022 - 2027
- **Đơn vị đào tạo**: Viện Công nghệ số — Trường Đại học Thủ Dầu Một
- **Đơn vị tiếp nhận thực tập**: Công ty TNHH Giải pháp số Bình Dương

---

## 🎯 MỤC TIÊU CỦA KẾ HOẠCH
1. **Khắc phục triệt để các lỗ hổng logic nghiệp vụ (Ưu tiên số 1)**: Đảm bảo kịch bản tự động hóa 6 bước (Chat ➔ Quick Order ➔ PayOS VietQR ➔ Trừ kho Atomic ➔ Đồng bộ Shopee ➔ Vận đơn GHN ➔ Realtime Socket.io) hoạt động trơn tru 100% trong mọi tình huống demo thực tế.
2. **Chuẩn hóa quy trình Đăng ký, Đăng nhập & Onboarding theo chuẩn SaaS (Sapo / Nobi.pro Style)**: Triển khai **Phương án 1 (SaaS Lite Onboarding)**: Cung cấp form đăng ký mở cho Chủ shop mới, tự động khởi tạo gian hàng và thanh tiến trình Onboarding 4 bước thiết lập cửa hàng cực kỳ chuyên nghiệp.
3. **Nâng cấp kỹ thuật và trải nghiệm người dùng (Đạt điểm Giỏi / Xuất sắc 9.0 - 10.0)**: Tối ưu CSDL quan hệ với chỉ mục Index, giảm dung lượng bundle frontend với Code-splitting, tăng cường bảo mật và bổ sung tiện ích xuất báo cáo thực tế.

---

## 📑 PHẦN I: DANH SÁCH LỖ HỔNG CỐT LÕI CẦN SỬA CHỮA (ƯU TIÊN SỐ 1)

### 1. Tự động hóa tạo vận đơn GHN khi đơn tạo từ Chat (Fix lỗi thiếu District/Ward)
- **Tập tin liên quan**: 
  - `src/modules/order/order.service.ts`
  - `frontend/src/features/chat/components/QuickOrderDrawer.tsx`
- **Hiện trạng lỗi**:
  - Trong `order.service.ts`, hàm `handlePaymentSuccess` kiểm tra điều kiện:
    ```typescript
    if (customer.districtId && customer.wardCode && customer.phone && customer.address)
    ```
  - Khi nhân viên dùng `QuickOrderDrawer.tsx` tạo đơn từ tin nhắn chat, người dùng chỉ nhập chuỗi địa chỉ tự do (ví dụ: *"45 Lê Hồng Phong, Bình Dương"*), `districtId` và `wardCode` trong bảng `Customer` bị `null`.
  - Kết quả: Khi khách quét VietQR thanh toán thành công, hệ thống ghi log `Order is paid but missing customer details for GHN dispatch` và **bỏ qua** bước tạo vận đơn GHN tự động!
- **Giải pháp xử lý**:
  - **Backend (`order.service.ts`)**: Bổ sung giá trị fallback an toàn:
    ```typescript
    const targetDistrictId = customer.districtId || 1544; // Fallback: TP Thủ Dầu Một
    const targetWardCode = customer.wardCode || '290913';  // Fallback: Phường Phú Hòa
    ```
  - **Frontend (`QuickOrderDrawer.tsx`)**: Bổ sung dropdown chọn nhanh Quận/Huyện, Phường/Xã hoặc tự động gán mặc định khu vực nội tỉnh khi tạo đơn từ khung chat.
- **Tiêu chí nghiệm thu**: Quét mã QR thanh toán PayOS Sandbox ➔ Đơn hàng tự động chuyển sang trạng thái `SHIPPED` và sinh ra mã vận đơn GHN hiển thị trên Dashboard.

---

### 2. Ghi nhận Đơn hàng Shopee vào Database khi nhận Webhook
- **Tập tin liên quan**:
  - `src/integrations/shopee/shopee.webhook.ts`
- **Hiện trạng lỗi**:
  - Khi nhận webhook `ORDER_STATUS_TOGGLE` từ Shopee, hệ thống hiện chỉ trừ `Product.stock`.
  - Chưa tạo bản ghi `Order` với `channel: SHOPEE` trong cơ sở dữ liệu.
  - Kết quả: Trên giao diện Quản lý đơn hàng (`/orders`) không thấy đơn hàng từ Shopee; số liệu doanh thu Shopee trên BI Dashboard chỉ phụ thuộc vào dữ liệu seed ban đầu.
- **Giải pháp xử lý**:
  - Trong transaction của `shopee.webhook.ts`:
    1. Tìm hoặc tạo khách hàng đại diện cho kênh Shopee (ví dụ: `Customer` có tên `Khách hàng Shopee - [Mã đơn]`).
    2. Tạo bản ghi `Order` với:
       ```typescript
       channel: OrderChannel.SHOPEE,
       status: OrderStatus.PAID,
       shopeeOrderId: shopeeOrderId,
       totalAmount: totalShopeeAmount,
       shippingFee: 0,
       items: { create: [...] }
       ```
    3. Phát sự kiện Socket.io `order:status-changed` và `kpi:updated` để Dashboard tự động nhảy số tiền và cập nhật biểu đồ Shopee tức thời.
- **Tiêu chí nghiệm thu**: Bắn webhook mô phỏng Shopee ➔ Trang `/orders` xuất hiện đơn hàng kênh Shopee mới ➔ Biểu đồ doanh thu kênh Shopee tự động tăng.

---

### 3. Cơ chế Fallback đồng bộ khi Redis / BullMQ Offline
- **Tập tin liên quan**:
  - `src/integrations/facebook/facebook.webhook.ts`
  - `src/workers/facebook-message.worker.ts`
- **Hiện trạng lỗi**:
  - Trong `facebook.webhook.ts`, tin nhắn gửi tới được đẩy vào hàng đợi `await facebookMessageQueue.add(...)`.
  - Nếu Redis (Upstash Cloud hoặc Docker) mất kết nối hoặc dev local không bật Redis, lệnh này sẽ ném ngoại lệ Unhandled, webhook trả về HTTP 500 và tin nhắn Facebook bị mất.
- **Giải pháp xử lý**:
  - Bọc khối `try / catch` khi đẩy queue:
    ```typescript
    try {
      await facebookMessageQueue.add('receive-fb-message', payload);
    } catch (queueErr) {
      logger.warn('Redis queue offline, executing fallback in-process handler');
      // Gọi trực tiếp xử lý lưu DB và bắn Socket.io ngay lập tức
      await processDirectFacebookMessage(payload);
    }
    ```
- **Tiêu chí nghiệm thu**: Tắt Redis hoàn toàn ➔ Gửi webhook tin nhắn Facebook ➔ Webhook vẫn trả HTTP 200 `EVENT_RECEIVED` và tin nhắn vẫn hiển thị lên khung chat web qua Socket.io.

---

### 4. Siết chặt điều kiện xác thực thanh toán PayOS
- **Tập tin liên quan**:
  - `src/integrations/payos/payos.webhook.ts`
- **Hiện trạng lỗi**:
  - Điều kiện hiện tại:
    ```typescript
    if (body.success || body.code === '00' || verifiedData)
    ```
  - Nếu giao dịch thất bại nhưng `verifiedData` vẫn parse được thì điều kiện `|| verifiedData` vẫn là `true`, có nguy cơ xác nhận nhầm đơn thanh toán thất bại.
- **Giải pháp xử lý**:
  - Đổi thành kiểm tra mã phản hồi chuẩn của PayOS:
    ```typescript
    const isSuccess = body.code === '00' || verifiedData?.code === '00' || body.desc === 'success';
    if (isSuccess && verifiedData) {
      // Xử lý đơn hàng PAID
    }
    ```
- **Tiêu chí nghiệm thu**: Payload lỗi (`code: '01'`) không kích hoạt chuyển trạng thái đơn hàng sang `PAID`.

---

## 🏬 PHẦN II: CHUẨN HÓA ĐĂNG KÝ / ĐĂNG NHẬP & SAAS ONBOARDING (PHƯƠNG ÁN 1: SAPO / NOBI.PRO STYLE)

### 5. Trang Đăng ký Mở (`/register`) & Public Self-Registration API
- **Tập tin liên quan**:
  - Backend: `src/modules/auth/auth.routes.ts`, `src/modules/auth/auth.controller.ts`, `src/modules/auth/auth.service.ts`, `src/modules/auth/auth.validation.ts`
  - Frontend: `frontend/src/features/auth/pages/RegisterPage.tsx`, `frontend/src/features/auth/pages/LoginPage.tsx`, `frontend/src/core/router/AppRouter.tsx`
- **Mục tiêu & Nghiệp vụ**:
  - Xây dựng form **Đăng ký mở** cho phép Chủ shop mới gia nhập hệ thống giống hệt Sapo / Nobi.pro:
    - **Thông tin đăng ký**: Họ tên, Email, Số điện thoại, Mật khẩu, và **Tên cửa hàng (Shop Name)** (ví dụ: *"Thời Trang Nam Sang Huỳnh"*).
  - **Backend xử lý**:
    - Tạo endpoint public `POST /api/auth/register-shop` (không yêu cầu token).
    - Tự động gán quyền `Role.ADMIN` cho tài khoản này (Chủ cửa hàng).
    - Lưu `shopName` vào model `User`.
    - Sau khi đăng ký thành công, tự động cấp JWT token để user đăng nhập ngay lập tức (**Auto-login**), điều hướng thẳng tới `/dashboard`.
  - **Frontend UX**:
    - Trang `/login` có liên kết: *"Chưa có tài khoản gian hàng? Đăng ký dùng thử ngay"*.
    - Trang `/register` có thiết kế sạch sẽ, chuyên nghiệp, hỗ trợ nút quay về Đăng nhập.
- **Tiêu chí nghiệm thu**: Điền form đăng ký shop mới ➔ Bấm "Đăng ký" ➔ Tự động chuyển vào Dashboard với tên shop hiển thị ở góc trên và Sidebar.

---

### 6. Thanh tiến trình Onboarding Wizard 4 bước ("Thiết lập Cửa hàng Mới")
- **Tập tin liên quan**:
  - `frontend/src/features/dashboard/components/OnboardingWizardCard.tsx`
  - `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- **Mục tiêu & Nghiệp vụ**:
  - Mô phỏng thanh chỉ dẫn thiết lập cửa hàng kinh điển trên Sapo Omnichannel và Nobi.pro:
  - Khi Chủ shop (`ADMIN`) đăng nhập, nếu cửa hàng mới khởi tạo hoặc chưa hoàn thiện cấu hình, hệ thống hiển thị **Thanh tiến trình Onboarding (Progress Bar)**:
    - 🔗 **Bước 1: Kết nối Fanpage Facebook**: Kiểm tra xem shop đã có `fbPageId` chưa. Nếu chưa ➔ nút "Kết nối ngay" (Mở modal Facebook Connect).
    - 📦 **Bước 2: Thêm sản phẩm đầu tiên vào kho**: Kiểm tra xem kho đã có sản phẩm chưa. Nếu chưa ➔ nút "Tạo sản phẩm" (Mở modal tạo sản phẩm).
    - 👥 **Bước 3: Cấp tài khoản Nhân viên tư vấn**: Nút "Thêm nhân viên" (Mở modal cấp tài khoản `STAFF` cho nhân viên trực chat).
    - ⚡ **Bước 4: Thử nghiệm luồng Chốt đơn 1-Click**: Nút "Thử nghiệm ngay" ➔ Dẫn vào trang Chat để xem luồng trích xuất AI Parser và tạo mã PayOS VietQR.
  - Hiển thị tỷ lệ hoàn thành trực quan (ví dụ: `Đã hoàn thành 2/4 bước (50%)`).
  - Khi hoàn thành 4/4 bước, hiển thị huy hiệu *"Cửa hàng đã sẵn sàng vận hành đa kênh"* và cho phép thu gọn/ẩn thanh Onboarding.
- **Tiêu chí nghiệm thu**: Chủ shop mới tạo thấy thanh Onboarding 0%; làm xong từng bước thì thanh tiến trình tăng dần lên 25%, 50%, 75%, 100%.

---

### 7. Phân hệ Quản lý & Cấp tài khoản Nhân viên dành cho Chủ shop (`ADMIN`)
- **Tập tin liên quan**:
  - Backend: `src/modules/auth/auth.routes.ts`, `src/modules/auth/auth.controller.ts`
  - Frontend: `frontend/src/features/admin/pages/StaffManagementPage.tsx` (hoặc Modal trong Cài đặt)
- **Mục tiêu & Nghiệp vụ**:
  - Cho phép Chủ shop (`ADMIN`) tự do tạo tài khoản nhân viên vận hành (`STAFF`) của riêng mình:
    - Nhập Tên nhân viên, Email, Mật khẩu ban đầu.
    - Tài khoản tạo ra tự động kế thừa `shopName` của Chủ shop và mang vai trò `STAFF`.
  - Phân quyền rõ ràng:
    - Chủ shop xem được danh sách nhân viên của shop mình.
    - Nhân viên (`STAFF`) khi đăng nhập vào hệ thống: chỉ truy cập được Chat, Đơn hàng, Kho sản phẩm; **bị ẩn toàn bộ báo cáo doanh thu tài chính BI** (`/analytics`).
- **Tiêu chí nghiệm thu**: Chủ shop tạo tài khoản cho nhân viên ➔ Đăng xuất ➔ Đăng nhập bằng tài khoản nhân viên ➔ Menu `/analytics` bị ẩn hoặc chặn 403 đúng chuẩn RBAC.

---

## 🚀 PHẦN III: CÁC HẠNG MỤC NÂNG CẤP KỸ THUẬT HỆ THỐNG (ĐIỂM GIỎI / XUẤT SẮC)

### 8. Đánh chỉ mục (Indexing) cho Cơ sở dữ liệu PostgreSQL
- **Tập tin liên quan**:
  - `prisma/schema.prisma`
- **Nội dung thực hiện**:
  - Thêm các chỉ mục phục vụ truy vấn tốc độ cao cho bảng `Order`, `Message`, `Conversation`, `Notification`:
    ```prisma
    model Order {
      // ... fields
      @@index([customerId])
      @@index([channel, status])
      @@index([createdAt])
    }

    model Message {
      // ... fields
      @@index([conversationId])
      @@index([createdAt])
    }

    model Conversation {
      // ... fields
      @@index([customerId])
      @@index([lastActiveAt])
    }

    model Notification {
      // ... fields
      @@index([isRead, createdAt])
    }
    ```
  - Chạy lệnh cập nhật schema: `npx prisma db push`.
- **Ý nghĩa khi bảo vệ**: Giải thích trước Hội đồng về giải pháp tối ưu hóa hiệu năng khi dữ liệu mở rộng hàng chục nghìn đơn hàng.

---

### 9. Tối ưu Bundle Frontend & Code-Splitting (Giảm từ 856 kB xuống < 200 kB)
- **Tập tin liên quan**:
  - `frontend/src/core/router/AppRouter.tsx`
- **Nội dung thực hiện**:
  - Sử dụng `React.lazy()` và `Suspense` cho các trang thứ cấp:
    ```typescript
    const DashboardPage = React.lazy(() => import('../../features/dashboard/pages/DashboardPage'));
    const AnalyticsPage = React.lazy(() => import('../../features/analytics/pages/AnalyticsPage'));
    const ChatPage = React.lazy(() => import('../../features/chat/pages/ChatPage'));
    const OrderListPage = React.lazy(() => import('../../features/order/pages/OrderListPage'));
    const ProductListPage = React.lazy(() => import('../../features/product/pages/ProductListPage'));
    const CustomerListPage = React.lazy(() => import('../../features/customer/pages/CustomerListPage'));
    ```
- **Tiêu chí nghiệm thu**: Chạy `npm run build` không còn cảnh báo vàng `chunk larger than 500 kB`, thời gian First Contentful Paint (FCP) cải thiện rõ rệt.

---

### 10. Bổ sung tính năng Xuất báo cáo Đơn hàng & Doanh thu ra Excel / CSV
- **Tập tin liên quan**:
  - `frontend/src/features/order/pages/OrderListPage.tsx`
  - `frontend/src/features/analytics/pages/AnalyticsPage.tsx`
- **Nội dung thực hiện**:
  - Thêm nút bấm **"Xuất báo cáo CSV / Excel"** tải dữ liệu đơn hàng (Mã đơn, Kênh bán, Khách hàng, Tổng tiền, Trạng thái, Ngày tạo) chuẩn định dạng UTF-8 có BOM (mở trực tiếp bằng Microsoft Excel trên Windows không bị lỗi font Tiếng Việt).
- **Ý nghĩa khi bảo vệ**: Tăng tính thực tế cho doanh nghiệp, chứng minh hệ thống có thể kết nối với quy trình kế toán ngoài đời thực.

---

### 11. Gia cố bảo mật Backend API (Security Hardening)
- **Tập tin liên quan**:
  - `src/app.ts`
- **Nội dung thực hiện**:
  - Bổ sung middleware `helmet` để thiết lập HTTP Security Headers chống tấn công XSS, Clickjacking, MIME sniffing.
  - Thêm cấu hình CORS an toàn theo biến môi trường.
- **Tiêu chí nghiệm thu**: Kiểm tra Header phản hồi có đầy đủ `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`.

---

## 📅 LỘ TRÌNH THỰC HIỆN THEO GIAI ĐOẠN

```mermaid
flowchart TD
    subgraph G1 ["Giai đoạn 1: Sửa lỗi cốt lõi (1 - 2 giờ)"]
        B["1. Fallback GHN District/Ward"]
        C["2. Tạo Order từ Shopee Webhook"]
        D["3. Fallback Redis Offline"]
        E["4. Siết điều kiện PayOS Webhook"]
    end

    subgraph G2 ["Giai đoạn 2: SaaS Onboarding (1.5 - 2 giờ)"]
        F["5. Trang Đăng ký Mở /register"]
        G["6. Onboarding Wizard 4 bước"]
        H["7. Quản lý Nhân viên Shop"]
    end

    subgraph G3 ["Giai đoạn 3: Nâng cấp kỹ thuật (1 giờ)"]
        I["8. Prisma Database Indexes"]
        J["9. React Lazy Code-Splitting"]
        K["10. Xuất CSV / Excel Đơn hàng"]
        L["11. Helmet Security Headers"]
    end

    subgraph G4 ["Giai đoạn 4: Nghiệm thu & Bảo vệ"]
        M["Chạy Smoke Test luồng 6 bước"]
        N["Tập dượt Kịch bản bảo vệ DEMO_SCRIPT.md"]
    end

    G1 --> G2 --> G3 --> G4
```

---

## 🎓 KỊCH BẢN TRẢ LỜI HỘI ĐỒNG VỀ MÔ HÌNH ĐĂNG KÝ / SAAS

Khi Thầy Cô Hội đồng hỏi:  
> *"Hệ thống của em về mặt Đăng ký / Đăng nhập và Quản lý cửa hàng có điểm gì giống và khác so với Sapo hay Nobi.pro?"*

**Hướng trả lời chuẩn chuyên gia**:
> *"Dạ thưa Thầy Cô, hệ thống OmniHub được nghiên cứu và thiết kế dựa trên quy trình vận hành thực tế của các nền tảng bán hàng đa kênh hàng đầu như Sapo và Nobi.pro:
> 1. **Về quy trình Đăng ký**: Hệ thống hỗ trợ mô hình **SaaS Self-Onboarding**, cho phép bất kỳ Chủ cửa hàng nào cũng có thể tự đăng ký tài khoản trực tuyến, thiết lập Tên gian hàng và tự động đăng nhập.
> 2. **Về Onboarding**: Tương tự như Sapo, ngay khi tạo shop thành công, hệ thống cung cấp thanh chỉ dẫn **Onboarding Wizard 4 bước** giúp Chủ shop từng bước kết nối Fanpage Facebook qua OAuth, nạp sản phẩm vào kho, phân quyền cho nhân viên trực chat (`STAFF`) và trải nghiệm luồng tạo mã VietQR.
> 3. **Về Phân quyền & Vận hành**: Hệ thống áp dụng mô hình phân quyền chặt chẽ theo vai trò (RBAC): Chủ shop toàn quyền quản lý kho, tài chính và nhân sự; trong khi Nhân viên bán hàng chỉ được cấp quyền tư vấn chat và lên đơn, hoàn toàn bị chặn truy cập vào báo cáo doanh thu nhạy cảm.
> Nhờ kiến trúc này, hệ thống vừa đáp ứng linh hoạt cho nhiều cửa hàng tham gia, vừa đảm bảo tính bảo mật và vận hành khép kín cho doanh nghiệp."*

---

## ✅ CHECKLIST NGHIỆM THU TỔNG THỂ

### Nhóm 1: Sửa chữa lỗi cốt lõi (Đã hoàn thành 100%)
- [x] **Task 1**: Đơn hàng tạo từ Chat sau khi thanh toán PayOS tự động sinh được mã vận đơn GHN mà không bị báo lỗi thiếu District/Ward.
- [x] **Task 2**: Shopee webhook lưu được đơn hàng kênh SHOPEE vào Database và hiển thị lên trang `/orders`.
- [x] **Task 3**: Ngắt Redis không làm chết Webhook tiếp nhận tin nhắn Facebook (Tích hợp Fallback in-process).
- [x] **Task 4**: PayOS webhook không xác nhận nhầm các đơn có mã lỗi khác `00`.

### Nhóm 2: SaaS Onboarding (Sapo / Nobi.pro) (Đã hoàn thành 100%)
- [x] **Task 5**: Có trang `/register` trên web, người dùng mới đăng ký được Tên Shop + Email + Mật khẩu và tự động đăng nhập vào Dashboard.
- [x] **Task 6**: Dashboard hiển thị Onboarding Wizard Card với 4 bước trực quan, tự động cập nhật tiến độ %.
- [x] **Task 7**: Chủ shop (`ADMIN`) có giao diện quản lý và cấp tài khoản cho nhân viên bán hàng (`STAFF`).

### Nhóm 3: Nâng cấp kỹ thuật & Hiệu năng (Đã hoàn thành 100%)
- [x] **Task 8**: `schema.prisma` có đầy đủ các `@@index` và cập nhật thành công (Prisma Client đã re-generate).
- [x] **Task 9**: `npm run build` ở thư mục `frontend` chia nhỏ chunk tối ưu (initial bundle giảm từ 880 kB xuống 57 kB, không còn cảnh báo vàng).
- [x] **Task 10**: Nút xuất CSV trên trang Đơn hàng và Thống kê Doanh thu tải được file `.csv` có UTF-8 BOM (`\uFEFF`) mở bằng Excel hiển thị chuẩn tiếng Việt.
- [x] **Task 11**: Backend tích hợp Enterprise Security Headers middleware bảo mật chống XSS, Clickjacking, MIME sniffing.
- [x] **Task 12**: Kiểm tra kịch bản trình bày theo file `DEMO_SCRIPT.md` đạt thời lượng 5 - 6 phút.
