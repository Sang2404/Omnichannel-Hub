# Kế Hoạch Tinh Chỉnh Toàn Diện Đồ Án Tốt Nghiệp OmniHub (7 Phần Nhỏ)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Khắc phục triệt để 7 vấn đề hình thức, dàn trang, chuẩn trích dẫn IEEE và tính xác thực minh chứng kiểm thử trong cuốn Đồ án tốt nghiệp `2224802010365_XayDungHeThongOmniHub_DoAnTotNghiep.docx` / `.pdf` cùng biểu mẫu bìa `BM-07`.

**Architecture:** Chỉnh sửa có kiểm soát theo từng mô-đun độc lập trên bộ sinh tài liệu OOXML (`build_docx.js`, `part1_front_and_ch1.js`, `part2_ch2.js`, `part3_ch3_end_appendix.js`, `generate_forms.js`), kết hợp chạy kiểm thử thực tế trên mã nguồn dự án (`vitest run`, `tsc`, `scripts/browser-test-*.js`, `scripts/verify-csv-exports.js`) để thu thập log minh chứng thật trước khi kết xuất PDF qua Microsoft Word COM và kiểm tra trực quan từng trang.

**Tech Stack:** Node.js, `docx@8.5.0` (OOXML), PowerShell Word COM Automation (`Word.Application`), Vitest, TypeScript Compiler (`tsc`), Puppeteer (`puppeteer-core`).

**Spec:** Quy định trình bày BCTN TDMU (`Quyết định 925/QĐ-ĐHTDM`), biểu mẫu chuẩn `TaiLieu_QuyDinh_BCTN/BM - 07 Trang-bia.docx`, mẫu tham khảo Viện Công nghệ số (`Mẫu_Đoàn Gia Bảo_D21CNTT06.pdf`) và yêu cầu trực tiếp của GVHD `ThS. Nguyễn Trung Vũ`.

## Global Constraints

- **Giới hạn trang kép (Dual Page Budget):** Phần nội dung chính (`MỞ ĐẦU` → hết `TÀI LIỆU THAM KHẢO`) đạt **`50 – 52 trang`** (đúng quy định `50 – 70 trang` của QĐ 925), đồng thời **tổng số trang vật lý toàn bộ file PDF/Word** (gồm cả Trang bìa, Phần đầu `i..viii`, Nội dung chính và Phụ lục) đạt **`64 – 68 trang` (tuyệt đối `≤ 70 trang`)**.
- **Chuẩn trích dẫn kỹ thuật IEEE:** Dùng duy nhất ký hiệu `[1], [2], ...` đánh số theo thứ tự xuất hiện trong bài; xóa bỏ 100% trích dẫn kiểu APA `(Tác giả, Năm)`.
- **Không đụng mã nguồn ứng dụng:** Tuyệt đối không sửa đổi logic nghiệp vụ trong `src/` hoặc `frontend/` (chỉ chạy lệnh test chỉ-đọc để lấy log minh chứng thực tế).
- **Nguyên tắc kiểm thử có minh chứng 100%:** Chỉ đưa vào mục `3.4` (và toàn bộ báo cáo) những bài kiểm thử, con số và kịch bản có tệp mã kiểm thử / kịch bản thực thi thật và log đầu ra đối chứng được ngay trên máy; xóa bỏ hoàn toàn mọi con số mili-giây hiệu năng ước lượng không có công cụ đo.
- **Giữ nguyên định dạng phông chữ chuẩn QĐ 925:** `Times New Roman` `13pt` cho văn bản chính, lề trái `3.5 cm`, lề phải/trên/dưới `2.0 cm`, khổ giấy A4.

## Review Focus

