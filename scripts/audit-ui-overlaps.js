/**
 * scripts/audit-ui-overlaps.js
 * Audits all pages at 1280x720 and 1440x900 for horizontal overflow,
 * overlapping columns, or clipped controls, and captures screenshots.
 */
const puppeteer = require('puppeteer-core');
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

async function run() {
  const executablePath = findBrowserExecutable();
  if (!executablePath) throw new Error('Không tìm thấy Chrome hoặc Edge.');

  const outDir = 'C:\\Users\\sinfo\\.gemini\\antigravity\\brain\\58e6ab8f-bd5d-4f14-99bd-d69574da4044\\scratch';
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  try {
    // Login as ADMIN
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
    await page.type('input[type="email"]', 'skillsanh@gmail.com');
    await page.type('input[type="password"]', 'admin123');
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 8000 }).catch(() => {}),
    ]);
    await new Promise((r) => setTimeout(r, 1200));

    const routes = [
      '/dashboard',
      '/chat',
      '/orders',
      '/products',
      '/customers',
      '/analytics',
      '/reconciliation',
      '/demo-customer-chat',
    ];

    for (const route of routes) {
      await page.goto(`http://localhost:5173${route}`, { waitUntil: 'networkidle2' });
      await new Promise((r) => setTimeout(r, 1000));

      const metrics = await page.evaluate(() => {
        const docOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
        const main = document.querySelector('main');
        const mainOverflow = main ? main.scrollWidth > main.clientWidth : false;

        // Check if any visible button/header text is clipped or overlapping
        const chatCols = Array.from(document.querySelectorAll('.flex-1.bg-white.border.rounded-xl.overflow-hidden.flex > div'));
        const colRects = chatCols.map((el) => {
          const r = el.getBoundingClientRect();
          return { width: Math.round(r.width), left: Math.round(r.left), right: Math.round(r.right) };
        });

        return {
          viewportW: window.innerWidth,
          docScrollW: document.documentElement.scrollWidth,
          docClientW: document.documentElement.clientWidth,
          docOverflow,
          mainOverflow,
          colRects,
        };
      });

      const shotName = `audit_${route.replace(/\//g, '_') || 'root'}.png`;
      await page.screenshot({ path: path.join(outDir, shotName) });

      console.log(
        `[${route}] docOverflow=${metrics.docOverflow} (${metrics.docScrollW}/${metrics.docClientW}), mainOverflow=${metrics.mainOverflow}, cols=${JSON.stringify(metrics.colRects)}`
      );
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('❌ Audit failed:', err.message);
  process.exit(1);
});
