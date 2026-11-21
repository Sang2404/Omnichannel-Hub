---
name: academic-thesis-writer
description: Quy chuẩn viết báo cáo tốt nghiệp, đồ án kỹ thuật chuẩn văn phong học thuật tiếng Việt, loại bỏ hoàn toàn các dấu hiệu văn phong AI (theo Wikipedia Signs of AI writing), kế thừa văn phong của đề tài OmniHub và áp dụng kỹ thuật kiểm soát dung lượng đoạn văn (Page-fit Budgeting) chống rớt dòng sang trang mới.
---

# KỸ NĂNG SOẠN THẢO VÀ CHỈNH SỬA BÁO CÁO TỐT NGHIỆP (ACADEMIC THESIS WRITER)

Kỹ năng này thiết lập bộ quy tắc viết và chuẩn hóa văn bản dành cho Báo cáo tốt nghiệp / Chuyên đề thực tập CNTT (Đề tài: OmniHub - Huỳnh Văn Sang).

---

## 1. BỘ QUY TẮC CHỐNG VĂN PHONG AI (ANTI-AI WRITING RULES)
*Dựa trên tiêu chuẩn thẩm định của Wikipedia: `Wikipedia:Signs_of_AI_writing`.*

Văn phong của AI thường dễ bị Hội đồng phát hiện do các đặc điểm sáo rỗng, hoa mỹ giả tạo và cấu trúc đối xứng máy móc. Khi viết báo cáo kỹ thuật, **TUYỆT ĐỐI TUÂN THỦ 5 KHÔNG**:

### 1.1. Không dùng sáo ngữ ca ngợi, tâng bốc (Puffery & Hyperbole)
- **Cấm các từ ngữ:** *"đóng vai trò như ngọn hải đăng"*, *"bước đột phá mang tính cách mạng"*, *"trải nghiệm liền mạch đỉnh cao"*, *"minh chứng hùng hồn cho"*, *"tối ưu hóa toàn diện vượt bậc"*, *"trong kỷ nguyên số phát triển như vũ bão"*.
- **Thay bằng:** Mô tả chính xác số liệu, tên công nghệ, cơ chế kỹ thuật và kết quả đo đạc thực tế (ví dụ: *"giảm thời gian tạo đơn từ 3 phút xuống 30 giây"*, *"ngăn chặn bán âm bằng khóa dòng nguyên tử"*).

### 1.2. Không dùng câu mào đầu và liên từ rập khuôn (Formulaic Transitions)
- **Cấm:** Mở đầu đoạn bằng *"Không chỉ dừng lại ở đó..."*, *"Hơn thế nữa, một điều tối quan trọng cần lưu ý là..."*, *"Đi sâu vào vấn đề..."*, *"Như chúng ta đã biết..."*.
- **Thay bằng:** Đi thẳng vào chủ ngữ và hành động kỹ thuật: *"Để giải quyết vấn đề lệch tồn kho, hệ thống..."*, *"Theo đó, tiến trình xử lý nền..."*, *"Do thao tác đồng bộ phụ thuộc mạng bên ngoài, hệ thống..."*.

### 1.3. Không tạo danh sách liệt kê giả tạo đối xứng (Superficial Symmetry)
- AI thường có xu hướng ép mọi vấn đề thành đúng 3 gạch đầu dòng có độ dài bằng nhau chằn chặn, mỗi gạch in đậm 2-3 chữ đầu rồi giải thích chung chung.
- **Quy chuẩn:** Viết thành đoạn văn trần thuật liên kết chặt chẽ (Narrative prose). Nếu liệt kê, chỉ dùng khi là các thành phần cấu trúc dữ liệu hoặc các bước thuật toán thực tế (Bước 1, Bước 2, Bước 3).

### 1.4. Không viết khái quát mơ hồ (Vagueness)
- AI hay viết: *"Áp dụng các thuật toán hiện đại nhằm mang lại hiệu quả cao cho doanh nghiệp."*
- **Quy chuẩn:** Phải chỉ rõ thuật toán nào, cấu trúc dữ liệu gì, mã lỗi là gì (ví dụ: *"Sử dụng câu lệnh UPDATE kết hợp mệnh đề WHERE stock >= quantity trong Transaction PostgreSQL; nếu affectedRows = 0 thì trả về ngoại lệ OVERSELLING PREVENTED"*).

### 1.5. Giữ đại từ nhân xưng khiêm tốn, nhất quán
- Báo cáo thực tập chuyên đề xưng: **"em"** khi nói về trách nhiệm, khảo sát, nhận định cá nhân; dùng **"hệ thống" / "nhóm dự án"** khi mô tả kiến trúc phần mềm và thuật toán. Tuyệt đối không dùng *"chúng tôi"*, *"chúng ta"*.

