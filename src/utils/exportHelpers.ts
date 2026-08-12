import { toPng, toCanvas } from 'html-to-image';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { CurrencyUnit, NumberStyle, Transaction } from '../types';
import { formatCurrency, formatTransactionAmount, toPersianDigits } from './formatters';

export type ExportStatusCallback = (status: {
  type: 'loading' | 'success' | 'error';
  title: string;
  message: string;
  format?: 'pdf' | 'png' | 'excel' | 'csv' | 'html';
}) => void;

// Helper to filter out elements marked as no-print
const isPrintableNode = (node: Node): boolean => {
  if (node instanceof HTMLElement) {
    if (node.classList.contains('no-print')) return false;
  }
  return true;
};

// Helper to capture DOM element as an HTMLCanvasElement
async function captureElementCanvas(element: HTMLElement): Promise<HTMLCanvasElement> {
  // Primary attempt: html-to-image toCanvas (uses browser's native rendering engine via SVG foreignObject)
  try {
    const canvas = await toCanvas(element, {
      backgroundColor: '#ffffff',
      filter: isPrintableNode,
      pixelRatio: 2,
      cacheBust: true,
      skipFonts: true,
    });
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      return canvas;
    }
  } catch (e1) {
    console.warn('toCanvas capture failed, trying html2canvas fallback:', e1);
  }

  // Fallback attempt: html2canvas
  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      ignoreElements: (el) => el.classList.contains('no-print'),
      onclone: (clonedDoc) => {
        // Fix badge alignment in cloned DOM for html2canvas if fallback is used
        const badges = clonedDoc.querySelectorAll('span.rounded-full');
        badges.forEach((b) => {
          if (b instanceof HTMLElement) {
            b.style.display = 'inline-flex';
            b.style.alignItems = 'center';
            b.style.justifyContent = 'center';
            b.style.paddingTop = '2px';
            b.style.paddingBottom = '4px';
            b.style.lineHeight = '1';
          }
        });
      },
    });
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      return canvas;
    }
  } catch (e2) {
    console.warn('html2canvas capture failed:', e2);
  }

  throw new Error('عدم امکان گرفتن تصویر از صفحه.');
}

// PNG Export
export async function exportToPNG(
  elementId: string,
  filename = 'financely-report.png',
  onStatusChange?: ExportStatusCallback
): Promise<void> {
  onStatusChange?.({
    type: 'loading',
    title: 'در حال آماده‌سازی تصویر PNG',
    message: 'در حال پردازش چیدمان و تبدیل صفحه به تصویر باکیفیت...',
    format: 'png',
  });

  const element = document.getElementById(elementId);
  if (!element) {
    onStatusChange?.({
      type: 'error',
      title: 'خطا در تولید تصویر',
      message: 'عنصر مورد نظر برای خروجی تصویر یافت نشد.',
      format: 'png',
    });
    return;
  }

  try {
    const canvas = await captureElementCanvas(element);
    const dataUrl = canvas.toDataURL('image/png', 1.0);

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    onStatusChange?.({
      type: 'success',
      title: 'تصویر PNG آماده و دانلود شد',
      message: 'فایل تصویری با موفقیت در دستگاه شما ذخیره گردید.',
      format: 'png',
    });
  } catch (err) {
    console.error('Export PNG failed:', err);
    onStatusChange?.({
      type: 'error',
      title: 'خطا در خروجی تصویر',
      message: 'تولید فایل تصویر با خطا مواجه شد.',
      format: 'png',
    });
  }
}