- **Tràn trang bìa sang trang 2 khi đẩy dòng ngày tháng xuống đáy:** Nếu tổng khoảng cách `spacing.before/after` trên trang bìa vượt quá `14.570 DXA`, Word sẽ đẩy dòng `Thành phố Hồ Chí Minh, tháng 12 năm 2026` sang trang trắng thứ 2 -> Phải kiểm tra `Section 1` đúng `1` trang duy nhất trên PDF xuất ra từ Word COM.
- **Dòng chấm chấm mồ côi (`............ 10`) trong Mục lục / Danh mục Bảng / Danh mục Hình:** Xảy ra khi độ dài chuỗi tiêu đề rơi vào vùng biên `72–80 ký tự` chiếm kín dòng 1 -> Mọi đề mục và tên bảng/hình phải được biên tập cô đọng `≤ 65 ký tự` và kiểm tra trên PDF trang `MỤC LỤC`, `DANH MỤC CÁC BẢNG`, `DANH MỤC CÁC HÌNH` không có bất kỳ dòng nào rớt sang dòng 2 chỉ để chứa dấu chấm.
- **Bảng ngắn bị cắt cụt tiêu đề + 1 dòng ở cuối trang (như `Bảng 2.1`):** Xảy ra khi chỉ có `caption` gắn `keepNext` còn các dòng trong bảng không gắn `keepNext` -> Phải gắn `keepNext: true` cho mọi đoạn văn trong các hàng `0 .. N-2` của các bảng ngắn/vừa (`≤ 14 hàng`).
- **Lệch số lượng Test Case giữa báo cáo và lệnh `npm test`:** `vitest.config.ts` loại trừ `api_all_modules.test.ts` và chạy 10 tệp còn lại với tổng `51` test cases (`2, 2, 8, 13, 3, 1, 4, 6, 4, 8`) -> Bảng `3.2` phải khớp chính xác từng con số của từng tệp khi chạy `npx vitest run`.
- **Rớt 1–3 dòng văn bản lẻ sang trang mới ở cuối chương/mục:** Cần rà soát toàn bộ điểm kết thúc của `MỞ ĐẦU`, `Chương 1`, `Chương 2`, `Chương 3`, `Kết luận` và `Phụ lục` sau khi dàn trang lần cuối để co chữ gọn trong trang.

---

### Phần 1 (Task 1): Thiết kế lại Trang bìa ngoài, Trang phụ bìa và Biểu mẫu `BM-07`

**Files:**
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\build_docx.js` (`buildCoverChildren`)
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\generate_forms.js` (phần sinh `BM07_TrangBia_HuynhVanSang.docx`)
- Output: `e:\School\TotNghiep\BaoCao_TotNghiep\BieuMau_NopKem\BM07_TrangBia_HuynhVanSang.docx`

**Interfaces:**
- Produces: Hàm `buildCoverChildren()` trả về mảng `Paragraph[]` có tổng chiều cao dọc khớp khít 1 trang A4 trong khung viền đôi.

- [x] **Step 1: Căn chỉnh lại khối `ĐỀ TÀI:` và Tên đề tài trên trang bìa**
  - Bỏ kiểu đặt chữ `ĐỀ TÀI:` lệch sát lề trái (`indent: left 400`) gây mất cân đối.
  - Căn giữa nhãn `ĐỀ TÀI:` (`14pt`, in đậm, `before: 120, after: 120`) nằm ngay phía trên 2 dòng tên đề tài căn giữa cân xứng (`XÂY DỰNG HỆ THỐNG QUẢN LÝ BÁN HÀNG` / `TÍCH HỢP ĐA KÊNH OMNIHUB`, `16pt` in hoa đậm, giãn dòng thoáng `line: 300`), tạo trục đối xứng dọc thẳng tắp từ quốc hiệu trường – logo – `ĐỒ ÁN TỐT NGHIỆP` – `ĐỀ TÀI`.

- [x] **Step 2: Căn chỉnh khối thông tin Sinh viên & GVHD và đẩy dòng Địa danh – Tháng năm sát đáy trang**
  - Định dạng khối thông tin (`Sinh viên thực hiện`, `MSSV`, `Lớp`, `Khoá`, `Ngành`, `Giảng viên hướng dẫn`) bằng bảng 2 cột ẩn khung viền (hoặc `TabStop` cố định căn giữa khối ở `left: 2200 DXA`) giúp nhãn và nội dung thẳng hàng sắc nét.
  - Điều chỉnh khoảng đệm `spacing.before` của dòng cuối `Thành phố Hồ Chí Minh, tháng 12 năm 2026` (`13pt` in đậm, căn giữa) lên mức sát đáy khung trang bìa (cách viền khung dưới `~0.6 – 0.8 cm`, tương đương `before: 2550–2750 DXA` tùy tổng chiều cao thực đo trên Word COM).

- [x] **Step 3: Đồng bộ sang `BM07_TrangBia_HuynhVanSang.docx` và kiểm chứng 1 trang duy nhất**
  - Áp dụng cùng thông số cho `generate_forms.js`, chạy sinh lại `BM07_TrangBia_HuynhVanSang.docx` và kiểm tra qua Word COM đảm bảo trang bìa vừa đúng `1` trang, dòng cuối nằm sát đáy khung viền và không nhảy sang trang 2.

