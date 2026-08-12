#!/bin/bash

echo "==================================================="
echo "  در حال اجرای اپلیکیشن مدیریت مالی (Financely)..."
echo "==================================================="
echo ""

if [ ! -d "node_modules" ]; then
    echo "[!] پکیج‌ها نصب نشده‌اند. در حال نصب اولیه وابستگی‌ها..."
    npm install
    echo ""
fi

echo "[✓] در حال باز کردن مرورگر..."

if [[ "$OSTYPE" == "darwin"* ]]; then
    open http://localhost:3000 &
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    xdg-open http://localhost:3000 2>/dev/null || sensible-browser http://localhost:3000 2>/dev/null &
fi

echo "[✓] در حال اجرای سرور محلی..."
npm run dev