// Helper canvas for repeating table header on page 2+
function createPdfPage2HeaderCanvas(
  widthPx: number,
  currencyUnit: CurrencyUnit = 'TOMAN'
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const heightPx = Math.round(widthPx * (28 / 190)); // 28mm height ratio
  canvas.width = widthPx;
  canvas.height = heightPx;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, widthPx, heightPx);

    // Top Header text
    const fontSizeTop = Math.round(heightPx * 0.16);
    ctx.font = `bold ${fontSizeTop}px Vazirmatn, Tahoma, sans-serif`;

    // Title right
    ctx.fillStyle = '#004394';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('گزارش جامع مالی (ادامه تراکنش‌ها)', widthPx * 0.98, heightPx * 0.22);

    // Logo left
    ctx.fillStyle = '#005ac1';
    ctx.textAlign = 'left';
    ctx.fillText('Financely 🏛️', widthPx * 0.02, heightPx * 0.22);

    // Divider line
    ctx.strokeStyle = '#e0e2eb';
    ctx.lineWidth = Math.max(1, Math.round(widthPx * 0.001));
    ctx.beginPath();
    ctx.moveTo(widthPx * 0.01, heightPx * 0.44);
    ctx.lineTo(widthPx * 0.99, heightPx * 0.44);
    ctx.stroke();

    // Table Header rounded box
    const boxY = heightPx * 0.52;
    const boxH = heightPx * 0.44;
    const radius = Math.round(widthPx * 0.01);

    ctx.fillStyle = '#f2f3fc';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(0, boxY, widthPx, boxH, radius);
    } else {
      ctx.rect(0, boxY, widthPx, boxH);
    }
    ctx.fill();

    // Table Column Labels
    const unitLabel = currencyUnit === 'RIAL' ? 'ریال' : 'تومان';
    const fontSizeTable = Math.round(heightPx * 0.14);
    ctx.font = `bold ${fontSizeTable}px Vazirmatn, Tahoma, sans-serif`;
    ctx.fillStyle = '#424753';
    ctx.textBaseline = 'middle';
    const labelY = boxY + boxH / 2;

    // Date col
    ctx.textAlign = 'right';
    ctx.fillText('تاریخ', widthPx * 0.96, labelY);

    // Title / Desc col
    ctx.fillText('شرح تراکنش', widthPx * 0.72, labelY);

    // Type / Category col
    ctx.textAlign = 'center';
    ctx.fillText('نوع / دسته‌بندی', widthPx * 0.38, labelY);

    // Amount col
    ctx.textAlign = 'left';
    ctx.fillText(`مبلغ (${unitLabel})`, widthPx * 0.04, labelY);
  }

  return canvas;
}

// Helper canvas for fixed footer on ALL pages (showing only page number)
function createPdfFooterCanvas(
  widthPx: number,
  currentPage: number,
  totalPages: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const heightPx = Math.round(widthPx * (14 / 190)); // 14mm height ratio
  canvas.width = widthPx;
  canvas.height = heightPx;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, widthPx, heightPx);

    // Top border line
    ctx.strokeStyle = '#e0e2eb';
    ctx.lineWidth = Math.max(1, Math.round(widthPx * 0.0012));
    ctx.beginPath();
    ctx.moveTo(widthPx * 0.01, heightPx * 0.12);
    ctx.lineTo(widthPx * 0.99, heightPx * 0.12);
    ctx.stroke();

    const fontSize = Math.round(heightPx * 0.18);
    const textY = heightPx * 0.6;

    // Center text: Page X of Y
    const pageText = `صفحه ${toPersianDigits(currentPage)} از ${toPersianDigits(totalPages)}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${fontSize}px Vazirmatn, Tahoma, sans-serif`;
    ctx.fillStyle = '#5c606b';
    ctx.fillText(pageText, widthPx * 0.5, textY);
  }

  return canvas;
}

