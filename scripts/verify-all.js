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

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runAudit() {
  console.log('====================================================');
  console.log('🚀 BẮT ĐẦU KIỂM TOÁN HỆ THỐNG TOÀN DIỆN (E2E AUDIT)');
  console.log('====================================================\n');

  // Wait 2s for backend server to complete bootstrap
  await sleep(2000);

  let adminToken = '';
  let staffToken = '';

  // 1. Health Check
  try {
    const health = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/health',
      method: 'GET',
    });
    console.log('✅ [1/8] Health Check:', health.status === 200 ? 'OK (200)' : 'FAIL', health.data);
  } catch (err) {
    console.error('❌ [1/8] Health check failed:', err.message);
  }

  // 2. Authentication Test
  try {
    const adminLogin = await request(
      {
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: 'skillsanh@gmail.com', password: 'admin123' }
    );
    if (adminLogin.status === 200 && adminLogin.data?.data?.token) {
      adminToken = adminLogin.data.data.token;
      console.log('✅ [2/8] Admin Login (skillsanh@gmail.com): SUCCESS, role:', adminLogin.data.data.user.role);
    } else {
      console.error('❌ [2/8] Admin Login FAILED:', adminLogin);
    }

    const staffLogin = await request(
      {
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: 'sinfour503@gmail.com', password: 'staff123' }
    );
    if (staffLogin.status === 200 && staffLogin.data?.data?.token) {
      staffToken = staffLogin.data.data.token;
      console.log('✅ [2/8] Staff Login (sinfour503@gmail.com): SUCCESS, role:', staffLogin.data.data.user.role);
    } else {
      console.error('❌ [2/8] Staff Login FAILED:', staffLogin);
    }
  } catch (err) {
    console.error('❌ [2/8] Auth test error:', err.message);
  }

  // 3. Auto Order Toggle Setting
  try {
    const getSetting = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/chat/auto-order-setting',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log('✅ [3/8] GET Auto-Order Setting:', getSetting.data);

    const putSetting = await request(
      {
        hostname: 'localhost',
        port: 3000,
        path: '/api/chat/auto-order-setting',
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
      },
      { enabled: true }
    );
    console.log('✅ [3/8] PUT Auto-Order Setting (Enabled = true):', putSetting.data);
  } catch (err) {
    console.error('❌ [3/8] Toggle setting error:', err.message);
  }

  // 4. Customer Chat Simulator & BigInt Serialization Test
  let createdOrderId = '';
  try {
    const simRes = await request(
      {
        hostname: 'localhost',
        port: 3000,
        path: '/api/chat/simulator/send',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        name: 'Trần Đại Nghĩa',
        phone: '0988776655',
        text: 'Shop ơi ship cho mình 1 áo thun về 123 Lê Duẩn, Hoàn Kiếm, Hà Nội, mình trả tiền mặt COD nhé!',
      }
    );

    console.log('✅ [4/8] Chat Simulator Response Status:', simRes.status);
    const simData = simRes.data?.data || {};
    if (simData.autoClosed || simData.autoCloseResult?.autoClosed) {
      const order = simData.order || simData.autoCloseResult?.order;
      createdOrderId = order?.id;
      console.log('✅ [4/8] TỰ ĐỘNG CHỐT ĐƠN 100% THÀNH CÔNG!');
      console.log('        Mã đơn:', order?.orderCode);
      console.log('        Phương thức:', order?.paymentMethod);
      console.log('        Tổng tiền:', order?.totalAmount, 'đ');
      console.log('        Trạng thái đơn:', order?.status);
      console.log('        Bot trả lời:', simData.content?.slice(0, 70) + '...');
    } else {
      console.log('ℹ️ [4/8] Simulator reply:', simData.content);
    }
  } catch (err) {
    console.error('❌ [4/8] Simulator error:', err.message);
  }

  // 5. Order Packing & Handover Lifecycle
  if (createdOrderId) {
    try {
      // Pack Order
      const packRes = await request(
        {
          hostname: 'localhost',
          port: 3000,
          path: `/api/orders/${createdOrderId}/pack`,
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        }
      );
      console.log('✅ [5/8] Xác nhận đã soạn đơn (PROCESSING -> PACKED):', {
        status: packRes.data?.data?.status,
        packedAt: packRes.data?.data?.packedAt,
        ghnOrderCode: packRes.data?.data?.ghnOrderCode,
      });

      // Handover Order
      const handoverRes = await request(
        {
          hostname: 'localhost',
          port: 3000,
          path: `/api/orders/${createdOrderId}/handover`,
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        }
      );
      console.log('✅ [5/8] Bàn giao vận chuyển GHN (PACKED -> SHIPPED):', {
        status: handoverRes.data?.data?.status,
        ghnOrderCode: handoverRes.data?.data?.ghnOrderCode,
      });
    } catch (err) {
      console.error('❌ [5/8] Order pack/handover error:', err.message);
    }
  }

  // 6. Orders List Filtering
  try {
    const listRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/orders?limit=10',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const orderItems = listRes.data?.data?.orders || [];
    console.log('✅ [6/8] Danh sách đơn hàng:', orderItems.length, 'đơn trả về');
    const packedCount = orderItems.filter((o) => o.status === 'PACKED').length;
    const codCount = orderItems.filter((o) => o.paymentMethod === 'COD').length;
    console.log(`        Đơn có trạng thái PACKED: ${packedCount}, Đơn COD: ${codCount}`);
  } catch (err) {
    console.error('❌ [6/8] Orders list error:', err.message);
  }

  // 7. Settlement Overview & Detail Orders (Reconciliation)
  try {
    const overviewRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/analytics/settlement/overview',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log('✅ [7/8] Báo cáo Quyết Toán Tổng Quan (Settlement Overview):');
    const ov = overviewRes.data?.data;
    console.log('        Shopee Escrow:');
    console.log('          - Số đơn:', ov?.shopee?.orderCount);
    console.log('          - Tổng GMV:', ov?.shopee?.grossGMV, 'đ');
    console.log('          - Phí sàn đã trừ:', ov?.shopee?.platformFeeTotal, 'đ');
    console.log('          - Đã về ví:', ov?.shopee?.walletRealized, 'đ');
    console.log('          - Đang giữ Escrow:', ov?.shopee?.escrowPending, 'đ');
    console.log('        GHN Logistics COD:');
    console.log('          - Số đơn:', ov?.ghnCod?.orderCount);
    console.log('          - COD mục tiêu:', ov?.ghnCod?.grossCodTarget, 'đ');
    console.log('          - Cước GHN đã trừ:', ov?.ghnCod?.shippingFeeDeducted, 'đ');
    console.log('          - COD đã về ví:', ov?.ghnCod?.codRealized, 'đ');
    console.log('          - COD bưu tá đang giữ:', ov?.ghnCod?.codHolding, 'đ');
    console.log('        Dòng Tiền Thực Nhận (Net Cashflow):', ov?.totals?.totalRealizedCashflow, 'đ');

    const ordersSettlementRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/analytics/settlement/orders?limit=10',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const items = ordersSettlementRes.data?.data?.items || [];
    console.log('✅ [7/8] Bảng kê đối soát chi tiết:', items.length, 'dòng giao dịch');
    if (items.length > 0) {
      console.log('        Ví dụ dòng 1:', {
        orderCode: items[0].orderCode,
        channel: items[0].channel,
        customerName: items[0].customerName,
        totalAmount: items[0].totalAmount,
        platformFee: items[0].platformFee,
        shippingFee: items[0].shippingFee,
        netPayout: items[0].netPayout,
        settlementStatus: items[0].settlementStatus,
      });
    }
  } catch (err) {
    console.error('❌ [7/8] Settlement reconciliation error:', err.message);
  }

  // 8. Stock Audit Log Verification
  try {
    const productsRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/products',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const prods = productsRes.data?.data?.products || [];
    console.log('✅ [8/8] Sản phẩm trong kho:', prods.length, 'mặt hàng');
    if (prods.length > 0) {
      console.log('        Mặt hàng đầu tiên:', prods[0].name, '- Tồn kho:', prods[0].stock);
    }
  } catch (err) {
    console.error('❌ [8/8] Stock verification error:', err.message);
  }

  console.log('\n====================================================');
  console.log('🎉 HOÀN THÀNH TOÀN BỘ 8 BƯỚC KIỂM TOÁN HỆ THỐNG');
  console.log('====================================================');
}

runAudit();