---

### Phần 2 (Task 2): Chuyển đổi toàn bộ Trích dẫn & Tài liệu tham khảo sang chuẩn IEEE `[1], [2]`

**Files:**
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\part1_front_and_ch1.js`
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\part2_ch2.js`
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\part3_ch3_end_appendix.js`
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\build_docx.js` (khối render `TÀI LIỆU THAM KHẢO`)

**Interfaces:**
- Produces: Mảng `part3.referencesIEEE` gồm các phần tử `{ num: '[1]', text: '...' }` sắp xếp đúng thứ tự xuất hiện `[1]` → `[9]` trong nội dung đồ án.

- [x] **Step 1: Thay thế toàn bộ trích dẫn APA trong văn bản sang chỉ số vuông IEEE theo thứ tự xuất hiện**
  - Ánh xạ thứ tự xuất hiện lần đầu xuyên suốt từ `MỞ ĐẦU` đến `CHƯƠNG 3`:
    - `[1]` Hiệp hội Thương mại điện tử Việt Nam (VECOM), *Báo cáo Chỉ số Thương mại điện tử Việt Nam (EBI) năm 2025*.
    - `[2]` Cục Thương mại điện tử và Kinh tế số (iDEA), *Báo cáo Thương mại điện tử Việt Nam năm 2024*.
    - `[3]` M. Kleppmann, *Designing Data-Intensive Applications*, O'Reilly Media, 2017.
    - `[4]` M. Richards and N. Ford, *Fundamentals of Software Architecture: An Engineering Approach*, O'Reilly Media, 2020.
    - `[5]` R. S. Sandhu, E. J. Coyne, H. L. Feinstein, and C. E. Youman, "Role-based access control models," *Computer*, vol. 29, no. 2, pp. 38–47, Feb. 1996.
    - `[6]` Microsoft, "TypeScript Handbook and Language Specification (v5.4)," 2024.
    - `[7]` PostgreSQL Global Development Group, "PostgreSQL 15 Documentation: Chapter 13. Concurrency Control," 2024.
    - `[8]` Prisma Data, "Prisma ORM Documentation: Transactions and Batch Queries," 2024.
    - `[9]` H. Krawczyk, M. Bellare, and R. Canetti, "HMAC: Keyed-Hashing for Message Authentication," IETF RFC 2104, Feb. 1997.
  - Kiểm tra bằng tìm kiếm chuỗi (`Select-String` / regex) đảm bảo không còn sót bất kỳ cụm APA nào như `(VECOM, 2025)`, `(Kleppmann, 2017)`, `và nnk.`.

- [x] **Step 2: Định dạng trang `TÀI LIỆU THAM KHẢO` chuẩn IEEE khối ngành kỹ thuật**
  - Bỏ việc chia 2 tiêu đề phụ *"Tài liệu tiếng Việt"* / *"Tài liệu tiếng Anh"* của chuẩn APA; gộp thành một danh sách đánh số liên tục `[1]` đến `[9]` theo đúng chuẩn IEEE (tương tự `Mẫu_Đoàn Gia Bảo_D21CNTT06.pdf` trang 65).
  - Mỗi mục tài liệu sử dụng `indent: { left: 640, hanging: 640 }` kèm ký tự Tab sau `[1]\t` để cột chỉ số `[1]..[9]` thẳng tắp bên trái và phần chữ nhiều dòng thẳng hàng bên phải ở cỡ chữ `13pt` đồng bộ toàn bài.

---

### Phần 3 (Task 3): Tối ưu Mục lục, Danh mục Bảng & Danh mục Hình gọn trên 1 dòng

**Files:**
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\build_docx.js` (`buildTocItems`, `buildRefListItems` và chuỗi tiêu đề `h2`/`h3`)
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\part1_front_and_ch1.js` (`caption` bảng)
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\part2_ch2.js` (`caption` bảng & hình)
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\part3_ch3_end_appendix.js` (`caption` bảng & hình)

**Interfaces:**
- Consumes: `frontTocEntries`, `mainTocEntries`, `registeredTables`, `registeredFigures`.
- Produces: Mọi dòng trong `MỤC LỤC`, `DANH MỤC CÁC BẢNG`, `DANH MỤC CÁC HÌNH` hiển thị gọn trên **1 dòng đơn**, không có dòng chấm chấm dài rớt hàng.

