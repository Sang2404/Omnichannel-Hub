/**
 * scripts/record-e2e-demo-video.js
 * Records a full real-browser E2E test video across SUPER_ADMIN, ADMIN, and STAFF roles.
 */
const puppeteer = require('puppeteer-core');
const { PuppeteerScreenRecorder } = require('puppeteer-screen-recorder');
const fs = require('fs');
const path = require('path');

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
  const buttons = await page.$$('button');
  for (const btn of buttons) {
    const txt = await page.evaluate((el) => el.innerText || '', btn);
    if (txt.includes(textSubstring)) {
      await btn.click();
      return true;
    }
  }
  return false;
}

async function run() {
  const executablePath = findBrowserExecutable();
  if (!executablePath) throw new Error('Không tìm thấy Chrome hoặc Edge.');

  const outDir = path.resolve(__dirname, '../logs');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const videoPath = path.join(outDir, 'omnihub_e2e_test_recording.mp4');

  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  page.on('dialog', async (d) => d.accept());

  const recorder = new PuppeteerScreenRecorder(page, {
    followNewTab: true,
    fps: 15,
    videoFrame: { width: 1280, height: 720 },
  });

  await recorder.start(videoPath);
  console.log('🎥 Đang quay video kiểm thử tại:', videoPath);

  try {
    // 1. SUPER_ADMIN
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', 'admin@omnichannel.vn');
    await page.type('input[type="password"]', 'admin123');
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 8000 }).catch(() => {}),
    ]);
    await new Promise((r) => setTimeout(r, 1200));

    // 2. ADMIN
    await page.evaluate(() => localStorage.clear());
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', 'skillsanh@gmail.com');
    await page.type('input[type="password"]', 'admin123');
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 8000 }).catch(() => {}),
    ]);
    await new Promise((r) => setTimeout(r, 1400));

    // Products & StockHistoryDrawer
    await page.goto('http://localhost:5173/products', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));
    await clickButtonByText(page, 'Thẻ kho');
    await new Promise((r) => setTimeout(r, 1200));
    await clickButtonByText(page, 'Đóng thẻ kho');

    // Simulator & Unified Chat
    await page.goto('http://localhost:5173/demo-customer-chat', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));
    await clickButtonByText(page, 'Gửi ngay');
    await new Promise((r) => setTimeout(r, 1500));

    await page.goto('http://localhost:5173/chat', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1500));
    await clickButtonByText(page, 'Live/Cmt');
    await new Promise((r) => setTimeout(r, 1000));

    // Orders & CreateManualOrderModal
    await page.goto('http://localhost:5173/orders', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));
    await clickButtonByText(page, 'Tạo đơn mới');
    await new Promise((r) => setTimeout(r, 1000));
    await clickButtonByText(page, 'Xác Nhận Tạo Đơn');
    await new Promise((r) => setTimeout(r, 1200));

    // Analytics & Reconciliation
    await page.goto('http://localhost:5173/analytics', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));
    await page.goto('http://localhost:5173/reconciliation', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));

    // 3. STAFF
    await page.evaluate(() => localStorage.clear());
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', 'sinfour503@gmail.com');
    await page.type('input[type="password"]', 'staff123');
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 8000 }).catch(() => {}),
    ]);
    await new Promise((r) => setTimeout(r, 1200));
    await page.goto('http://localhost:5173/products', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1200));

    console.log('✅ Hoàn tất quay video kiểm thử E2E!');
  } finally {
    await recorder.stop();
    await browser.close();
  }
}

run().catch((err) => {
  console.error('❌ Lỗi quay video:', err.message);
  process.exit(1);
});