// PDF Export using jsPDF with professional multi-page layout, fixed header & footer
export async function exportToPDF(
  elementId: string,
  filename = 'financely-report.pdf',
  currencyUnit: CurrencyUnit = 'TOMAN',
  onStatusChange?: ExportStatusCallback
): Promise<void> {
  onStatusChange?.({
    type: 'loading',
    title: 'در حال تولید فایل PDF',
    message: 'در حال پردازش صفحه‌بندی، رندر سربرگ‌ها و تولید خروجی استاندارد...',
    format: 'pdf',
  });

  const element = document.getElementById(elementId);
  if (!element) {
    onStatusChange?.({
      type: 'error',
      title: 'خطا در تولید PDF',
      message: 'عنصر مورد نظر برای خروجی PDF یافت نشد.',
      format: 'pdf',
    });
    return;
  }

  try {
    const canvas = await captureElementCanvas(element);


    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pdfPageWidth = pdf.internal.pageSize.getWidth(); // 210 mm
    const pdfPageHeight = pdf.internal.pageSize.getHeight(); // 297 mm

    const marginX = 10; // 10mm left/right margin
    const contentPdfWidth = pdfPageWidth - marginX * 2; // 190 mm

    // Fixed PDF Heights (in mm)
    const pdfFooterHeight = 16; // 16mm footer zone
    const contentBottomGap = 8; // 8mm whitespace gap between content and footer line
    const safeContentMaxY = pdfPageHeight - 10 - pdfFooterHeight - contentBottomGap; // 297 - 10 - 16 - 8 = 263mm

    // Page 1 geometry
    const marginTopP1 = 10; // 10mm top margin for Page 1
    const maxPage1ContentHeight = safeContentMaxY - marginTopP1; // 253mm

    // Page 2+ geometry
    const p2HeaderPdfHeight = 28; // 28mm repeating header
    const marginTopP2 = 10 + p2HeaderPdfHeight + 4; // 42mm top margin for Page 2+
    const maxPage2ContentHeight = safeContentMaxY - marginTopP2; // 221mm

    // Canvas pixels per PDF mm
    const pxPerMm = canvas.width / contentPdfWidth;

    // Convert PDF mm heights to canvas pixel limits
    const maxP1CanvasHeight = maxPage1ContentHeight * pxPerMm;
    const maxP2CanvasHeight = maxPage2ContentHeight * pxPerMm;

    // Find all atomic child elements inside container that shouldn't be sliced across page breaks
    const containerRect = element.getBoundingClientRect();
    const childElements = Array.from(
      element.querySelectorAll('tr, .card, header, .header, .footer, .avoid-break')
    );

    // Map elements to canvas Y coordinates (top and bottom)
    const atomicItems: { top: number; bottom: number }[] = [];
    childElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.height > 0 && element.clientHeight > 0) {
        const topPx = rect.top - containerRect.top;
        const bottomPx = rect.bottom - containerRect.top;

        const topCanvasY = (topPx / element.clientHeight) * canvas.height;
        const bottomCanvasY = (bottomPx / element.clientHeight) * canvas.height;

        if (bottomCanvasY - topCanvasY < maxP1CanvasHeight) {
          atomicItems.push({ top: topCanvasY, bottom: bottomCanvasY });
        }
      }
    });

    // Step 1: Calculate Page Slices cleanly
    const pageSlices: {
      pageIndex: number;
      startY: number;
      sliceHeight: number;
      isPage1: boolean;
    }[] = [];

    let currentY = 0;
    let pageCount = 0;

    while (currentY < canvas.height - 2) {
      const isPage1 = pageCount === 0;
      const maxSliceCanvasHeight = isPage1 ? maxP1CanvasHeight : maxP2CanvasHeight;

      const idealEndY = currentY + maxSliceCanvasHeight;
      let actualEndY = idealEndY;

      if (idealEndY >= canvas.height) {
        actualEndY = canvas.height;
      } else {
        // Find items that intersect idealEndY
        const intersectingItems = atomicItems.filter(
          (item) => item.top < idealEndY && item.bottom > idealEndY
        );

        if (intersectingItems.length > 0) {
          const minTop = Math.min(...intersectingItems.map((item) => item.top));
          // If moving back up gives us a valid non-empty slice
          if (minTop - currentY > maxSliceCanvasHeight * 0.15) {
            actualEndY = Math.max(currentY + 10, minTop - 4);
          }
        }
      }

      const sliceHeight = Math.max(1, Math.min(canvas.height - currentY, actualEndY - currentY));

      pageSlices.push({
        pageIndex: pageCount,
        startY: currentY,
        sliceHeight,
        isPage1,
      });

      currentY += sliceHeight;
      pageCount++;
    }

    const totalPages = pageSlices.length;

    // Create Page 2+ header canvas and Footer canvas
    const p2HeaderCanvas = createPdfPage2HeaderCanvas(canvas.width, currencyUnit);
    const p2HeaderImgData = p2HeaderCanvas.toDataURL('image/png', 1.0);

    // Step 2: Render each page slice onto PDF
    pageSlices.forEach((slice, index) => {
      if (index > 0) {
        pdf.addPage();
      }

      // Crop canvas slice for this page
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = Math.ceil(slice.sliceHeight);

      const sliceCtx = sliceCanvas.getContext('2d');
      if (sliceCtx) {
        sliceCtx.fillStyle = '#ffffff';
        sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        sliceCtx.drawImage(
          canvas,
          0,
          slice.startY,
          canvas.width,
          slice.sliceHeight,
          0,
          0,
          canvas.width,
          slice.sliceHeight
        );
      }

      const sliceImgData = sliceCanvas.toDataURL('image/png', 1.0);
      const slicePdfHeight = (slice.sliceHeight / canvas.width) * contentPdfWidth;

      if (slice.isPage1) {
        // Render Page 1 content slice
        pdf.addImage(
          sliceImgData,
          'PNG',
          marginX,
          marginTopP1,
          contentPdfWidth,
          slicePdfHeight,
          undefined,
          'FAST'
        );
      } else {
        // Render Page 2+ Top Header
        pdf.addImage(
          p2HeaderImgData,
          'PNG',
          marginX,
          10,
          contentPdfWidth,
          p2HeaderPdfHeight,
          undefined,
          'FAST'
        );

        // Render Page 2+ Content Slice right below header
        pdf.addImage(
          sliceImgData,
          'PNG',
          marginX,
          marginTopP2,
          contentPdfWidth,
          slicePdfHeight,
          undefined,
          'FAST'
        );
      }

      // Render Fixed Footer on EVERY Page
      const footerCanvas = createPdfFooterCanvas(
        canvas.width,
        index + 1,
        totalPages
      );
      const footerImgData = footerCanvas.toDataURL('image/png', 1.0);

      pdf.addImage(
        footerImgData,
        'PNG',
        marginX,
        297 - 10 - pdfFooterHeight, // 271mm
        contentPdfWidth,
        pdfFooterHeight,
        undefined,
        'FAST'
      );
    });

    pdf.save(filename);

    onStatusChange?.({
      type: 'success',
      title: 'فایل PDF آماده و دانلود شد',
      message: 'گزارش مالی با موفقیت در قالب فایل PDF ذخیره شد.',
      format: 'pdf',
    });
  } catch (err) {
    console.error('Export PDF failed:', err);
    onStatusChange?.({
      type: 'error',
      title: 'خطا در دانلود فایل PDF',
      message: 'مشکلی در تولید فایل PDF گزارش رخ داد.',
      format: 'pdf',
    });
  }
}

