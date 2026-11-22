@echo off
chcp 65001 > nul
title OmniHub Multi-Channel Commerce Hub - One-Click Launcher

echo ========================================================
echo    OMNIHUB - HỆ THỐNG QUẢN LÝ BÁN HÀNG ĐA KÊNH
echo ========================================================
echo.

:: 1. Kiểm tra môi trường Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [LỖI] Máy tính chưa cài đặt Node.js! Vui lòng cài đặt Node.js phiên bản 18+ từ https://nodejs.org
    pause
    exit /b 1
)

:: 2. Kiểm tra file cấu hình .env
if not exist ".env" (
    if exist ".env.example" (
        echo [CẤU HÌNH] Đang tự động tạo file .env từ .env.example...
        copy .env.example .env > nul
    )
)

:: 3. Kiểm tra dependencies Backend
if not exist "node_modules\" (
    echo [CÀI ĐẶT] Đang tải thư viện Backend (npm install)...
    call npm install
)

:: 4. Kiểm tra dependencies Frontend
if not exist "frontend\node_modules\" (
    echo [CÀI ĐẶT] Đang tải thư viện Frontend (npm --prefix frontend install)...
    call npm --prefix frontend install
)

:: 5. Khởi tạo Prisma Client
echo [CƠ SỞ DỮ LIỆU] Đang biên dịch Prisma ORM Client...
call npx prisma generate > nul 2>nul

:: 6. Khởi chạy toàn bộ hệ thống song song
echo.
echo ========================================================
echo    HỆ THỐNG SẴN SÀNG TẠI CÁC ĐỊA CHỈ:
echo    - Giao diện Web Quản trị  : http://localhost:5173
echo    - Giả lập Chat Khách Hàng : http://localhost:5173/demo-customer-chat
echo    - Máy chủ Backend API     : http://localhost:3000
echo    - Tài liệu Swagger API    : http://localhost:3000/api-docs
echo ========================================================
echo.
echo [MẸO] Nhấn tổ hợp phím Ctrl + C để dừng toàn bộ hệ thống khi hoàn tất.
echo.

node scripts/start-all.js
pause
