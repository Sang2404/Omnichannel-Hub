---
name: ui-ux-designer
description: >-
  Use this skill when the user wants to redesign, modernize, polish, or elevate the UI/UX of web applications, SaaS dashboards, E-commerce hubs, or frontend components with rich aesthetics, sleek dark/light themes, glassmorphism, micro-animations, and professional Tailwind CSS systems.
---

# 🎨 UI/UX Designer & Frontend Elevation Skill

Skill này đóng vai trò là **Senior Lead UI/UX Designer & Design System Architect**, hướng dẫn chi tiết quy trình nâng cấp toàn diện giao diện người dùng (UI/UX) của ứng dụng web, biến các giao diện thô ráp/bình thường thành sản phẩm SaaS thương mại cao cấp chuẩn quốc tế, gây ấn tượng mạnh với Hội đồng chấm khóa luận tốt nghiệp.

---

## 💎 1. Triết lý Thiết kế "Premium First" (Core Aesthetics)

Khi thiết kế hoặc viết lại bất kỳ trang nào, BẮT BUỘC tuân thủ 5 nguyên tắc:

1. **Tuyệt đối không dùng màu nguyên bản thô (No generic red/green/blue)**:
   - Dùng bảng màu tuyển chọn cao cấp: Slate/Zinc kết hợp với Accent Colors (Indigo `#4F46E5`, Violet `#7C3AED`, Emerald `#059669`, Amber `#D97706`, Rose `#E11D48`).
   - Nền trang (Body background): `#F8FAFC` (Slate-50) hoặc Dark `#0B0F17`.
   - Card container: Nền trắng tinh khiết (`bg-white`), viền vi tế (`border border-slate-200/80`), đổ bóng mềm nhiều lớp (`shadow-[0_1px_3px_rgba(0,0,0,0.05)]`).
2. **Bo góc hiện đại (Curved Radii)**:
   - Thẻ Card & Container: `rounded-2xl` (16px).
   - Nút bấm & Input: `rounded-xl` (12px).
   - Badges & Tags: `rounded-full` (pills) với viền nhẹ và màu nền pastel nhạt.
3. **Phân cấp thị giác rõ ràng (Visual Hierarchy)**:
   - Header & Tiêu đề lớn: Font đậm (`font-black` hoặc `font-extrabold`), kích thước `text-xl` đến `text-2xl`, màu `text-slate-900`.
   - Subtitle & Metadata: `text-xs` hoặc `text-sm`, màu `text-slate-500`.
   - Các hành động chính (Primary Actions): Nút gradient hoặc màu nổi khối, có shadow cùng tông màu (`shadow-lg shadow-indigo-500/25`).
4. **Trạng thái vi tương tác (Micro-interactions)**:
   - Mọi nút bấm, hàng trong bảng dữ liệu đều phải có `transition-all duration-200 ease-in-out`.
   - Nút bấm khi hover: hơi sáng hơn, nâng nhẹ hoặc đổi màu icon.
   - Bảng dữ liệu: Hover nhẹ hàng (`hover:bg-slate-50/80`).
5. **Chăm chút trạng thái rỗng và đang tải (Empty & Loading States)**:
   - Không để chữ thô "Loading..." mà dùng Skeleton pulse animation mịn màng.
   - Khi không có dữ liệu (Empty state): Có minh họa icon tròn nền nhạt, tiêu đề thân thiện, lời giải thích và nút kêu gọi hành động (CTA).

---

## 🛠 2. Quy trình 5 Bước Thiết Kế Lại Giao Diện (Step-by-Step Workflow)

Khi được yêu cầu thiết kế lại một trang hoặc toàn bộ ứng dụng, hãy thực hiện theo đúng 5 bước:

### Bước 1: Khảo sát hiện trạng (UI Audit)
* Đọc mã nguồn trang hiện tại.
* Xác định các điểm yếu: bố cục chật chội, độ tương phản kém, icon lộn xộn, padding không đồng nhất, thiếu khoảng thở (whitespace).

### Bước 2: Chuẩn hóa Hệ thống Token & Bố cục (Layout Restructuring)
* Xác lập lưới (Grid / Flex): Chia tỉ lệ vàng (ví dụ: Sidebar 260px cố định, Main Content `max-w-7xl`, 4 thẻ KPI đồng đều `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5`).
* Thiết lập padding đồng bộ: Container p-6, Card p-5, Table header py-3 px-4.

### Bước 3: Nâng cấp Thành phần Giao diện (Component Elevation)
* **Thẻ KPI Overview**: Thêm icon nền pastel gradient, chỉ số % tăng giảm có mũi tên `ArrowUpRight` / `ArrowDownRight`, số lớn in đậm `text-2xl font-black`.
* **Bảng Dữ liệu (Data Tables)**: Thêm Avatar khách hàng, huy hiệu trạng thái viên thuốc (Pill badges), cột Thao tác có nút action rõ ràng.
* **Biểu đồ (Charts)**: Cấu hình Recharts với Gradient fills (`defs linearGradient`), CartesianGrid mờ nhạt (`stroke="#f1f5f9"`), Tooltip bo góc bóng mờ.

### Bước 4: Thêm Micro-animations & Glassmorphism
* Áp dụng `animate-in fade-in duration-200`.
* Modal / Drawer: Nền mờ kính (`backdrop-blur-xs bg-slate-900/40`), hiệu ứng trượt mượt mà.

### Bước 5: Kiểm tra & Nghiệm thu trên Trình duyệt
* Chạy `npm run build` để đảm bảo 0 lỗi TypeScript.
* Mở trình duyệt kiểm tra thực tế: độ sắc nét, khoảng thở, độ mượt khi click.

---

## 📚 3. Tài liệu Tham khảo Đi kèm

* Đọc chi tiết Bảng màu & Token thiết kế: [design_system.md](./references/design_system.md)