// HTML Standalone Document Export
export function exportToHTML(
  transactions: Transaction[],
  totals: { balance: number; income: number; expense: number },
  scope: string = 'all',
  currencyUnit: CurrencyUnit = 'TOMAN',
  numberStyle: NumberStyle = 'persian',
  onStatusChange?: ExportStatusCallback
): void {
  onStatusChange?.({
    type: 'loading',
    title: 'در حال دریافت فایل HTML',
    message: 'در حال بسته‌بندی داده‌ها و چیدمان سند HTML...',
    format: 'html',
  });

  try {
    const filtered = transactions.filter((t) => {
      if (scope === 'income') return t.type === 'income';
      if (scope === 'expense') return t.type === 'expense';
      return true;
    });

    const nowString = new Date().toLocaleDateString('fa-IR');
    const unitLabel = currencyUnit === 'RIAL' ? 'ریال' : 'تومان';

    const rows = filtered
      .map(
        (t) => `
        <tr style="border-bottom: 1px solid #e2e8f0; text-align: right;">
          <td style="padding: 12px; font-size: 14px; vertical-align: middle;">${t.date}</td>
          <td style="padding: 12px; font-size: 14px; font-weight: 500; vertical-align: middle;">
            <div>${t.title}</div>
            ${t.description ? `<div style="font-size: 11px; color: #727784; font-weight: normal; margin-top: 2px;">${t.description}</div>` : ''}
          </td>
          <td style="padding: 12px; font-size: 13px; text-align: center; vertical-align: middle;">
            <span style="display: inline-flex; align-items: center; justify-content: center; text-align: center; padding: 4px 14px; border-radius: 9999px; font-size: 12px; font-weight: 700; line-height: 1; vertical-align: middle; background-color: ${
              t.type === 'income' ? '#dcfce7' : '#fee2e2'
            }; color: ${t.type === 'income' ? '#166534' : '#991b1b'}; min-height: 24px;">
              ${t.category}
            </span>
          </td>
          <td style="padding: 12px; font-size: 14px; font-weight: 700; color: ${
            t.type === 'income' ? '#006e2e' : '#ba1a1a'
          }; text-align: left; vertical-align: middle;">
            ${formatTransactionAmount(t.amount, t.type, currencyUnit, numberStyle)}
          </td>
        </tr>
      `
      )
      .join('');

    const htmlContent = `
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>گزارش مالی Financely - ${nowString}</title>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Vazirmatn', sans-serif;
      background-color: #f9f9ff;
      color: #181c22;
      margin: 0;
      padding: 32px;
      direction: rtl;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
      background: #ffffff;
      padding: 32px;
      border-radius: 20px;
      border: 1px solid #e0e2eb;
      box-shadow: 0 4px 20px rgba(0,0,0,0.05);
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #ecedf6;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .logo {
      font-size: 24px;
      font-weight: 800;
      color: #004394;
      margin-top: 8px;
    }
    .cards {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-bottom: 32px;
    }
    .card {
      padding: 16px;
      border-radius: 16px;
      text-align: center;
    }
    .card-balance { background: #005ac1; color: white; }
    .card-income { background: #93f9a2; color: #002109; }
    .card-expense { background: #ffdad5; color: #410002; }
    .card-val { font-size: 20px; font-weight: 700; margin-top: 8px; }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      background: #f2f3fc;
      padding: 12px;
      text-align: right;
      font-size: 13px;
      color: #424753;
      border-bottom: 2px solid #e0e2eb;
    }
    .footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid #e0e2eb;
      text-align: center;
      font-size: 12px;
      color: #727784;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin:0 auto; font-size: 24px; color: #004394; text-align: center;">گزارش جامع مالی</h1>
      <p style="margin: 6px auto 0; color: #727784; font-size: 13px; text-align: center;">تاریخ صدور: ${numberStyle === 'persian' ? toPersianDigits(nowString) : nowString}</p>
      <div class="logo" style="text-align: center;">Financely 🏛️</div>
    </div>

    <div class="cards">
      <div class="card card-balance">
        <div>موجودی / تراز نهایی</div>
        <div class="card-val">${formatCurrency(totals.balance, currencyUnit, numberStyle)}</div>
      </div>
      <div class="card card-income">
        <div>مجموع درآمدها</div>
        <div class="card-val">${formatCurrency(totals.income, currencyUnit, numberStyle)}</div>
      </div>
      <div class="card card-expense">
        <div>مجموع هزینه‌ها</div>
        <div class="card-val">${formatCurrency(totals.expense, currencyUnit, numberStyle)}</div>
      </div>
    </div>

    <h3>لیست تراکنش‌ها (${numberStyle === 'persian' ? toPersianDigits(filtered.length) : filtered.length} مورد)</h3>
    <table>
      <thead>
        <tr>
          <th>تاریخ</th>
          <th>شرح تراکنش</th>
          <th style="text-align: center;">نوع / دسته‌بندی</th>
          <th style="text-align: left;">مبلغ (${unitLabel})</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>

    <div class="footer">
      تولید شده توسط سیستم حسابداری شخصی Financely | Financely Financial Systems
    </div>
  </div>
</body>
</html>
  `;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `financely-report-${Date.now()}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onStatusChange?.({
      type: 'success',
      title: 'فایل HTML ذخیره شد',
      message: 'گزارش تعاملی وب با موفقیت دانلود شد.',
      format: 'html',
    });
  } catch (err) {
    console.error('Export HTML failed:', err);
    onStatusChange?.({
      type: 'error',
      title: 'خطا در دریافت HTML',
      message: 'مشکلی در تولید فایل HTML گزارش پیش آمد.',
      format: 'html',
    });
  }
}

// Excel / CSV Export using native pure JavaScript CSV Blob generation with UTF-8 BOM
export function exportToExcel(
  transactions: Transaction[],
  scope: string = 'all',
  currencyUnit: CurrencyUnit = 'TOMAN',
  filename = `financely-transactions-${Date.now()}.csv`,
  onStatusChange?: ExportStatusCallback
): void {
  const csvFilename = filename.endsWith('.xlsx') ? filename.replace(/\.xlsx$/, '.csv') : filename;
  exportToCSV(transactions, scope, currencyUnit, csvFilename, onStatusChange);
}

// CSV Export with UTF-8 BOM
export function exportToCSV(
  transactions: Transaction[],
  scope: string = 'all',
  currencyUnit: CurrencyUnit = 'TOMAN',
  filename = `financely-transactions-${Date.now()}.csv`,
  onStatusChange?: ExportStatusCallback
): void {
  const isExcelFormat = filename.includes('excel') || filename.includes('xlsx');
  const formatTag = isExcelFormat ? 'excel' : 'csv';

  onStatusChange?.({
    type: 'loading',
    title: `در حال دریافت فایل ${isExcelFormat ? 'اکسل' : 'CSV'}`,
    message: 'در حال استخراج داده‌های جدول و کدگذاری استاندارد UTF-8...',
    format: formatTag,
  });

  try {
    const filtered = transactions.filter((t) => {
      if (scope === 'income') return t.type === 'income';
      if (scope === 'expense') return t.type === 'expense';
      return true;
    });

    const unitLabel = currencyUnit === 'RIAL' ? 'ریال' : 'تومان';
    const headers = ['ردیف', 'تاریخ', 'عنوان تراکنش', 'نوع', 'دسته‌بندی', `مبلغ (${unitLabel})`, 'توضیحات'];

    const rows = filtered.map((t, index) => {
      const amountVal = currencyUnit === 'RIAL' ? t.amount * 10 : t.amount;
      const typeLabel = t.type === 'income' ? 'درآمد' : 'هزینه';
      const cleanTitle = `"${(t.title || '').replace(/"/g, '""')}"`;
      const cleanCategory = `"${(t.category || '').replace(/"/g, '""')}"`;
      const cleanDesc = `"${(t.description || '-').replace(/"/g, '""')}"`;

      return [
        index + 1,
        t.date,
        cleanTitle,
        typeLabel,
        cleanCategory,
        amountVal,
        cleanDesc,
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onStatusChange?.({
      type: 'success',
      title: `فایل ${isExcelFormat ? 'اکسل' : 'CSV'} آماده و دانلود شد`,
      message: 'فایل گزارش جدول تراکنش‌ها با موفقیت ذخیره گردید.',
      format: formatTag,
    });
  } catch (err) {
    console.error('Export CSV failed:', err);
    onStatusChange?.({
      type: 'error',
      title: 'خطا در خروجی فایل',
      message: 'امکان ساخت فایل جدولی فراهم نشد.',
      format: formatTag,
    });
  }
}


