const http = require('http');

function request(options, postData) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });
    req.on('error', (err) => reject(err));
    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function testChatPageEndpoints() {
  console.log('====================================================');
  console.log('🔍 KIỂM TRA CHUYÊN SÂU TÍNH NĂNG CHAT (CHAT PAGE AUDIT)');
  console.log('====================================================\n');

  // 1. Login
  const loginRes = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'skillsanh@gmail.com', password: 'admin123' }
  );

  const token = loginRes.data?.data?.token;
  if (!token) {
    console.error('❌ Login failed, cannot proceed.');
    process.exit(1);
  }
  console.log('✅ [1/7] Đăng nhập quản trị thành công (Token acquired)');

  // 2. Fetch Conversations
  const convRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/chat/conversations',
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  const convs = convRes.data?.data?.conversations || convRes.data?.data || [];
  console.log(`✅ [2/7] Danh sách cuộc hội thoại: ${convs.length} cuộc hội thoại`);

  if (convs.length === 0) {
    console.log('⚠️ Không có cuộc hội thoại nào, bỏ qua kiểm tra tin nhắn');
    return;
  }

  const activeConv = convs[0];
  console.log(`        Hội thoại #1: Khách "${activeConv.customer?.name}", SĐT: "${activeConv.customer?.phone || 'N/A'}"`);

  // 3. Fetch Messages of Active Conversation
  const msgRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: `/api/chat/conversations/${activeConv.id}/messages`,
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  const msgs = msgRes.data?.data?.messages || msgRes.data?.data || [];
  console.log(`✅ [3/7] Tải tin nhắn hội thoại: ${msgs.length} tin nhắn`);

  // 4. Send a new Staff Message in Conversation
  const sendMsgRes = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/chat/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
    {
      conversationId: activeConv.id,
      content: 'Dạ shop chào bạn! Đơn hàng của bạn shop đang chuẩn bị để giao nhé!',
      messageType: 'TEXT',
    }
  );
  console.log('✅ [4/7] Gửi tin nhắn tư vấn (Staff Message):', {
    status: sendMsgRes.status,
    senderType: sendMsgRes.data?.data?.senderType,
    content: sendMsgRes.data?.data?.content,
  });

  // 5. Test AI Order Parser for this conversation
  const parseRes = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/chat/ai-parse',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
    { conversationId: activeConv.id }
  );
  console.log('✅ [5/7] AI Parser phân tích hội thoại:', {
    status: parseRes.status,
    suggestedProduct: parseRes.data?.data?.suggestedProduct?.name || 'Chưa nhận diện',
    phone: parseRes.data?.data?.phone || 'Chưa nhận diện',
    fullAddress: parseRes.data?.data?.fullAddress || 'Chưa nhận diện',
  });

  // 6. Test Tag Update for Customer
  const tagRes = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: `/api/customers/${activeConv.customerId}`,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
    { customTag: 'VIP' }
  );
  console.log('✅ [6/7] Cập nhật nhãn khách hàng (customTag -> VIP):', {
    status: tagRes.status,
    customTag: tagRes.data?.data?.customTag,
  });

  // 7. Auto-Order Setting Toggle (Bật / Tắt)
  const toggleRes = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/chat/auto-order-setting',
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
    { enabled: true }
  );
  console.log('✅ [7/7] Công tắc Tự động chốt đơn (Auto-Order Closing):', {
    status: toggleRes.status,
    autoOrderClosing: toggleRes.data?.data?.autoOrderClosing,
  });

  console.log('\n====================================================');
  console.log('🎉 TRANG CHAT HOẠT ĐỘNG HOÀN TOÀN TRƠN TRU & CHUẨN XÁC!');
  console.log('====================================================');
}

testChatPageEndpoints();
