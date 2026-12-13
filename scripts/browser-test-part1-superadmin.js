/**
 * scripts/browser-test-part1-superadmin.js
 * Automated real-browser E2E test for Part 1: SUPER_ADMIN role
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
  if (!executablePath) {
    throw new Error('Không tìm thấy Chrome hoặc Edge trên máy.');
  }

  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  try {
    console.log('1️⃣ Mở trang http://localhost:5173/login ...');
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });

    // Login as SUPER_ADMIN
    await page.type('input[type="email"]', 'admin@omnichannel.vn');
    await page.type('input[type="password"]', 'admin123');
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 }).catch(() => {}),
    ]);
    await new Promise((r) => setTimeout(r, 1200));

    const urlAfterLogin = page.url();
    console.log('   URL sau khi đăng nhập:', urlAfterLogin);
    if (!urlAfterLogin.includes('/platform')) {
      throw new Error(`Kỳ vọng chuyển vào /platform nhưng lại ở ${urlAfterLogin}`);
    }
    console.log('   ✅ Đăng nhập SUPER_ADMIN & tự điều hướng về /platform thành công.');

    // Verify PlatformManagementPage content
    const bodyText = await page.evaluate(() => document.body.innerText);
    if (bodyText.includes('Đã xảy ra sự cố hiển thị')) {
      throw new Error('Trang /platform bị Error Boundary!');
    }
    console.log('   ✅ Giao diện /platform hiển thị bình thường, không có Error Boundary.');

    // Switch tabs: Users & Health
    const buttons = await page.$$('button');
    for (const btn of buttons) {
      const txt = await page.evaluate((el) => el.innerText, btn);
      if (txt.includes('Người dùng') || txt.includes('Tài khoản') || txt.includes('Health') || txt.includes('Trạng thái')) {
        await btn.click();
        await new Promise((r) => setTimeout(r, 400));
      }
    }
    console.log('   ✅ Chuyển đổi các tab trên /platform mượt mà.');

    // Verify RBAC block: try /analytics and /reconciliation
    await page.goto('http://localhost:5173/analytics', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));
    if (page.url().includes('/analytics')) {
      throw new Error('LỖI RBAC: SUPER_ADMIN vẫn truy cập được /analytics!');
    }
    console.log('   ✅ RBAC chặn truy cập /analytics thành công -> chuyển về:', page.url());

    await page.goto('http://localhost:5173/reconciliation', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));
    if (page.url().includes('/reconciliation')) {
      throw new Error('LỖI RBAC: SUPER_ADMIN vẫn truy cập được /reconciliation!');
    }
    console.log('   ✅ RBAC chặn truy cập /reconciliation thành công -> chuyển về:', page.url());

    if (pageErrors.length > 0) {
      throw new Error(`Có lỗi JS PageError: ${pageErrors.join(' | ')}`);
    }

    console.log('\n🎉 PHẦN 1 (SUPER_ADMIN) ĐẠT 100%!');
    if (consoleErrors.length > 0) {
      console.log('⚠️ Console warnings/errors:', consoleErrors.length);
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('❌ PHẦN 1 THẤT BẠI:', err.message);
  process.exit(1);
});