- [x] **Step 1: Biên tập cô đọng các tiêu đề mục (`h2`, `h3`), tên Bảng và tên Hình vượt quá 1 dòng**
  - Rút gọn súc tích các tiêu đề dài (giữ `≤ 62 ký tự` cho `h2` IN HOA và `≤ 68 ký tự` cho `h3`, `Bảng`, `Hình`), ví dụ:
    - `1.2. KHẢO SÁT GIẢI PHÁP HIỆN CÓ VÀ ĐỊNH HƯỚNG ĐỀ TÀI`
    - `1.3.3. Hệ quản trị CSDL PostgreSQL, Prisma ORM và giao dịch ACID`
    - `1.3.4. Giao tiếp thời gian thực Socket.io và hàng đợi BullMQ`
    - `1.3.5. Xác thực Webhook HMAC-SHA256 và chuẩn thanh toán VietQR`
    - `2.2.3. Thiết kế giao diện RESTful API và sự kiện thời gian thực`
    - `2.5.3. Quy tắc chuyển trạng thái đơn hàng và bất biến tồn kho`
    - `3.2.5. Xác thực Webhook PayOS và tiến trình xử lý nền BullMQ`
    - `3.2.6. Đối soát quyết toán dòng tiền và xuất tệp CSV UTF-8 BOM`
    - `3.4.3. Đánh giá mức độ hoàn thành mục tiêu nghiên cứu`
    - Tương tự cô đọng 15 tên `Bảng 1.1..3.4` và 16 tên `Hình 2.1..3.8` (ví dụ: `Bảng 2.1. Ma trận phân quyền chức năng theo vai trò (RBAC)`, `Hình 2.2. Sơ đồ Use Case tổng quát của hệ thống OmniHub`) để 100% mục nằm gọn trên 1 dòng.

- [x] **Step 2: Bổ sung cấu hình Hanging Indent chuẩn cho `buildTocItems` và `buildRefListItems`**
  - Thiết lập `hanging` indent tương ứng độ rộng tiền tố mã mục (`1.1.`, `1.1.1.`, `Bảng 2.1.`, `Hình 2.1.`) và giữ khoảng cách dòng thoáng sạch, giúp `MỤC LỤC` chỉ gói gọn đúng **2 trang**, `DANH MỤC CÁC BẢNG` **1 trang** và `DANH MỤC CÁC HÌNH` **1 trang**.

---

### Phần 4 (Task 4): Chống cắt vụn Bảng biểu qua hai trang (Giữ nguyên vẹn khối bảng)