---

## 2. BẢN SẮC VĂN PHONG CỦA ĐỀ TÀI OMNIHUB (STYLE DNA)
*Kế thừa chuẩn xác từ văn phong 1075 dòng của Huỳnh Văn Sang (`HuynhVanSang_TTTT.docx`).*

- **Cấu trúc câu:** Câu ghép 2–3 vế, độ dài trung bình 20–35 từ, ngắt nhịp tự nhiên bằng dấu phẩy và liên từ quan hệ (*"nhờ đó"*, *"theo đó"*, *"qua đó"*, *"tuy nhiên"*).
- **Thuật ngữ chuyên ngành:** Giữ nguyên danh từ kỹ thuật quốc tế viết hoa hoặc viết hoa chữ cái đầu khi chỉ công nghệ (*Node.js, Express, TypeScript, PostgreSQL, Prisma ORM, Redis, BullMQ, Socket.io, Webhook, VietQR, HMAC-SHA256, TTL, Quick Order Drawer, Multi-tenant*).
- **Nguyên tắc nhân quả (Cause & Effect):** Mọi giải pháp công nghệ đều phải gắn liền với lý do chọn lựa (Problem $\rightarrow$ Solution $\rightarrow$ Benefit).

---

## 3. QUY TẮC CĂN CHỈNH TRANG IN (PAGE-FIT & WIDOW/ORPHAN BUDGETING)
*Xử lý triệt để yêu cầu: "Hạn chế để một xíu nội dung nhỏ nhảy qua trang khác mà không làm thay đổi size chữ".*

Khi dàn trang Microsoft Word, một đoạn văn bị dư 1–2 dòng rớt sang trang tiếp theo (dòng mồ côi - Orphan/Widow) làm bố cục tài liệu rất xấu và lãng phí giấy. Để giải quyết **hoàn toàn bằng kỹ thuật biên tập chữ (Editing)** mà không can thiệp font size hay margins:

### Quy tắc 3.1: Ngân sách từ ngữ theo khối (Word Budget per Block)
- Một trang A4 chuẩn (Font 13pt, giãn dòng 1.2–1.3, lề chuẩn) chứa khoảng **350 – 420 từ** văn bản thuần (hoặc ít hơn nếu có bảng/hình).
- Mỗi đoạn văn bổ sung chỉ được dài từ **70 – 120 từ** (tương đương 4 – 7 dòng hiển thị). Không viết đoạn văn dài vượt quá 150 từ.

### Quy tắc 3.2: Kỹ thuật co kéo dòng (Text Tightening Tactics)
Nếu khi dán vào Word, phát hiện có 1 dòng lẻ nhảy sang trang sau:
1. **Lược bỏ từ đệm vô nghĩa:**
   - *"Nhằm mục đích giải quyết..."* $\rightarrow$ *"Để giải quyết..."* (tiết kiệm 3 từ).
   - *"Một cách nhanh chóng và tự động"* $\rightarrow$ *"Tự động"* (tiết kiệm 5 từ).
   - *"Được thực hiện bởi hệ thống"* $\rightarrow$ *"Hệ thống thực hiện"* (tiết kiệm 3 từ).
2. **Gộp câu ghép:** Rút gọn hai câu đơn ngắn có cùng chủ ngữ thành một câu ghép có vế quan hệ (ví dụ: *"Hệ thống sinh mã QR. Sau đó hệ thống gửi cho khách"* $\rightarrow$ *"Hệ thống sinh mã QR và gửi cho khách"*).
3. **Cắt tỉa đuôi câu:** Rút ngắn cụm danh từ ở cuối câu, đưa dòng áp chót thu ngắn lại để dòng cuối cùng tự động được kéo ngược lên trang trước.

---

## 4. CHECKLIST KIỂM DUYỆT TRƯỚC KHI XUẤT NỘI DUNG
- [ ] Đoạn văn có từ ngữ nào mang tính quảng cáo / AI cliché không?
- [ ] Tên công nghệ, bảng dữ liệu, tham số kỹ thuật có chính xác 100% với code không?
- [ ] Dung lượng đoạn có nằm trong khoảng 80 – 120 từ để không tràn dòng sang trang sau không?
- [ ] Có giải thích rõ cơ chế hoạt động thay vì chỉ nêu tên chức năng không?
- [ ] Đại từ nhân xưng có nhất quán với toàn bộ cuốn báo cáo không?

