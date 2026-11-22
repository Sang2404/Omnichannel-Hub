# Product Truth — OmniHub

<!-- impeccable:product-schema 1 -->

## Platform
Web Application (Desktop-first Dashboard & Responsive Mobile View).

## Target Users
Chủ shop và nhân viên vận hành bán hàng thời trang đa kênh tại Việt Nam. Quản lý đồng thời gian hàng trên mạng xã hội (Facebook Fanpage / Messenger) và sàn thương mại điện tử (Shopee Sandbox), kết nối cổng thanh toán tự động VietQR (PayOS) và dịch vụ giao hàng thu hộ Giao Hàng Nhanh (GHN Express).

## Product Purpose
Hệ thống **OmniHub** hợp nhất toàn bộ vòng đời kinh doanh đa kênh vào một điểm duy nhất:
1. **Hội thoại & Tư vấn:** Tiếp nhận tin nhắn khách hàng qua Facebook Messenger với thời gian thực (Socket.io).
2. **Tự động chốt đơn AI (AI NER Parser):** Bóc tách chính xác Số điện thoại, Địa chỉ nhận hàng, Mặt hàng thời trang để khởi tạo đơn hàng COD tức thời với độ trễ dưới 50ms.
3. **Thanh toán linh hoạt:** Tạo mã VietQR PayOS động 24/7 và hỗ trợ thu tiền khi nhận hàng (Ship COD).
4. **Vận chuyển GHN:** Cấp mã vận đơn GHN tức thì, in phiếu soạn hàng và nhãn gửi hàng trực tiếp.
5. **Đồng bộ kho nguyên tử:** Khóa tồn kho nguyên tử (`WHERE "stock" >= $qty`) và đồng bộ 2 chiều với Shopee Open API v2, triệt tiêu 100% rủi ro bán vượt (overselling).
6. **Quyết toán & Đối soát dòng tiền:** Phân tách rõ ràng tiền ký quỹ Shopee Escrow, tiền thu hộ COD bưu tá GHN và dòng tiền thực nhận (Net Realized Cashflow).
7. **Báo cáo chuẩn Doanh nghiệp:** Xuất file CSV định dạng RFC 4180 có UTF-8 BOM mở trực tiếp trên Excel không lỗi font.

## Catalog Domain (Danh Mục Mặt Hàng Thực Tế)
Hệ thống chuẩn hóa trên ngành hàng thời trang may mặc:
- **`PROD-JACKET-003`**: Áo Khoác Gió Chống Nước — Giá niêm yết: 450.000đ (Trọng lượng: 500g).
- **`PROD-TSHIRT-002`**: Áo T-Shirt Cotton Unisex — Giá niêm yết: 150.000đ, Shopee: 170.000đ (Trọng lượng: 300g).
- **`PROD-JEANS-001`**: Quần Jeans Slimfit Nam — Giá niêm yết: 250.000đ, Shopee: 280.000đ (Trọng lượng: 600g).

## Customer Identities (Danh Tính Khách Hàng Chuẩn Hóa)
- **Trần Đại Nghĩa**: Khách hàng VIP chi tiêu cao (> 4.000.000đ), địa chỉ: 123 Lê Duẩn, Hoàn Kiếm, Hà Nội, SĐT: `0988776655`.
- **Nguyễn Thanh Liêm**: Khách hàng thân thiết (LOYAL), địa chỉ: 55 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. HCM, SĐT: `0977112233`.
- **Huỳnh Văn Khá**: Khách hàng đã phát sinh đơn (ORDERED), địa chỉ: 99 Đại lộ Bình Dương, P. Phú Hòa, TP. Thủ Dầu Một, SĐT: `0933888999`.

## Brand Commitments & Design Philosophy
- **Thương hiệu**: OmniHub (Hệ Thống Quản Lý Bán Hàng Đa Kênh).
- **Phong cách giao diện**: Impeccable Operate Mode — Restrained, High-Density, Data-First, Zero AI Gimmicks (không dải chuyển màu tím AI, không lồng card trong card, không icon trong ô vuông bo góc).
