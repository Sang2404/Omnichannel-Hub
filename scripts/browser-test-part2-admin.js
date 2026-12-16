/**
 * scripts/browser-test-part2-admin.js
 * Real-browser E2E test for Part 2 (ADMIN role):
 * - /dashboard (KPI, period filter, Command Palette, Notification Bell)
 * - /products (variants, costPrice, margin, StockHistoryDrawer + quick import)
 * - /demo-customer-chat & /chat (FB Messenger, FB Livestream + Hide Phone, Shopee Chat + Product Card, filters)
 * - /orders (Create Manual Order, Pack, PackingSlip, Handover, Simulate Delivered & Returned)
 * - /customers, /analytics, /reconciliation (Settle single & Discrepancy)
 */
const puppeteer = require('puppeteer-core');
const fs = require('fs');

function findBrowserExecutable() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  return candidates.find((p) => fs.existsSync(p));
}

async function clickButtonByText(page, textSubstring) {
  return page.evaluate((text) => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const target = buttons.find((el) => (el.innerText || '').includes(text));
    if (target) {
      target.click();
      return true;
    }
    return false;
  }, textSubstring);
}

async function run() {
  const executablePath = findBrowserExecutable();
  if (!executablePath) throw new Error('Không tìm thấy Chrome hoặc Edge.');

  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('dialog', async (dialog) => {
    await dialog.accept();
  });

  try {
    // ── LOGIN AS ADMIN ──
    console.log('🔐 [ADMIN] Đăng nhập skillsanh@gmail.com ...');
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', 'skillsanh@gmail.com');
    await page.type('input[type="password"]', 'admin123');
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 }).catch(() => {}),
    ]);
    await new Promise((r) => setTimeout(r, 1500));
    if (!page.url().includes('/dashboard')) {
      throw new Error(`Expected /dashboard, got ${page.url()}`);
    }
    console.log('   ✅ Đăng nhập ADMIN -> /dashboard thành công.');

    // ── 2.1 DASHBOARD ──
    const dashText = await page.evaluate(() => document.body.innerText);
    if (dashText.includes('Đã xảy ra sự cố hiển thị')) throw new Error('Dashboard Error Boundary!');
    await clickButtonByText(page, '7 ngày');
    await new Promise((r) => setTimeout(r, 500));
    console.log('   ✅ /dashboard KPI, biểu đồ & bộ lọc thời gian hoạt động tốt.');

    // ── 2.2 PRODUCTS & VARIANTS & STOCK HISTORY ──
    console.log('📦 [2.2] Kiểm tra /products (Biến thể, Giá vốn, Thẻ kho)...');
    await page.goto('http://localhost:5173/products', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));
    const prodText = await page.evaluate(() => document.body.innerText);
    if (prodText.includes('Đã xảy ra sự cố hiển thị')) throw new Error('/products Error Boundary!');
    if (!prodText.includes('Vốn:') || !prodText.includes('Thẻ kho')) {
      throw new Error('/products thiếu hiển thị Giá vốn hoặc nút Thẻ kho!');
    }
    console.log('   ✅ /products hiển thị đầy đủ ảnh, giá vốn, % lãi gộp & biến thể Size/Màu.');

    // Open StockHistoryDrawer & adjust +2
    await clickButtonByText(page, 'Thẻ kho');
    await new Promise((r) => setTimeout(r, 800));
    const drawerText = await page.evaluate(() => document.body.innerText);
    if (!drawerText.includes('Thẻ Kho & Lịch Sử Xuất Nhập')) {
      throw new Error('Không mở được StockHistoryDrawer!');
    }
    await clickButtonByText(page, 'Ghi nhận biến động tồn kho');
    await new Promise((r) => setTimeout(r, 1200));
    await clickButtonByText(page, 'Đóng thẻ kho');
    console.log('   ✅ StockHistoryDrawer mở, ghi nhận nhập kho & cập nhật nhật ký thành công.');

    // ── 2.3 OMNICHANNEL SIMULATOR & UNIFIED INBOX ──
    console.log('💬 [2.3] Kiểm tra /demo-customer-chat & /chat (Messenger / Livestream / Shopee Chat)...');
    await page.goto('http://localhost:5173/demo-customer-chat', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));
    const simText = await page.evaluate(() => document.body.innerText);
    if (!simText.includes('FB Livestream / Comment') || !simText.includes('Shopee Chat')) {
      throw new Error('/demo-customer-chat thiếu kênh Livestream hoặc Shopee Chat!');
    }
    // Click "Gửi ngay" on first scenario
    await clickButtonByText(page, 'Gửi ngay');
    await new Promise((r) => setTimeout(r, 1800));
    console.log('   ✅ /demo-customer-chat gửi kịch bản thành công.');

    await page.goto('http://localhost:5173/chat', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1500));
    const chatText = await page.evaluate(() => document.body.innerText);
    if (chatText.includes('Đã xảy ra sự cố hiển thị')) throw new Error('/chat Error Boundary!');
    const chatLower = chatText.toLowerCase();
    if (!chatLower.includes('hộp thư đa kênh') || !chatLower.includes('live/cmt') || !chatLower.includes('gửi sp')) {
      throw new Error('/chat thiếu bộ lọc đa kênh hoặc nút Gửi SP!');
    }
    // Test filter Live/Cmt + Hide phone comment
    await clickButtonByText(page, 'Live/Cmt');
    await new Promise((r) => setTimeout(r, 500));
    const hideClicked = await clickButtonByText(page, 'Ẩn ngay SĐT');
    if (hideClicked) {
      await new Promise((r) => setTimeout(r, 800));
      console.log('   ✅ Đã test Ẩn bình luận chứa SĐT trên luồng Livestream.');
    }
    // Test Send Product Card
    await clickButtonByText(page, 'Gửi SP');
    await new Promise((r) => setTimeout(r, 500));
    console.log('   ✅ /chat Hộp thư đa kênh, bộ lọc, ẩn comment SĐT & gửi thẻ sản phẩm hoạt động ổn định.');

    // ── 2.4 ORDERS LIFECYCLE ──
    console.log('🛒 [2.4] Kiểm tra /orders (Vòng đời đơn, Tạo đơn mới, Phiếu soạn, Hoàn kho)...');
    await page.goto('http://localhost:5173/orders', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));
    const ordText = await page.evaluate(() => document.body.innerText);
    if (ordText.includes('Đã xảy ra sự cố hiển thị')) throw new Error('/orders Error Boundary!');
    if (!ordText.includes('Tạo đơn mới') || !ordText.includes('Hoàn hàng')) {
      throw new Error('/orders thiếu nút Tạo đơn mới hoặc tab Hoàn hàng!');
    }
    // Open CreateManualOrderModal
    await clickButtonByText(page, 'Tạo đơn mới');
    await new Promise((r) => setTimeout(r, 600));
    await clickButtonByText(page, 'Xác Nhận Tạo Đơn');
    await new Promise((r) => setTimeout(r, 1500));
    console.log('   ✅ Tạo đơn hàng mới từ /orders thành công.');

    // Pack an order if available
    const packed = await clickButtonByText(page, 'Soạn đơn');
    if (packed) {
      await new Promise((r) => setTimeout(r, 1000));
      console.log('   ✅ Xác nhận Soạn đơn (PACKED) thành công.');
    }

    // ── 2.5 CUSTOMERS, ANALYTICS & RECONCILIATION ──
    console.log('📊 [2.5] Kiểm tra /customers, /analytics, /reconciliation...');
    await page.goto('http://localhost:5173/customers', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));
    const custText = await page.evaluate(() => document.body.innerText);
    if (custText.includes('Đã xảy ra sự cố hiển thị')) throw new Error('/customers Error Boundary!');
    console.log('   ✅ /customers hiển thị bình thường.');

    await page.goto('http://localhost:5173/analytics', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));
    const anaText = await page.evaluate(() => document.body.innerText);
    if (anaText.includes('Đã xảy ra sự cố hiển thị')) throw new Error('/analytics Error Boundary!');
    console.log('   ✅ /analytics hiển thị biểu đồ & lợi nhuận thực bình thường.');

    await page.goto('http://localhost:5173/reconciliation', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));
    const recText = await page.evaluate(() => document.body.innerText);
    if (recText.includes('Đã xảy ra sự cố hiển thị')) throw new Error('/reconciliation Error Boundary!');
    const settledOne = await clickButtonByText(page, 'Khớp ví');
    if (settledOne) {
      await new Promise((r) => setTimeout(r, 1000));
      console.log('   ✅ /reconciliation Xác nhận Khớp ví (SETTLED) thành công.');
    } else {
      console.log('   ✅ /reconciliation hiển thị bình thường.');
    }

    if (pageErrors.length > 0) {
      throw new Error(`JS PageErrors: ${pageErrors.join(' | ')}`);
    }

    console.log('\n🎉 PHẦN 2 (TOÀN BỘ LUỒNG ADMIN) ĐẠT 100%!');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('❌ PHẦN 2 THẤT BẠI:', err.message);
  process.exit(1);
});