**Files:**
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\build_docx.js` (`buildAcademicTable`)

**Interfaces:**
- Modify: `buildAcademicTable({ caption, headers, rows, widths, registerInList = true, keepWholeTable, compact = false })`

- [x] **Step 1: Cài đặt cơ chế `keepWholeTable` tự động trong `buildAcademicTable`**
  - Mặc định kích hoạt `keepWholeTable = (rows.length <= 13)` (áp dụng cho toàn bộ các bảng vừa trong 1 trang A4 như `Bảng 1.1`, `Bảng 2.1`, `Bảng 2.2`, `Bảng 2.3 – 2.8`, `Bảng 2.10`, `Bảng 3.1`, `Bảng 3.2`, `Bảng 3.4` và các bảng Phụ lục vừa 1 trang).
  - Khi `keepWholeTable === true`: gắn `keepNext: true` cho mọi `Paragraph` bên trong dòng `TableHeader` và tất cả các dòng dữ liệu từ `0` đến `rows.length - 2` (dòng cuối cùng `rows.length - 1` để `keepNext: false` nhằm không kéo đoạn văn kế tiếp theo bảng). Kết hợp `cantSplit: true` trên từng `TableRow`, nếu trang hiện tại không đủ chỗ cho trọn vẹn cả bảng, Word tự động chuyển **cả tiêu đề bảng và toàn bộ bảng** sang trang kế tiếp (khắc phục triệt để lỗi ở `Bảng 2.1` trong ảnh chụp).

- [x] **Step 2: Xử lý chống mẩu cụt đầu bảng cho các bảng dài vượt 1 trang A4**
  - Với bảng có `rows.length > 13` (như `Bảng 3.3` danh sách Test Case hoặc `Bảng P.6` bảng `Order`): gắn `keepNext: true` cho `caption` + `TableHeader` + **4 dòng dữ liệu đầu tiên** để bảng không bao giờ bị bỏ lại 1–2 dòng mồ côi ở cuối trang trước.

---

### Phần 5 (Task 5): Chuẩn hóa Mục `3.4. Kiểm thử & Đánh giá` dựa trên 100% Minh chứng thực nghiệm

**Files:**
- Test (chỉ chạy đọc kết quả, không sửa code app): `npx vitest run`, `npm run build`, `frontend` `npm run build`, `node scripts/verify-csv-exports.js`
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\part3_ch3_end_appendix.js` (`s3_4_1`, `table3_2`, `s3_4_2`, `table3_3`, `s3_4_3`, `table3_4_eval`, `ketLuan`)
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\part1_front_and_ch1.js` & `part2_ch2.js` (xóa các con số mili-giây chưa có tool benchmark)

**Interfaces:**
- Produces: Mục `3.4` chỉ chứa dữ liệu kiểm thử có tệp script thực thi và log kết quả thực tế đối chứng 1-1.

- [x] **Step 1: Chạy thực tế bộ công cụ kiểm thử trong dự án để trích xuất số liệu & log minh chứng nguyên bản**
  - Chạy `npx vitest run` tại thư mục gốc để lấy chính xác kết quả thực thi của **10 tệp test Backend (`51/51` test cases passed)** và trích đoạn log đầu ra thực tế của Vitest.
  - Chạy `npm run build` (Backend `tsc`) và `npm --prefix frontend run build` (Frontend `tsc -b && vite build`) để xác nhận minh chứng biên dịch kiểm tra kiểu tĩnh `0` lỗi.
  - Chạy `node scripts/verify-csv-exports.js` (và kiểm tra kết quả 3 script Puppeteer `scripts/browser-test-part1-superadmin.js`, `browser-test-part2-admin.js`, `scripts/browser-test-part3-staff.js` cùng video bản ghi `logs/omnihub_e2e_test_recording.mp4`).

- [x] **Step 2: Cập nhật `3.4.1` & `Bảng 3.2` khớp chính xác 100% từng tệp test Vitest và đính kèm khối log minh chứng**
  - Sửa `Bảng 3.2` khớp tuyệt đối với 10 tệp chạy trong `vitest run` và số lượng hàm `it()/test()` thật trong từng tệp:
    1. `ai-parser.test.ts` — `2` ca kiểm thử (`Đạt 2/2`)
    2. `overselling.test.ts` — `2` ca kiểm thử (`Đạt 2/2`)
    3. `payos.webhook.test.ts` — `8` ca kiểm thử (`Đạt 8/8`)
    4. `analytics.service.test.ts` — `13` ca kiểm thử (`Đạt 13/13`)
    5. `auth_saas.test.ts` — `3` ca kiểm thử (`Đạt 3/3`)
    6. `security.test.ts` — `1` ca kiểm thử (`Đạt 1/1`)
    7. `part1_verification.test.ts` — `4` ca kiểm thử (`Đạt 4/4`)
    8. `auto_order_and_settlement.test.ts` — `6` ca kiểm thử (`Đạt 6/6`)
    9. `omnihub_v2_closed_loop.test.ts` — `4` ca kiểm thử (`Đạt 4/4`)
    10. `e2e_all_features.test.ts` — `8` ca kiểm thử (`Đạt 8/8`)
    - **Tổng cộng:** `10` bộ kiểm thử — **`51/51` ca kiểm thử Đạt (100%)**.
  - Đưa trích đoạn kết quả đầu ra thực tế từ Terminal của lệnh `npm test` (`vitest run`) và `tsc` vào báo cáo để làm minh chứng đối chiếu trực tiếp khi bảo vệ.

- [x] **Step 3: Chuẩn hóa `3.4.2` (`Bảng 3.3`) gắn cột Minh chứng kịch bản thực tế & Loại bỏ 100% số liệu hiệu năng không có minh chứng ở `3.4.3`**
  - Trong `Bảng 3.3`, chỉ giữ lại các kịch bản kiểm thử đã được tự động hóa thật trong 4 script `browser-test-part1-superadmin.js`, `browser-test-part2-admin.js`, `browser-test-part3-staff.js` và `verify-csv-exports.js`, đồng thời ghi rõ tên tệp script minh chứng cho từng nhóm kịch bản.
  - **Loại bỏ hoàn toàn** các con số đo độ trễ mili-giây không có tool đo (`45–180 ms`, `<15 ms`, `<100 ms`, `<150 ms`) và tuyên bố ngắt dịch vụ Redis thủ công chưa có log kiểm thử khỏi `3.4.3`, `Bảng 3.4`, `1.3.4`, `2.1.2`, `3.2.2` và `Kết luận`.
  - Viết lại `3.4.3` tập trung vào **Đánh giá kết quả kiểm chứng toàn vẹn dữ liệu và mức độ hoàn thành 5 mục tiêu đề tài** kèm cột **Minh chứng đối chiếu** rõ ràng trong `Bảng 3.4` (chỉ rõ `Hình 3.x`, tệp `*.test.ts` và script `scripts/*.js` chứng minh cho từng mục tiêu).

---

### Phần 6 (Task 6): Kiểm soát tổng số trang toàn file `≤ 70 trang` và Khử dòng lẻ rớt trang

**Files:**
- Modify: `C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\build_docx.js` (`bodyPara`, `sec2Children`, `sec4Children`)
- Modify: `part1_front_and_ch1.js`, `part2_ch2.js`, `part3_ch3_end_appendix.js` (biên tập co chữ Page-fit Budgeting tại các trang bị dư 1–4 dòng)

**Interfaces:**
- Produces: Tổng trang vật lý toàn file PDF `64 – 68 trang` (`≤ 70 trang`), trong đó Section 3 (`MỞ ĐẦU` → `TÀI LIỆU THAM KHẢO`) giữ vững `50 – 52 trang`, và `0` mục nào bị rớt 1–3 dòng lẻ sang trang kế tiếp.

- [x] **Step 1: Thu gọn hợp lý Phần đầu (`Section 2`) và Phụ lục (`Section 4`) để tổng trang toàn file nằm dưới 70 trang**
  - Thu gọn bảng `DANH MỤC TỪ VIẾT TẮT` vừa khít **1 trang** (lọc giữ 18–20 thuật ngữ viết tắt cốt lõi xuất hiện nhiều trong báo cáo), giúp toàn bộ `Phần đầu` giảm từ `10 trang` xuống **`8 – 9 trang` (`i – viii/ix`)**.
  - Bật chế độ `compact: true` cho 11 bảng tra cứu CSDL ở `PHỤ LỤC` (cỡ chữ nội dung bảng `11pt`, đệm ô `top/bottom: 38 DXA`, mô tả thuộc tính ngắn gọn súc tích), giúp `PHỤ LỤC` giảm từ `8 trang` xuống **`4 – 5 trang`** mà vẫn đầy đủ 11 bảng `Bảng P.1 – P.11` và không bảng ngắn nào bị cắt đôi.

- [x] **Step 2: Bật `widowControl` và biên tập co chữ (Page-fit Text Tightening) khử toàn bộ đoạn rớt 1–3 dòng lẻ**
  - Bật `widowControl: true` mặc định trên các đoạn văn bản.
  - Sau khi chạy bản nháp PDF qua Word COM, kiểm tra điểm kết thúc của từng mục/chương (đặc biệt cuối `MỞ ĐẦU`, cuối `Chương 1` mục `1.3.5`, cuối `Chương 2`, cuối `Chương 3` và `Kết luận`): áp dụng quy tắc co chữ của skill `academic-thesis-writer` (lược bỏ từ đệm thừa, gộp câu ghép hoặc tinh chỉnh nhẹ chiều rộng hình minh họa trong biên `14.2 – 15.2 cm`) để kéo các dòng mồ côi nằm gọn trọn vẹn trong trang trước.

---

### Phần 7 (Task 7): Kết xuất PDF qua Microsoft Word COM và Nghiệm thu trực quan từng trang

**Files:**
- Run: `node C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\thesis_builder\build_docx.js`
- Run: `powershell -NoProfile -ExecutionPolicy Bypass -File C:\Users\sinfo\.gemini\antigravity\brain\58e6ab8f-bd5d-4f14-99bd-d69574da4044\scratch\update_and_export_word.ps1`
- Inspect: `e:\School\TotNghiep\BaoCao_TotNghiep\2224802010365_XayDungHeThongOmniHub_DoAnTotNghiep.pdf` & `BM07_TrangBia_HuynhVanSang.docx`

- [x] **Step 1: Kết xuất `.docx` và `.pdf` chính thức qua Microsoft Word Desktop COM**
  - Chạy `build_docx.js` và `update_and_export_word.ps1` để cập nhật toàn bộ trường số trang động `PAGEREF`, kiểm tra log số trang của từng Section (`Section 1`, `Section 2`, `Section 3`, `Section 4`) và tổng số trang vật lý.

- [x] **Step 2: Đọc và kiểm tra trực quan 100% các trang PDF bằng `read_file`**
  - Xác nhận đủ 7 tiêu chí đạt 100%:
    1. Tổng số trang vật lý toàn file `≤ 70 trang` **và** phần nội dung chính (`MỞ ĐẦU` → `TÀI LIỆU THAM KHẢO`) đạt `50 – 52 trang`.
    2. Trang bìa cân đối trục giữa cho `ĐỀ TÀI:`, dòng `Thành phố Hồ Chí Minh, tháng 12 năm 2026` nằm sát đáy khung viền trên đúng 1 trang.
    3. Toàn bộ trích dẫn và `TÀI LIỆU THAM KHẢO` đúng chuẩn IEEE `[1]..[9]`.
    4. `MỤC LỤC`, `DANH MỤC CÁC BẢNG`, `DANH MỤC CÁC HÌNH` gọn đẹp 1 dòng/mục, không có dòng chấm chấm dài xuống hàng.
    5. Không còn bảng ngắn/vừa nào bị cắt đôi qua trang (đặc biệt `Bảng 2.1`, `Bảng 2.3–2.8`, `Bảng P.1–P.11`).
    6. Không còn mục/chương nào bị lòi 1–3 dòng lẻ sang trang mới.
    7. Toàn bộ mục `3.4` chỉ ghi nhận các kiểm thử có kịch bản và minh chứng thực thi thật 100%.

---

## Ghi chú thực hiện (2026-12-17)

- Không có bộ sinh tài liệu `build_docx.js` / `part*.js` / `generate_forms.js` trên máy này (chúng nằm ở máy khác), nên toàn bộ 7 phần được áp dụng **trực tiếp lên file `.docx`** bằng python-docx/lxml; Word COM dùng để cập nhật field `PAGEREF`, dàn trang và xuất PDF.
- Kết quả đo trên PDF xuất từ Word: tổng **67 trang**; Bìa 1 + Phần đầu **9** (`i–ix`) + Nội dung chính **52** (`MỞ ĐẦU` → `TÀI LIỆU THAM KHẢO`) + Phụ lục **5**.
- Dòng ngày tháng trên bìa ngoài cách khung viền dưới **0,71 cm** (lề dưới riêng của section bìa giảm còn 680 DXA); BM07 giữ theo bản chỉnh tay trên `main` (commit `bd1bdba`), không ghi đè bằng bản sinh tự động.
- Mục lục, Danh mục bảng, Danh mục hình: 0 mục xuống dòng. Chỉ 3 bảng cao hơn 1 trang A4 (`Bảng 2.2`, `Bảng 2.9`, `Bảng 3.3`) được xử lý theo chế độ bảng dài (tiêu đề + 4 dòng đầu dính nhau); `Bảng P.6` vừa 1 trang.
- Minh chứng mục 3.4 chạy thật trên máy: `npx vitest run` → 10/10 tệp, 51/51 ca đạt; `npm run build` (tsc) và `npm --prefix frontend run build` đều exit 0. Ba script Puppeteer và `verify-csv-exports.js` cần CSDL + server cục bộ nên **không chạy lại** trong lần này; Bảng 3.3 chỉ liệt kê các bước có trong mã nguồn của 4 script đó.
- Các ca Backend dùng Prisma giả lập (mock) — báo cáo đã ghi rõ điều này và bỏ mọi số liệu mili-giây không có công cụ đo.
- BM-06 (bản chính và bản sao): đã điền GVHD, đề tài, sinh viên, MSSV, ngành, lớp, CTĐT; để trống ngày tháng và phần chấm của GVHD. Gạch dưới quốc hiệu dài đúng bằng dòng chữ, gạch dưới CTĐT dài 1/2 dòng chữ, cả hai căn đúng tâm chữ (đo bằng Word, lệch < 0,03 pt).
