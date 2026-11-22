# start-dev.ps1 - Khởi chạy OmniHub một chạm bằng PowerShell
$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "   OMNIHUB - HỆ THỐNG QUẢN LÝ BÁN HÀNG ĐA KÊNH" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Kiểm tra Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[LỖI] Máy tính chưa cài đặt Node.js! Vui lòng tải từ https://nodejs.org" -ForegroundColor Red
    exit 1
}

# 2. Kiểm tra .env
if (-not (Test-Path ".env") -and (Test-Path ".env.example")) {
    Write-Host "[CẤU HÌNH] Đang tạo file .env từ .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
}

# 3. Kiểm tra dependencies Backend
if (-not (Test-Path "node_modules")) {
    Write-Host "[CÀI ĐẶT] Đang tải thư viện Backend (npm install)..." -ForegroundColor Yellow
    npm install
}

# 4. Kiểm tra dependencies Frontend
if (-not (Test-Path "frontend/node_modules")) {
    Write-Host "[CÀI ĐẶT] Đang tải thư viện Frontend (npm --prefix frontend install)..." -ForegroundColor Yellow
    npm --prefix frontend install
}

# 5. Sinh Prisma Client
Write-Host "[CƠ SỞ DỮ LIỆU] Đang biên dịch Prisma ORM Client..." -ForegroundColor Yellow
npx prisma generate | Out-Null

Write-Host ""
Write-Host "========================================================" -ForegroundColor Green
Write-Host "   HỆ THỐNG SẴN SÀNG TẠI CÁC ĐỊA CHỈ:" -ForegroundColor Green
Write-Host "   - Giao diện Web Quản trị  : http://localhost:5173" -ForegroundColor White
Write-Host "   - Giả lập Chat Khách Hàng : http://localhost:5173/demo-customer-chat" -ForegroundColor White
Write-Host "   - Máy chủ Backend API     : http://localhost:3000" -ForegroundColor White
Write-Host "   - Tài liệu Swagger API    : http://localhost:3000/api-docs" -ForegroundColor White
Write-Host "========================================================" -ForegroundColor Green
Write-Host ""
Write-Host "[MẸO] Nhấn Ctrl + C để dừng hệ thống bất kỳ lúc nào." -ForegroundColor DarkGray
Write-Host ""

node scripts/start-all.js
