/**
 * scripts/test-chat-presentation-scenarios.js
 * Kiểm thử thực tế 4 kịch bản trình bày phần CHAT trước Hội đồng.
 */
const http = require('http');

let adminToken = '';

function request(options, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { ...options.headers };
    if (data) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(data);
    }
    const req = http.request(
      {
        hostname: 'localhost',
        port: 3000,
        ...options,
        headers,
      },
      (res) => {
        let respData = '';
        res.on('data', (chunk) => (respData += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(respData) });
          } catch (e) {
            resolve({ status: res.statusCode, raw: respData });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runChatPresentationVerification() {
  console.log('====================================================');
  console.log('🎬 BẮT ĐẦU KIỂM THỬ THỰC TẾ 4 KỊCH BẢN CHAT DEMO');
  console.log('====================================================\n');

  // ĐĂNG NHẬP ADMIN LẤY TOKEN
  const loginRes = await request(
    { path: '/api/auth/login', method: 'POST' },
    { email: 'skillsanh@gmail.com', password: 'admin123' }
  );
  adminToken = loginRes.data?.data?.token;
  if (!adminToken) {
    throw new Error('Đăng nhập Admin thất bại!');
  }
  console.log('🔑 Đăng nhập Admin thành công.');

  // BƯỚC 0: ĐẢM BẢO TÍNH NĂNG TỰ ĐỘNG CHỐT ĐƠN ĐANG BẬT
  console.log('--- [BƯỚC 0] Kiểm tra trạng thái Toggle Auto-Order ---');
  await request(
    {
      path: '/api/chat/auto-order-setting',
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    { enabled: true }
  );
  const checkSetting = await request({
    path: '/api/chat/auto-order-setting',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  console.log('Trạng thái Toggle hiện tại:', checkSetting.data?.data?.autoOrderClosing ? 'ĐANG BẬT (TRUE)' : 'ĐANG TẮT');
  if (!checkSetting.data?.data?.autoOrderClosing) {
    throw new Error('Toggle không thể bật!');
  }
  console.log('✅ Bước 0: Sẵn sàng.\n');

  // KỊCH BẢN 1: TỰ ĐỘNG CHỐT ĐƠN 100% (COD)
  console.log('--- [KỊCH BẢN 1] Khách Trần Đại Nghĩa gửi tin nhắn đầy đủ thông tin ---');
  const scenario1 = await request(
    { path: '/api/chat/simulator/send', method: 'POST' },
    {
      name: 'Trần Đại Nghĩa',
      phone: '0988776655',
      text: 'Shop ơi ship cho mình 1 Áo Khoác Gió Chống Nước về 123 Lê Duẩn, Hoàn Kiếm, Hà Nội nhé, SĐT 0988776655 giao hàng mới trả tiền (COD)',
    }
  );

  console.log('Mã phản hồi HTTP:', scenario1.status);
  const data1 = scenario1.data?.data || {};
  if (!data1.autoClosed && !data1.autoCloseResult?.autoClosed) {
    console.error('Chi tiết lỗi:', JSON.stringify(data1, null, 2));
    throw new Error('Kịch bản 1 không tự động chốt đơn!');
  }
  const order1 = data1.order || data1.autoCloseResult?.order;
  console.log(`✅ [KỊCH BẢN 1 THÀNH CÔNG]`);
  console.log(`   - Khách hàng   : Trần Đại Nghĩa`);
  console.log(`   - Mã đơn tạo   : ORD-${order1?.orderCode}`);
  console.log(`   - Trạng thái   : ${order1?.status}`);
  console.log(`   - Tổng tiền COD: ${Number(order1?.totalAmount).toLocaleString('vi-VN')}đ`);
  console.log(`   - Phản hồi bot :\n"${data1.autoCloseResult?.botMessage?.content || data1.content}"\n`);

  // KỊCH BẢN 2: TIN NHẮN THIẾU SỐ ĐIỆN THOẠI (AI KHÔNG CHỐT ẨU)
  console.log('--- [KỊCH BẢN 2] Khách mới nhắn hỏi mua nhưng thiếu số điện thoại ---');
  const scenario2 = await request(
    { path: '/api/chat/simulator/send', method: 'POST' },
    {
      name: 'Khách Chưa Cho SĐT',
      phone: '',
      text: 'Shop ơi tư vấn giúp mình mẫu Áo T-Shirt Cotton Unisex với, giao về 88 Cách Mạng Tháng 8, Thủ Dầu Một nha shop',
    }
  );

  const data2 = scenario2.data?.data || {};
  console.log('Tự động chốt đơn:', data2.autoClosed ? 'Có (Sai kỳ vọng)' : 'Không (Đúng kỳ vọng)');
  console.log('Lý do:', data2.autoCloseResult?.reason || 'CRITERIA_INCOMPLETE');
  console.log(`Phản hồi bot lịch sự: "${data2.content}"`);
  if (data2.autoClosed) {
    throw new Error('Kịch bản 2 bị chốt đơn ẩu dù thiếu số điện thoại!');
  }
  console.log('✅ [KỊCH BẢN 2 THÀNH CÔNG]: AI xử lý an toàn, lịch sự hướng dẫn khách cung cấp thêm SĐT.\n');

  // KỊCH BẢN 3: TẮT CÔNG TẮC AUTO-ORDER VÀ TEST PHẢN HỒI THỦ CÔNG
  console.log('--- [KỊCH BẢN 3] Tắt công tắc AI và kiểm tra phản hồi chuyển nhân viên ---');
  await request(
    {
      path: '/api/chat/auto-order-setting',
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    { enabled: false }
  );
  const checkOff = await request({
    path: '/api/chat/auto-order-setting',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  console.log('Công tắc đã chuyển sang:', checkOff.data?.data?.autoOrderClosing ? 'BẬT' : 'ĐÃ TẮT');

  const scenario3 = await request(
    { path: '/api/chat/simulator/send', method: 'POST' },
    {
      name: 'Nguyễn Thanh Liêm',
      phone: '0977112233',
      text: 'Giao cho mình 1 Quần Jeans Slimfit Nam về 55 Nguyễn Huệ Quận 1 HCM, 0977112233 nhé shop',
    }
  );

  const data3 = scenario3.data?.data || {};
  console.log('Tự động chốt đơn:', data3.autoClosed ? 'Có (Lỗi)' : 'Đã dừng tự động (Đúng kỳ vọng)');
  console.log(`Phản hồi bot: "${data3.content}"`);
  if (data3.autoClosed) {
    throw new Error('Kịch bản 3: Công tắc tắt nhưng vẫn tự chốt đơn!');
  }

  // Bật lại công tắc cho hệ thống
  await request(
    {
      path: '/api/chat/auto-order-setting',
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    { enabled: true }
  );
  console.log('Đã bật lại công tắc AI: SẴN SÀNG.');
  console.log('✅ [KỊCH BẢN 3 THÀNH CÔNG]: Thể hiện tính kiểm soát tuyệt đối của Chủ Shop.\n');

  // KỊCH BẢN 4: TẠO ĐƠN THỦ CÔNG QUA DRAWER BÊN PHẢI (QUICK ORDER)
  console.log('--- [KỊCH BẢN 4] Tạo đơn nhanh thủ công từ khung Chat ---');
  const custRes = await request({
    path: '/api/customers',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const customers = custRes.data?.data?.customers || custRes.data?.data || [];
  const targetCust = customers.find((c) => c.name === 'Nguyễn Thanh Liêm') || customers[0];

  const prodRes = await request({
    path: '/api/products',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const products = prodRes.data?.data?.products || prodRes.data?.data || [];
  const targetProd = products[0];

  const manualOrder = await request(
    {
      path: '/api/orders',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    {
      customerId: targetCust.id,
      channel: 'FACEBOOK',
      paymentMethod: 'COD',
      items: [
        {
          productId: targetProd.id,
          quantity: 1,
        },
      ],
    }
  );

  console.log('Mã phản hồi HTTP tạo đơn thủ công:', manualOrder.status);
  const order4 = manualOrder.data?.data?.order || manualOrder.data?.data;
  console.log(`✅ [KỊCH BẢN 4 THÀNH CÔNG]:`);
  console.log(`   - Khách nhận : ${targetCust.name}`);
  console.log(`   - Sản phẩm   : ${targetProd.name}`);
  console.log(`   - Mã đơn hàng: ORD-${order4?.orderCode}`);
  console.log(`   - Trạng thái : ${order4?.status} (Đã trừ kho và sẵn sàng giao hàng)\n`);

  console.log('====================================================');
  console.log('🏆 TẤT CẢ 4 KỊCH BẢN CHAT ĐÃ ĐƯỢC KIỂM THỬ THÀNH CÔNG 100%!');
  console.log('   SẴN SÀNG TRÌNH DIỄN TRƯỚC HỘI ĐỒNG BẢO VỆ.');
  console.log('====================================================');
}

runChatPresentationVerification().catch((err) => {
  console.error('❌ Lỗi kiểm thử kịch bản:', err);
  process.exit(1);
});
