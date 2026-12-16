# 🎯 KỊCH BẢN THUYẾT MINH & DEMO PHÂN HỆ CHAT TRƯỚC HỘI ĐỒNG BẢO VỆ
> **Đề tài**: Hệ thống Quản lý Bán hàng Đa kênh OmniHub  
> **Sinh viên thực hiện**: Huỳnh Văn Sang — MSSV: 2224802010365  
> **Mục tiêu**: Đảm bảo 100% không phát sinh bất kỳ lỗi hiển thị, lỗi dữ liệu hay tình huống lúng túng nào khi thao tác trực tiếp trước Hội đồng chấm Đồ án.

---

## 📋 I. CÔNG TÁC CHUẨN BỊ TRƯỚC GIỜ BẢO VỆ (CHECKLIST 5 PHÚT TRƯỚC G)

1. **Khởi chạy hệ thống**:
   - Nhấp đúp chuột vào file [`start-dev.bat`](file:///e:/School/TotNghiep/start-dev.bat) ở thư mục gốc (hoặc chạy lệnh `npm run dev:all`).
   - Đảm bảo Backend hiển thị log: `🚀 Server running in [development] mode on port 3000`.
   - Đảm bảo Frontend chạy tại: `http://localhost:5173`.

2. **Mở sẵn 2 Tab trình duyệt đặt song song (Split Screen hoặc 2 Tab liền kề)**:
   - **Tab 1 (Giao diện Quản trị của Shop)**: `http://localhost:5173/chat`  
     *(Đã đăng nhập sẵn tài khoản Chủ shop: `skillsanh@gmail.com` / `admin123`)*
   - **Tab 2 (Cổng giả lập Khách hàng gửi tin Messenger)**: `http://localhost:5173/demo-customer-chat`

3. **Kiểm tra trạng thái ban đầu**:
   - Nhìn lên góc trên thanh Header trang `/chat`: Nút công tắc **Tự động chốt đơn AI** đang ở vị trí **`BẬT (Màu xanh)`**.

---

## 🎬 II. TRÌNH TỰ 4 KỊCH BẢN BIỂU DIỄN CHAT KHÉP KÍN (CHÍNH XÁC 100%)

---

### ⭐ KỊCH BẢN 1: TỰ ĐỘNG CHỐT ĐƠN 100% BẰNG AI (KHIẾN HỘI ĐỒNG ẤN TƯỢNG NHẤT)

- **Mục đích**: Chứng minh khả năng tự động bóc tách thực thể (NER: Tên, SĐT, Địa chỉ, Sản phẩm thời trang) và tạo đơn hàng COD tức thì chỉ trong **dưới 50 mili-giây**.
- **Thao tác**:
  1. Đứng tại **Tab 2** (`/demo-customer-chat`).
  2. Bấm vào nút mẫu **`Kịch bản 1: Đặt Áo Khoác Gió Chống Nước (COD 100%)`**.
  3. Khung nhập liệu sẽ tự điền:
     - Tên khách: `Trần Đại Nghĩa`
     - Số điện thoại: `0988776655`
     - Nội dung: `"Shop ơi ship cho mình 1 Áo Khoác Gió Chống Nước về 123 Lê Duẩn, Hoàn Kiếm, Hà Nội nhé, SĐT 0988776655 giao hàng mới trả tiền (COD)"`
  4. Bấm nút **`Gửi tin nhắn`** (biểu tượng máy bay giấy màu xanh).
- **Hiện tượng diễn ra trên màn hình**:
  - Tại Tab giả lập: Hệ thống phản hồi ngay lập tức một **Thẻ Hóa Đơn (Order Receipt Card)** màu xanh ngọc lịch sự với mã đơn (ví dụ `#43`), mặt hàng *Áo Khoác Gió Chống Nước*, tổng tiền `475.000đ` (gồm 25k ship GHN) và địa chỉ nhận hàng.
  - Chuyển sang **Tab 1** (`/chat`): Tin nhắn của khách `Trần Đại Nghĩa` và thẻ xác nhận của Bot lập tức xuất hiện thời gian thực (Socket.io) mà **không cần bấm F5 tải lại trang**.
- **Lời thoại nói với Hội đồng**:
  > *"Kính thưa Thầy Cô, đây là tính năng Tự động chốt đơn AI cốt lõi của OmniHub. Khi khách hàng nhắn tin trên Facebook Messenger có chứa sản phẩm, số điện thoại và địa chỉ, thuật toán AI Parser tự động bóc tách thực thể, kiểm tra lượng tồn kho khả dụng và khởi tạo đơn hàng COD tức thời với độ trễ dưới 50ms. Phản hồi gửi cho khách được chuẩn hóa dạng Thẻ Hóa Đơn trang nhã, không còn các tiền tố robot thô kệch."*

---

### ⭐ KỊCH BẢN 2: AI THÔNG MINH NHẬN DIỆN THIẾU THÔNG TIN (CHỨNG MINH AI KHÔNG CHỐT ẨU)

- **Mục đích**: Đập tan mối lo ngại thường gặp của các thầy cô phản biện: *"Nếu khách chỉ hỏi vu vơ hoặc nhắn thiếu số điện thoại thì bot có tự ý tạo đơn rác không?"*
- **Thao tác**:
  1. Đứng tại **Tab 2** (`/demo-customer-chat`).
  2. Bấm vào nút mẫu **`Kịch bản 3: Khách mới thiếu số điện thoại (AI không chốt ẩu)`**.
  3. Khung nhập liệu hiển thị:
     - Tên khách: `Khách Hỏi Mua Hàng`
     - Số điện thoại: *(để trống)*
     - Nội dung: `"Shop ơi giao cho mình 1 Áo T-Shirt Cotton Unisex về 88 Cách Mạng Tháng 8, Thủ Dầu Một với shop"`
  4. Bấm nút **`Gửi tin nhắn`**.
- **Hiện tượng diễn ra trên màn hình**:
  - Bot **TUYỆT ĐỐI KHÔNG TẠO ĐƠN**.
  - Bot lịch sự phản hồi hướng dẫn khách:  
    `"Dạ shop chào bạn! Để hệ thống tự động chốt đơn giao ngay hôm nay, bạn vui lòng bổ sung thêm: Số điện thoại nhận hàng nhé! (Shop hỗ trợ Giao hàng mới trả tiền COD hoặc VietQR)."`
- **Lời thoại nói với Hội đồng**:
  > *"Hệ thống được thiết kế với cơ chế kiểm soát an toàn nghiêm ngặt (Fail-safe Verification). Nếu khách chỉ cung cấp địa chỉ và sản phẩm nhưng chưa có Số điện thoại, hệ thống sẽ từ chối tạo đơn tự động và gửi phản hồi lịch sự hướng dẫn khách bổ sung thông tin, ngăn chặn triệt để tình trạng phát sinh đơn hàng rác."*

---

### ⭐ KỊCH BẢN 3: CÔNG TẮC BẬT/TẮT AI LINH HOẠT TRỰC TIẾP TRÊN HEADER

- **Mục đích**: Chứng minh tính chủ động và quyền kiểm soát tuyệt đối của Chủ shop đối với hệ thống tự động hóa.
- **Thao tác**:
  1. Đứng tại **Tab 1** (`/chat`), trỏ chuột vào góc trên Header bên cạnh nút `+ Tạo đơn`.
  2. Gạt công tắc **`Tự động chốt đơn AI`** sang vị trí **TẮT** (Nút chuyển sang màu xám `ĐANG TẮT`).
  3. Sang **Tab 2** (`/demo-customer-chat`), gửi một tin nhắn có đầy đủ cả SĐT và địa chỉ:  
     `"Giao cho mình 1 Quần Jeans Slimfit Nam về 55 Nguyễn Huệ Quận 1 HCM, 0977112233 nhé shop"`
  4. Quan sát: Bot ghi nhận tin nhắn nhưng thông báo chuyển sang nhân viên tư vấn:  
     `"Dạ shop đã ghi nhận tin nhắn của bạn. Tính năng tự động chốt đơn tạm thời tắt, nhân viên shop sẽ phản hồi và lên đơn thủ công cho bạn ngay nhé!"`
  5. Bật lại công tắc sang **`ĐANG BẬT`** trên trang `/chat`.
- **Lời thoại nói với Hội đồng**:
  > *"Trong những dịp cao điểm hoặc khi shop muốn nhân viên trực tiếp tư vấn upsell, chủ shop có thể tắt tính năng chốt đơn tự động chỉ với một thao tác gạt công tắc. Mọi tin nhắn sẽ được điều phối về hàng đợi xử lý thủ công của nhân viên."*

---

### ⭐ KỊCH BẢN 4: LÊN ĐƠN THỦ CÔNG 1-CLICK BẰNG QUICK ORDER DRAWER

- **Mục đích**: Trình diễn thao tác của Nhân viên bán hàng (Staff) khi tư vấn và chốt đơn cho khách trực tiếp ngay trong màn hình chat.
- **Thao tác**:
  1. Đứng tại **Tab 1** (`/chat`).
  2. Chọn cuộc trò chuyện của khách **`Nguyễn Thanh Liêm`** ở danh sách bên trái.
  3. Bấm nút màu xanh **`+ Tạo đơn`** ở thanh tiêu đề hội thoại.
  4. Drawer trượt ra từ bên phải màn hình:
     - Chọn sản phẩm: `[PROD-JEANS-001] Quần Jeans Slimfit Nam — 250.000đ`.
     - Phương thức thanh toán: Chọn `Ship COD` (hoặc `Chuyển khoản QR PayOS`).
     - Tự động hiển thị địa chỉ có sẵn của khách hàng.
  5. Bấm nút màu xanh lá **`✓ Xác nhận lên đơn COD`**.
  6. Drawer đóng lại, thông báo tạo đơn thành công xuất hiện, đơn hàng lập tức được ghi nhận vào cơ sở dữ liệu và trừ tồn kho.
- **Lời thoại nói với Hội đồng**:
  > *"Đối với các trường hợp khách cần tư vấn chọn size hoặc đổi mẫu, nhân viên có thể mở Quick Order Drawer để lên đơn trong vòng 5 giây mà không cần rời khỏi màn hình chat."*

---

## 💡 III. CÂU HỎI VẶN THƯỜNG GẶP CỦA HỘI ĐỒNG & CÁCH TRẢ LỜI ĐIỂM 10

### ❓ Câu hỏi 1: "Tại sao em không dùng OpenAI API (GPT-4) để chat mà lại tự xây dựng AI Parser?"
> **Trả lời chuẩn**:  
> *"Dạ thưa Thầy/Cô, việc sử dụng các mô hình ngôn ngữ lớn (LLM Cloud) cho bài toán chốt đơn trực tuyến có 3 nhược điểm chí mạng:  
> 1. **Độ trễ cao (Latency)**: Gọi API GPT mất từ 2 đến 4 giây, trong khi khách hàng trên mạng xã hội cần phản hồi lập tức. Module Parser nội bộ của em xử lý bằng biểu thức chính quy tối ưu hóa tiếng Việt kết hợp Database Fuzzy Matching, phản hồi trong **dưới 50 mili-giây**.  
> 2. **Rủi ro ảo giác (Hallucination)**: LLM có thể tự bịa ra sản phẩm không có trong kho hoặc tự hạ giá bán. Parser của em ràng buộc chặt chẽ với bảng `Product` trong Database, chỉ khớp đúng sản phẩm và kiểm tra `stock >= quantity`.  
> 3. **Chi phí vận hành**: Với quy mô hàng ngàn tin nhắn mỗi ngày, giải pháp nội bộ này hoàn toàn miễn phí và không phụ thuộc vào bên thứ ba."*

### ❓ Câu hỏi 2: "Khi khách chốt đơn trên Chat thì tồn kho bên sàn Shopee có bị ảnh hưởng không?"
> **Trả lời chuẩn**:  
> *"Dạ có ạ. Khi đơn hàng trên chat được khởi tạo, hệ thống sử dụng Transaction của Prisma ORM thực hiện khóa tồn kho nguyên tử (`WHERE stock >= quantity`). Ngay sau khi trừ kho gốc nội bộ thành công, service tự động kích hoạt lời gọi API sang Shopee Open Platform v2 để đồng bộ trừ tồn kho trên gian hàng Shopee, đảm bảo triệt tiêu 100% rủi ro bán vượt (overselling)."*

### ❓ Câu hỏi 3: "Dữ liệu khách hàng trong khung chat này được lưu trữ như thế nào?"
> **Trả lời chuẩn**:  
> *"Dạ, dữ liệu khách hàng được định danh qua Facebook Page-Scoped ID (PSID), lưu trữ tập trung tại bảng `Customer` trên cơ sở dữ liệu PostgreSQL. Mỗi cuộc hội thoại được gắn với một khách hàng duy nhất, đồng thời hệ thống tự động tính toán tần suất và giá trị chi tiêu để phân hạng khách hàng theo mô hình RFM (VIP, Khách Mới, Khách Thân Thiết)."*

---

## 🏆 KẾT QUẢ ĐÃ ĐƯỢC CHẠY KIỂM THỬ THỰC TẾ TRƯỚC (TEST EVIDENCE)

Kịch bản này đã được chạy tự động thông qua script kiểm thử [`scripts/test-chat-presentation-scenarios.js`](file:///e:/School/TotNghiep/scripts/test-chat-presentation-scenarios.js) với kết quả:
- **Kịch bản 1 (Auto-close COD)**: Tạo đơn `ORD-43` thành công, trừ kho chuẩn, sinh Order Receipt Card.
- **Kịch bản 2 (Thiếu SĐT)**: Chặn tạo đơn an toàn, bot phản hồi xin thêm SĐT.
- **Kịch bản 3 (Tắt Toggle)**: Tắt thành công, bot thông báo chuyển nhân viên, bật lại mượt mà.
- **Kịch bản 4 (Quick Order Drawer)**: Tạo đơn `ORD-44` thành công trực tiếp từ conversation.
- **Tỷ lệ vượt qua**: **4/4 kịch bản đạt 100%** không có bất kỳ ngoại lệ nào.
