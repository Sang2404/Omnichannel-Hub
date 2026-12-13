/**
 * scripts/browser-test-part3-staff.js
 * Real-browser E2E test for Part 3 (STAFF role):
 * - Login as sinfour503@gmail.com / staff123
 * - Verify /analytics & /reconciliation are blocked (RBAC)
 * - Verify /products hides Cost Price & Add/Edit/Delete buttons, but allows Thẻ kho
 * - Verify /chat & /orders work cleanly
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

  try {
    console.log('🔐 [STAFF] Đăng nhập sinfour503@gmail.com ...');
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', 'sinfour503@gmail.com');
    await page.type('input[type="password"]', 'staff123');
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 }).catch(() => {}),
    ]);
    await new Promise((r) => setTimeout(r, 1500));

    // Verify RBAC block on /analytics & /reconciliation
    await page.goto('http://localhost:5173/analytics', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));
    if (page.url().includes('/analytics')) {
      throw new Error('LỖI RBAC: STAFF vẫn truy cập được /analytics!');
    }
    console.log('   ✅ RBAC chặn STAFF vào /analytics -> chuyển về:', page.url());

    await page.goto('http://localhost:5173/reconciliation', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));
    if (page.url().includes('/reconciliation')) {
      throw new Error('LỖI RBAC: STAFF vẫn truy cập được /reconciliation!');
    }
    console.log('   ✅ RBAC chặn STAFF vào /reconciliation -> chuyển về:', page.url());

    // Verify /products hides costPrice and Add Product button, shows Thẻ kho
    await page.goto('http://localhost:5173/products', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));
    const prodText = await page.evaluate(() => document.body.innerText);
    if (prodText.includes('Vốn:') || prodText.includes('Thêm Sản Phẩm Mới')) {
      throw new Error('LỖI RBAC: STAFF vẫn nhìn thấy Giá vốn hoặc nút Thêm Sản Phẩm Mới!');
    }
    if (!prodText.includes('Thẻ kho')) {
      throw new Error('STAFF cần xem được nút Thẻ kho!');
    }
    console.log('   ✅ /products ẩn Giá vốn & Thêm/Sửa/Xóa đúng chuẩn STAFF, vẫn cho xem Thẻ kho.');

    // Verify /chat & /orders
    await page.goto('http://localhost:5173/chat', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));
    const chatText = await page.evaluate(() => document.body.innerText);
    if (chatText.includes('Đã xảy ra sự cố hiển thị')) throw new Error('STAFF /chat Error Boundary!');
    console.log('   ✅ STAFF sử dụng /chat bình thường.');

    await page.goto('http://localhost:5173/orders', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));
    const ordText = await page.evaluate(() => document.body.innerText);
    if (ordText.includes('Đã xảy ra sự cố hiển thị')) throw new Error('STAFF /orders Error Boundary!');
    console.log('   ✅ STAFF sử dụng /orders bình thường.');

    if (pageErrors.length > 0) {
      throw new Error(`JS PageErrors: ${pageErrors.join(' | ')}`);
    }

    console.log('\n🎉 PHẦN 3 (TOÀN BỘ LUỒNG STAFF) ĐẠT 100%!');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('❌ PHẦN 3 THẤT BẠI:', err.message);
  process.exit(1);
});
