# KỊCH BẢN KIỂM THỬ TOÀN BỘ TÍNH NĂNG TRÊN TRÌNH DUYỆT (TRƯỚC HỘI ĐỒNG)

Tài liệu này dùng để kiểm tra **100% tính năng cũ và mới** của hệ thống **OmniHub** trên trình duyệt theo từng vai trò người dùng (`SUPER_ADMIN`, `ADMIN`, `STAFF`, và Khách hàng mô phỏng), đảm bảo vận hành khép kín không lỗi trước khi bảo vệ đồ án.

---

## 0. Chuẩn bị trước khi test (Bắt buộc)

1. **Khởi động Database Supabase:** Đảm bảo dự án Supabase đang ở trạng thái **Active** (nếu bị Paused do lâu ngày không dùng, vào Supabase Dashboard bấm **Restore project**).
2. **Khởi chạy toàn bộ hệ thống:** Nhấp đúp `start-dev.bat` (hoặc chạy `npm run dev:all` trong terminal).
   - Hệ thống sẽ tự động chạy `scripts/migrate-omnihub-v2.js` để đồng bộ schema v2 + biến thể Size/Màu + hội thoại mẫu.
   - Chờ đến khi thấy Backend (`http://localhost:3000`) và Frontend (`http://localhost:5173`) sẵn sàng.
3. **Mở trình duyệt:** Truy cập `http://localhost:5173/login` (nên mở thêm 1 tab ẩn danh hoặc tab riêng để test song song vai trò `STAFF` / `Customer Simulator`).

### Danh sách tài khoản kiểm thử (theo `prisma/seed.ts`)
| Vai trò | Email | Mật khẩu | Phạm vi quyền hạn |
| :--- | :--- | :--- | :--- |
| **SUPER_ADMIN** (Quản trị SaaS) | `admin@omnichannel.vn` | `admin123` | Chỉ truy cập `/platform` (Quản trị gian hàng, user, health) |
| **ADMIN** (Chủ shop) | `skillsanh@gmail.com` | `admin123` | Toàn quyền vận hành shop + Báo cáo tài chính + Đối soát + Nhân viên |
| **STAFF** (Nhân viên) | `sinfour503@gmail.com` | `staff123` | Chat đa kênh, Đơn hàng, Xem kho & Thẻ kho, Khách hàng (Bị ẩn tài chính/đối soát & không được xóa/sửa SP) |

---

## PHẦN 1: KIỂM THỬ VAI TRÒ `SUPER_ADMIN` (QUẢN TRỊ NỀN TẢNG SAAS)

1. Đăng nhập tại `/login` bằng `admin@omnichannel.vn` / `admin123`.
2. **Kiểm tra điều hướng & phân quyền:**
   - Hệ thống tự chuyển vào `/platform`.
   - Sidebar chỉ hiển thị menu **Quản trị nền tảng**.
   - Thử gõ tay URL `/analytics` hoặc `/reconciliation` -> **Kỳ vọng:** Bị chặn / chuyển hướng về `/platform` (không lộ dữ liệu tài chính của shop).
3. **Kiểm tra các tab trên `/platform`:**
   - Tab **Gian hàng (Shops)**: Hiển thị danh sách gian hàng đang hoạt động.
   - Tab **Người dùng (Users)**: Hiển thị danh sách user (`ADMIN`, `STAFF`, `SUPER_ADMIN`), thử đổi role hoặc kiểm tra hiển thị badge.
   - Tab **Trạng thái hệ thống (Health)**: Kiểm tra các service hiển thị trạng thái hoạt động.
4. **Đăng xuất** khỏi `SUPER_ADMIN`.

---

## PHẦN 2: KIỂM THỬ VAI TRÒ `ADMIN` (CHỦ SHOP — TOÀN QUYỀN)

Đăng nhập bằng `skillsanh@gmail.com` / `admin123`. Hệ thống tự chuyển vào `/dashboard`.

### 2.1. Tổng quan (`/dashboard`) & Thanh công cụ chung
- Kiểm tra 4 thẻ KPI (Doanh thu, Lợi nhuận ròng, Đơn hàng, Khách mới) và biểu đồ xu hướng doanh thu.
- Thử đổi bộ lọc thời gian (`Hôm nay`, `7 ngày`, `30 ngày`, `90 ngày`) -> Số liệu & biểu đồ cập nhật mượt, không crash.
- Nhấn **Ctrl + K** (hoặc thanh tìm kiếm trên Header) -> Mở **Command Palette**, gõ tên trang/đơn hàng để nhảy nhanh.
- Nhấn **Chuông thông báo** trên Header -> Xem danh sách thông báo real-time, thử bấm "Đánh dấu đã đọc".

