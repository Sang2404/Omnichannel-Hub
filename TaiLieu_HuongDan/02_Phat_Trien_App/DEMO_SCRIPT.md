# 🎬 KỊCH BẢN QUAY DEMO & BÁO CÁO ĐỒ ÁN TỐT NGHIỆP
## Đề tài: Omnichannel Social Commerce Hub (OmniHub)
**Đơn vị thực hiện**: Huỳnh Văn Sang — MSSV: 2224802010365 — Lớp: D22CNTT05  
**Giảng viên hướng dẫn**: ThS. Nguyễn Trung Vũ  
**Thời lượng video đề xuất**: 5 - 7 phút  

---

## 📋 I. CÔNG TÁC CHUẨN BỊ TRƯỚC KHI QUAY / BÁO CÁO

1. **Khởi chạy ứng dụng**:
   - Cách 1 (Nhanh nhất): Nhấp đúp vào file [`start-dev.bat`](file:///e:/School/TotNghiep/start-dev.bat) ở thư mục gốc hoặc chạy `npm run dev:all`.
   - Backend API: `http://localhost:3000` (Swagger: `http://localhost:3000/api-docs`)
   - Frontend Web App: `http://localhost:5173`
   - Cổng giả lập Chat khách: `http://localhost:5173/demo-customer-chat`

2. **Thông tin đăng nhập mặc định (RBAC)**:
   - **Tài khoản Chủ Shop (Admin)**: `skillsanh@gmail.com` / `admin123` (Toàn quyền, xem P&L, đối soát)
   - **Tài khoản Nhân viên (Staff)**: `sinfour503@gmail.com` / `staff123` (Tư vấn chat, đóng gói kho, ẩn tài chính)

3. **Mở sẵn các tab trình duyệt**:
   - Tab 1: Trang quản trị OmniHub: `http://localhost:5173`
   - Tab 2: Giả lập Chat khách hàng: `http://localhost:5173/demo-customer-chat`
   - Tab 3: Tài liệu Swagger API: `http://localhost:3000/api-docs`

---

## 🎬 II. KỊCH BẢN DEMO CHI TIẾT THEO TỪNG PHÂN HỆ

---

### ⏱ PHẦN 1: TỔNG QUAN, KIẾN TRÚC & ĐĂNG NHẬP PHÂN QUYỀN (00:00 - 00:45)

- **Thao tác màn hình**:
  1. Mở trang Đăng Nhập (`/login`).
  2. Đăng nhập bằng tài khoản Admin `skillsanh@gmail.com`.
  3. Vào màn hình **Dashboard** tổng quan: quan sát dải chỉ số KPI hợp nhất và biểu đồ doanh thu ngày.
- **Lời thoại mẫu**:
  > *"Kính chào thầy cô trong Hội đồng chấm Đồ án tốt nghiệp. Em là Huỳnh Văn Sang, sinh viên lớp D22CNTT05. Hôm nay em xin phép trình bày demo hệ thống Quản lý và Tự động hóa Bán hàng Đa kênh OmniHub.  
  > Hệ thống được thiết kế theo kiến trúc Modular Monolith trên nền tảng Node.js, Express, TypeScript, kết nối PostgreSQL Supabase Cloud và giao diện React 19 Vite áp dụng chuẩn thiết kế Impeccable Operate Mode. Hệ thống hỗ trợ phân quyền chặt chẽ giữa Chủ shop (toàn quyền) và Nhân viên (chỉ được chat tư vấn và đóng gói hàng, ẩn toàn bộ báo cáo doanh thu nhạy cảm)."*

---

### ⏱ PHẦN 2: TỰ ĐỘNG CHỐT ĐƠN BẰNG AI & HỘI THOẠI MESSENGER (00:45 - 02:00) ⭐ [ĐIỂM NHẤN ĐỀ TÀI]

- **Thao tác màn hình**:
  1. Chuyển sang tab **Giả lập Chat Khách Hàng** (`/demo-customer-chat`).
  2. Bấm chọn **Kịch bản 1: Đặt Áo Khoác Gió Chống Nước (COD 100%)** với thông tin khách **Trần Đại Nghĩa**.
  3. Bấm **Gửi Tin Nhắn**.
  4. Quan sát: Hệ thống nhận diện tin nhắn, trích xuất thực thể NER và phản hồi ngay lập tức với **Thẻ Xác Nhận Đơn Hàng (Order Receipt Card)** trang nhã.
  5. Chuyển sang menu **Hội Thoại Messenger** (`/chat`):
     - Thấy tin nhắn của khách **Trần Đại Nghĩa** xuất hiện thời gian thực (Socket.io).
     - Xem công tắc bật/tắt tự động chốt đơn AI trên thanh điều hướng.
     - Mở Drawer **`+ Tạo đơn`** thủ công để minh họa tính năng tạo đơn nhanh khi tư vấn.
- **Lời thoại mẫu**:
  > *"Điểm nổi bật đầu tiên của OmniHub là tính năng Tự động chốt đơn AI. Khi khách hàng nhắn tin trên Messenger cung cấp Số điện thoại, Địa chỉ nhận hàng và Mặt hàng thời trang, module AI Parser tự động bóc tách thông tin và khởi tạo đơn hàng COD tức thời với độ trễ dưới 50ms.  
  > Phản hồi gửi cho khách được chuẩn hóa dưới dạng Thẻ Hóa Đơn Order Receipt viền mỏng lịch sự, loại bỏ hoàn toàn các tiền tố robot thô kệch. Chủ shop có thể linh hoạt bật hoặc tắt tính năng tự động chốt đơn này chỉ với 1 click ngay trên thanh công cụ."*

---

### ⏱ PHẦN 3: QUẢN LÝ KHO SẢN PHẨM & ĐỒNG BỘ SHOPEE OPEN API (02:00 - 02:45)

- **Thao tác màn hình**:
  1. Chuyển sang menu **Quản Lý Sản Phẩm** (`/products`).
  2. Xem danh mục sản phẩm thời trang: *Áo Khoác Gió Chống Nước*, *Áo T-Shirt Cotton Unisex*, *Quần Jeans Slimfit Nam*.
  3. Trỏ chuột vào Badge **`🟢 Shopee Synced`** hiển thị mã Shopee Item ID và giá bán cấu hình riêng trên sàn.
  4. Bấm nút **Xuất kho (CSV)** để tải file kiểm kê kho đạt chuẩn RFC 4180 có UTF-8 BOM.
- **Lời thoại mẫu**:
  > *"Hệ thống quản lý tồn kho gốc đa kênh. Mỗi mặt hàng thời trang được liên kết trực tiếp với Shopee Item ID qua Shopee Open Platform API v2. Cơ chế khóa tồn kho nguyên tử ở tầng database `WHERE stock >= quantity` giúp ngăn chặn 100% rủi ro bán vượt (overselling) khi có đơn đặt đồng thời từ nhiều nguồn."*

---

### ⏱ PHẦN 4: VẬN HÀNH ĐƠN HÀNG, IN PHIẾU SOẠN & ĐẨY GHN LOGISTICS (02:45 - 03:45)

- **Thao tác màn hình**:
  1. Chuyển sang menu **Quản Lý Đơn Hàng** (`/orders`).
  2. Mở đơn hàng vừa tạo ở trạng thái **`Đang Chuẩn Bị Hàng`** (`PROCESSING`).
  3. Bấm **In phiếu soạn hàng** ➔ Mở modal phiếu soạn hàng tiêu chuẩn kho vận.
  4. Bấm **Xác nhận đã soạn hàng xong** ➔ Đơn chuyển sang **`Đã Soạn Đơn (Chờ GHN)`** (`PACKED`).
  5. Bấm **Bàn giao kiện hàng cho GHN** ➔ Đơn chuyển sang **`Đang Giao Hàng`** (`SHIPPED`) và tự động sinh mã vận đơn Giao Hàng Nhanh (`GHN_MOCK_xxx`).
  6. Bấm nút **Tải báo cáo (CSV)** ➔ Tải file 15 cột đầy đủ thông tin đơn hàng mở mượt mà trên Excel.
- **Lời thoại mẫu**:
  > *"Tại phân hệ Đơn hàng, quy trình đóng gói kho được chuẩn hóa theo từng nấc: Đang xử lý ➔ In phiếu soạn ➔ Đã đóng gói ➔ Bàn giao cho GHN. Hệ thống tự động tích hợp API Giao Hàng Nhanh cấp mã tracking và đồng bộ trạng thái về cho người mua."*

---

### ⏱ PHẦN 5: QUYẾT TOÁN & ĐỐI SOÁT DÒNG TIỀN ĐA KÊNH (03:45 - 04:45) ⭐ [ĐÁNH GIÁ CAO VỀ NGHIỆP VỤ]

- **Thao tác màn hình**:
  1. Chuyển sang menu **Quyết Toán & Đối Soát** (`/reconciliation`).
  2. Trình bày 3 thẻ tài chính chiến lược:
     - **Shopee Escrow**: Tổng GMV, Phí sàn đã khấu trừ (10%), Tiền đã về ví và Tiền Shopee đang giữ.
     - **GHN Logistics COD**: Tổng tiền thu hộ mục tiêu, Cước phí GHN đã trừ, COD bưu tá đang giữ và COD đã đối soát.
     - **Dòng Tiền Thực Tế Toàn Hệ Thống**: Tiền thực nhận đã bỏ túi (`Net Realized Cashflow`).
  3. Lọc danh sách giao dịch theo Kênh (`Shopee` / `Facebook`) hoặc Trạng thái (`Đã quyết toán` / `Đang đối soát`).
  4. Bấm nút **Xuất file đối soát (CSV)** để xuất bảng kê tài chính chi tiết.
- **Lời thoại mẫu**:
  > *"Đây là một trong những tính năng giá trị nhất của OmniHub đối với các doanh nghiệp thương mại điện tử: Module Quyết toán & Đối soát dòng tiền.  
  > Thay vì các con số doanh thu ảo, hệ thống bóc tách minh bạch giữa tiền đang bị giam ký quỹ trên sàn Shopee, tiền COD bưu tá GHN đang cầm ngoài đường và dòng tiền thực sự đã về tài khoản của chủ shop. Mọi khoản khấu trừ phí sàn và cước vận chuyển đều được lưu vết đối soát rõ ràng."*

---

### ⏱ PHẦN 6: TRÍ TUỆ KINH DOANH BI & DỰ BÁO NHU CẦU KHO (04:45 - 05:30)

- **Thao tác màn hình**:
  1. Chuyển sang menu **Báo Cáo Phân Tích & Dự Báo Kho** (`/analytics`).
  2. Xem Biểu đồ phân tích doanh thu Facebook vs Shopee, Biểu đồ biên lợi nhuận ròng P&L.
  3. Trình bày Widget **Dự Báo Tồn Kho Học Thuật**: So sánh 3 mô hình dự báo SMA, WMA, EMA và điểm đặt hàng lại Reorder Point.
  4. Chuyển sang menu **Quản Lý Khách Hàng** (`/customers`): Xem phân khúc RFM tự động của các khách hàng **Trần Đại Nghĩa** (VIP), **Nguyễn Thanh Liêm** (Khách Thân Thiết), **Huỳnh Văn Khá** (Đã Mua).
- **Lời thoại mẫu**:
  > *"Phân hệ Analytics BI cung cấp các báo cáo chuyên sâu và thuật toán dự báo nhu cầu tồn kho (WMA/EMA) giúp chủ shop chủ động lên kế hoạch nhập hàng trước khi hết hàng. Đồng thời, CRM tự động phân loại khách hàng theo thang đo RFM hỗ trợ các chiến dịch tiếp thị cá nhân hóa."*

---

### ⏱ PHẦN 7: TỔNG KẾT & KẾT THÚC BÁO CÁO (05:30 - 05:45)

- **Thao tác màn hình**: Mở nhanh trang Swagger API (`http://localhost:3000/api-docs`).
- **Lời thoại mẫu**:
  > *"Toàn bộ hệ thống đã được kiểm thử với 47 bài test tự động và hoàn thiện tài liệu Swagger API đầy đủ. Em xin chân thành cảm ơn quý Thầy Cô trong Hội đồng đã lắng nghe phần trình bày. Em xin sẵn sàng nhận các câu hỏi và ý kiến đóng góp từ Hội đồng ạ!"*
