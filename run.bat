@echo off
chcp 65001 > nul
title Financely App Launcher

echo ===================================================
echo   در حال اجرای اپلیکیشن مدیریت مالی (Financely)...
echo ===================================================
echo.

if not exist node_modules (
    echo [!] پکیج‌ها نصب نشده‌اند. در حال نصب اولیه وابستگی‌ها...
    call npm install
    echo.
)

echo [✓] در حال باز کردن مرورگر...
start http://localhost:3000

echo [✓] در حال اجرای سرور محلی...
call npm run dev

pause