### 2.2. Quản lý Sản phẩm, Biến thể Size/Màu, Giá vốn & Thẻ kho (`/products`) — *Tính năng mới + cũ*
1. **Kiểm tra hiển thị danh sách:**
   - Mỗi sản phẩm hiển thị: Ảnh thumbnail, Tên, SKU, Giá bán, **Giá vốn & % lãi gộp** (chỉ `ADMIN` thấy), và các badge biến thể Size/Màu (`M`, `L`, `XL` kèm số tồn từng loại).
   - Thử các tab lọc: `Tất cả`, `Còn hàng`, `Sắp hết hàng (<=5)`, `Hết hàng (0)` và ô tìm kiếm theo SKU/Tên.
2. **Tạo / Sửa sản phẩm có biến thể:**
   - Bấm **+ Thêm Sản Phẩm Mới** (hoặc icon **Sửa** trên 1 sản phẩm).
   - Nhập **URL Ảnh sản phẩm** -> Kiểm tra khung preview ảnh.
   - Nhập **Giá bán** & **Giá vốn** -> Kiểm tra badge `Lãi gộp X%` tự tính.
   - Bấm **+ Thêm Size / Màu**, thêm 2 biến thể (ví dụ Size `M` tồn `10`, Size `L` tồn `15`) -> **Tổng Tồn Kho** tự cộng thành `25`.
   - Bật **Liên kết Shopee** (nếu cần), bấm **Lưu Sản Phẩm** -> Danh sách cập nhật ngay, không lỗi.
3. **Thẻ kho & Nhập/Kiểm kê nhanh (`StockHistoryDrawer`):**
   - Bấm nút **Thẻ kho** trên 1 sản phẩm.
   - Chọn **Nhập thêm hàng (+)**, chọn 1 biến thể Size/Màu, nhập số lượng `5`, ghi chú `"Nhập bổ sung hàng"` -> Bấm **Ghi nhận biến động tồn kho**.
   - **Kỳ vọng:** Tổng tồn kho tăng thêm `5`, nhật ký bên dưới hiện dòng `Nhập hàng vào kho (+5)` kèm tên biến thể và thời gian thực.
4. **Xuất CSV Kho:** Bấm **Xuất kho (CSV)** -> File tải về mở bằng Excel không lỗi font tiếng Việt, có đầy đủ cột Giá vốn & Phân loại Size/Màu.

### 2.3. Hộp thư Đa kênh Hợp nhất (`/chat`) & Cổng Giả lập (`/demo-customer-chat`) — *Tính năng mới + cũ*
1. **Mở Cổng Giả lập Đa kênh:** Bấm icon điện thoại trên Header của `/chat` (hoặc mở tab mới `http://localhost:5173/demo-customer-chat`).
2. **Test Luồng 1 — FB Messenger (AI Chốt đơn tự động COD):**
   - Đảm bảo công tắc **AI Tự Chốt Đơn: ĐANG BẬT**.
   - Trên `/demo-customer-chat`, chọn kênh **FB Messenger**, bấm **Gửi ngay** ở kịch bản 1 (*Trần Đại Nghĩa đặt 1 Áo Khoác Gió, SĐT `0988776655`, địa chỉ Hà Nội*).
   - **Kỳ vọng:** Bot tự động trả lời xác nhận đơn `#ORD-...`, hiện badge xanh `Đã tự động tạo đơn`. Quay lại tab `/chat`, hội thoại tự cập nhật real-time, chuông thông báo nhảy số.
