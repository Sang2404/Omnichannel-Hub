/**
 * scripts/start-all.js
 * Script khởi chạy đồng thời cả Backend (port 3000) và Frontend (port 5173).
 * Tự động quản lý tiến trình, hiển thị log có màu và dừng toàn bộ khi nhấn Ctrl + C.
 */
const { spawn } = require('child_process');
const path = require('path');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

console.log('====================================================');
console.log('🚀 KHỞI ĐỘNG HỆ THỐNG OMNIHUB ĐA KÊNH TOÀN DIỆN');
console.log('====================================================');
console.log('📡 Backend API Server : http://localhost:3000');
console.log('📖 Swagger Docs       : http://localhost:3000/api-docs');
console.log('💻 Frontend Web App   : http://localhost:5173');
console.log('🤖 Giả lập Chat Khách : http://localhost:5173/demo-customer-chat');
console.log('----------------------------------------------------');
console.log('👉 Nhấn Ctrl + C để dừng tất cả tiến trình.\n');

// 0. Tự động đồng bộ cấu trúc Schema v2 (Idempotent) nếu DB khả dụng
const migrator = spawn('node', ['scripts/migrate-omnihub-v2.js'], {
  cwd: path.resolve(__dirname, '..'),
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: true,
});
migrator.stdout.on('data', (d) => {
  const txt = d.toString().trim();
  if (txt) console.log(`\x1b[35m[DB Schema]\x1b[0m ${txt}`);
});

// 1. Khởi chạy Backend (Port 3000)
const backend = spawn(npmCmd, ['start'], {
  cwd: path.resolve(__dirname, '..'),
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: true,
});

backend.stdout.on('data', (data) => {
  const lines = data.toString().trim().split('\n');
  for (const line of lines) {
    if (line.trim()) {
      console.log(`\x1b[36m[Backend]\x1b[0m ${line.trim()}`);
    }
  }
});

backend.stderr.on('data', (data) => {
  const lines = data.toString().trim().split('\n');
  for (const line of lines) {
    if (line.trim()) {
      console.error(`\x1b[31m[Backend Error]\x1b[0m ${line.trim()}`);
    }
  }
});

// 2. Khởi chạy Frontend (Port 5173)
const frontend = spawn(npmCmd, ['--prefix', 'frontend', 'run', 'dev'], {
  cwd: path.resolve(__dirname, '..'),
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: true,
});

frontend.stdout.on('data', (data) => {
  const lines = data.toString().trim().split('\n');
  for (const line of lines) {
    if (line.trim()) {
      console.log(`\x1b[32m[Frontend]\x1b[0m ${line.trim()}`);
    }
  }
});

frontend.stderr.on('data', (data) => {
  const lines = data.toString().trim().split('\n');
  for (const line of lines) {
    if (line.trim()) {
      console.error(`\x1b[33m[Frontend Info]\x1b[0m ${line.trim()}`);
    }
  }
});

// 3. Xử lý tắt tiến trình mượt mà (Graceful Shutdown)
function cleanup() {
  console.log('\n🛑 Đang tắt toàn bộ tiến trình OmniHub...');
  if (isWin) {
    try {
      spawn('taskkill', ['/pid', backend.pid, '/f', '/t'], { stdio: 'ignore' });
      spawn('taskkill', ['/pid', frontend.pid, '/f', '/t'], { stdio: 'ignore' });
    } catch (e) {}
  } else {
    backend.kill('SIGINT');
    frontend.kill('SIGINT');
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