3. **Test Luồng 2 — FB Livestream / Comment & Ẩn SĐT chống cướp khách:**
   - Trên `/demo-customer-chat`, chọn kênh **FB Livestream / Comment**, gửi kịch bản 2 (*Huỳnh Văn Khá bình luận chốt đơn có chứa SĐT `0933888999`*).
   - Trên `/chat`, lọc tab **Live/Cmt** -> Bấm vào hội thoại vừa tới.
   - **Kỳ vọng:** Hiện banner đỏ cảnh báo *"Phát hiện SĐT khách hàng trên bình luận công khai!"* và nút **Ẩn ngay SĐT**.
   - Bấm **Ẩn ngay SĐT** -> Quay lại tab `/demo-customer-chat`, bình luận lập tức hiện trạng thái *"Bình luận này đã được Shop ẩn công khai để bảo vệ SĐT khách hàng"*.
   - Bấm **Trả lời comment** -> Ô nhập liệu tự điền mẫu phản hồi.
4. **Test Luồng 3 — Shopee Chat & Gửi Thẻ Sản Phẩm (`PRODUCT_CARD`):**
   - Trên `/demo-customer-chat`, chọn kênh **Shopee Chat**, gửi kịch bản 4 (*Nguyễn Thanh Liêm hỏi mẫu Quần Jeans*).
   - Trên `/chat`, chọn hội thoại `SHOPEE` -> Bấm nút **Gửi SP** ở thanh công cụ dưới khung chat -> Chọn 1 sản phẩm.
   - **Kỳ vọng:** Bong bóng chat hiển thị thẻ sản phẩm đẹp (ảnh, SKU, giá, tồn kho) trên cả `/chat` và `/demo-customer-chat`.
5. **Test Bộ lọc & Tạo đơn nhanh có Biến thể:**
   - Thử lọc **Chưa đọc**, **Chưa lên đơn**, và gõ tìm tên/SĐT.
   - Đổi tag khách hàng (`VIP`, `Khách thân thiết`, `Khách đã mua`...) trên Header khung chat -> Reload trang kiểm tra tag vẫn được lưu bền vững.
   - Bấm **+ Tạo đơn** (`QuickOrderDrawer`) -> Chọn sản phẩm, chọn **Size/Màu**, chọn **Chuyển khoản QR** -> Bấm **Tạo đơn & Gửi VietQR** -> Mã QR hiển thị ngay trong khung chat.

### 2.4. Vận hành Đơn hàng Khép kín (`/orders`) — *Tính năng mới + cũ*
1. **Tạo đơn hàng mới trực tiếp tại `/orders`:**
   - Bấm **+ Tạo đơn mới** -> Chọn khách có sẵn (hoặc nhập khách mới), thêm 2 dòng sản phẩm khác nhau, chọn Size/Màu, chọn `COD`, bấm **Xác Nhận Tạo Đơn**.
   - **Kỳ vọng:** Đơn mới xuất hiện ở trạng thái `Đang Chuẩn Bị (PROCESSING)`, tồn kho sản phẩm/biến thể tự động trừ.
2. **Test vòng đời Soạn đơn -> In phiếu -> Giao GHN -> Hoàn thành:**
   - Trên đơn `PROCESSING`, bấm **Soạn đơn** -> Đơn chuyển sang `Đã Soạn Đơn (PACKED)` và sinh mã vận đơn `GHN_...`.
   - Bấm icon **Phiếu soạn** (`PackingSlipModal`) -> Kiểm tra hiển thị đầy đủ thông tin người nhận, SKU, nút In.
   - Bấm **Giao GHN** -> Đơn chuyển sang `Đang Giao GHN (SHIPPED)`.
   - Bấm **Đã giao** (Giả lập giao thành công) -> Đơn chuyển sang `Giao Thành Công (COMPLETED)`.
3. **Test Giả lập Bom hàng / Hoàn kho (`RETURNED`):**
   - Lấy 1 đơn khác đang ở trạng thái `SHIPPED`, bấm **Hoàn kho** -> Xác nhận.
   - **Kỳ vọng:** Đơn chuyển sang `Hoàn Hàng / Bom (RETURNED)`. Vào lại `/products` -> Mở **Thẻ kho** của sản phẩm trong đơn đó -> Thấy dòng `Hoàn kho đơn bom/trả (+SL)` và tồn kho đã được cộng lại chính xác.
4. **Test Nhắc thanh toán VietQR & Hủy đơn:**
   - Với đơn `Chờ Quét QR (PENDING_PAYMENT)`, bấm **Nhắc QR** -> Vào `/chat` kiểm tra thấy tin nhắn nhắc thanh toán kèm mã VietQR đã gửi cho khách.
   - Bấm icon **Mã QR** (`PayOSQRModal`) -> Kiểm tra hiển thị mã QR & nút mô phỏng thanh toán.
   - Bấm **Chi tiết (Con mắt)** -> Xem `ActivityTimeline` hiển thị đầy đủ các mốc thời gian.
5. **Xuất CSV Đơn hàng:** Bấm **Tải báo cáo (CSV)** -> Kiểm tra file tải về chuẩn tiếng Việt, có đầy đủ biến thể Size/Màu.

### 2.5. Khách hàng (`/customers`), Phân tích BI (`/analytics`) & Đối soát (`/reconciliation`)
1. **Khách hàng (`/customers`):**
   - Kiểm tra hiển thị đủ 3 khách hàng chuẩn (**Trần Đại Nghĩa**, **Nguyễn Thanh Liêm**, **Huỳnh Văn Khá**), phân hạng RFM đúng màu, bấm **Lịch sử** xem đơn hàng, bấm **Xuất CSV**.
2. **Báo cáo & Thống kê (`/analytics`):**
   - Kiểm tra biểu đồ Doanh thu, Hiệu quả kênh (Facebook vs Shopee), Phân tích lợi nhuận ròng (đã tính theo **giá vốn thực `costPrice`**), Top sản phẩm, và Dự báo tồn kho WMA. Bấm **Xuất CSV**.
3. **Đối soát & Quyết toán (`/reconciliation`) — *Tính năng mới + cũ*:**
   - Kiểm tra số liệu tổng quan Shopee Escrow & GHN COD.
   - Chọn checkbox nhiều đơn đang `Đang đối soát`, bấm **Xác nhận đối soát (X đơn)** (đối soát hàng loạt).
   - Bấm **Khớp ví** trên 1 dòng đơn lẻ -> Trạng thái chuyển sang `Đã quyết toán (SETTLED)`.
   - Mở chi tiết 1 đơn -> Bấm **Báo lệch phí** -> Chuyển sang `Lệch phí đối soát (DISCREPANCY)`, lọc theo tab `Lệch phí` để kiểm chứng.
   - Bấm **Xuất file đối soát (CSV)**.

### 2.6. Quản lý Nhân viên (`/dashboard` hoặc Sidebar)
- Trên Sidebar, bấm **Quản lý nhân viên shop** -> Kiểm tra danh sách nhân viên, thử tạo thêm 1 tài khoản nhân viên mới nếu cần.

---

## PHẦN 3: KIỂM THỬ VAI TRÒ `STAFF` (NHÂN VIÊN BÁN HÀNG)

1. **Đăng xuất `ADMIN`**, đăng nhập bằng `sinfour503@gmail.com` / `staff123`.
2. **Kiểm tra ẩn tính năng nhạy cảm (RBAC):**
   - Sidebar **KHÔNG hiển thị** menu `Báo cáo & Thống kê`, `Đối soát & Quyết toán`, và nút `Quản lý nhân viên shop`.
   - Thử truy cập trực tiếp URL `/analytics` hoặc `/reconciliation` -> **Kỳ vọng:** Bị chặn / điều hướng về `/dashboard`, không thể xem doanh thu/lợi nhuận/giá vốn.
3. **Kiểm tra quyền vận hành của Nhân viên:**
   - Vào `/chat`: Nhắn tin, ẩn comment SĐT, gửi thẻ sản phẩm, bấm **Tạo đơn** -> Hoạt động bình thường.
   - Vào `/orders`: Xem đơn, **Soạn đơn**, **In phiếu soạn**, **Giao GHN**, **Tạo đơn mới** -> Hoạt động bình thường.
   - Vào `/products`: Xem danh sách tồn kho, bấm **Thẻ kho** để xem lịch sử & nhập/kiểm kê kho -> **Không hiển thị** cột Giá vốn, nút Thêm/Sửa/Xóa sản phẩm.

---

## Checklist nghiệm thu nhanh trước khi lên hội đồng
- [ ] `npm test` (Backend): 100% Pass.
- [ ] `npm --prefix frontend run build`: 0 lỗi TypeScript/Vite.
- [ ] Supabase đang **Active** và `migrate-omnihub-v2.js` chạy thành công.
- [ ] Không có lỗi Console đỏ hoặc màn hình Error Boundary ở cả 3 vai trò `SUPER_ADMIN`, `ADMIN`, `STAFF`.
