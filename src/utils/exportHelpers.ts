import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import { CurrencyUnit, NumberStyle, Transaction } from '../types';
import { formatCurrency, toPersianDigits } from './formatters';

// PNG Export using html2canvas
export async function exportToPNG(elementId: string, filename = 'financely-report.png'): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    alert('عنصر مورد نظر برای خروجی یافت نشد.');
    return;
  }

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      scrollX: 0,
      scrollY: -window.scrollY,
      ignoreElements: (el) => el.classList.contains('no-print'),
      onclone: (clonedDoc) => {
        const noPrintEls = clonedDoc.querySelectorAll('.no-print');
        noPrintEls.forEach((el) => {
          (el as HTMLElement).style.display = 'none';
        });
      },
    });

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error('Export PNG failed:', err);
    alert('خطا در تولید خروجی تصویری.');
  }
}

// PDF Export using html2canvas and jsPDF
export async function exportToPDF(elementId: string, filename = 'financely-report.pdf'): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    alert('عنصر مورد نظر یافت نشد.');
    return;
  }

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      scrollX: 0,
      scrollY: -window.scrollY,
      ignoreElements: (el) => el.classList.contains('no-print'),
      onclone: (clonedDoc) => {
        const noPrintEls = clonedDoc.querySelectorAll('.no-print');
        noPrintEls.forEach((el) => {
          (el as HTMLElement).style.display = 'none';
        });
      },
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgWidth = 210; // A4 width in mm
    const pageHeight = 297; // A4 height in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position -= pageHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(filename);
  } catch (err) {
    console.error('Export PDF failed:', err);
    window.print();
  }
}

// HTML Standalone Document Export
export function exportToHTML(
  transactions: Transaction[],
  totals: { balance: number; income: number; expense: number },
  scope: string = 'all',
  currencyUnit: CurrencyUnit = 'TOMAN',
  numberStyle: NumberStyle = 'persian'
): void {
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
        <td style="padding: 12px; font-size: 14px;">${t.date}</td>
        <td style="padding: 12px; font-size: 14px; font-weight: 500;">
          <div>${t.title}</div>
          ${t.description ? `<div style="font-size: 11px; color: #727784; font-weight: normal; margin-top: 2px;">${t.description}</div>` : ''}
        </td>
        <td style="padding: 12px; font-size: 13px;">
          <span style="display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 600; background-color: ${
            t.type === 'income' ? '#dcfce7' : '#fee2e2'
          }; color: ${t.type === 'income' ? '#166534' : '#991b1b'};">
            ${t.category}
          </span>
        </td>
        <td style="padding: 12px; font-size: 14px; font-weight: 700; color: ${
          t.type === 'income' ? '#006e2e' : '#ba1a1a'
        }; text-align: left; direction: ltr;">
          ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, currencyUnit, numberStyle)}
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
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #ecedf6;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .logo {
      font-size: 24px;
      font-weight: 800;
      color: #004394;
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
      <div>
        <h1 style="margin:0; font-size: 22px; color: #004394;">گزارش جامع مالی</h1>
        <p style="margin: 4px 0 0; color: #727784; font-size: 13px;">تاریخ صدور: ${numberStyle === 'persian' ? toPersianDigits(nowString) : nowString}</p>
      </div>
      <div class="logo">Financely 🏛️</div>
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
          <th>نوع / دسته‌بندی</th>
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
}

// Excel Export using XLSX library
export function exportToExcel(
  transactions: Transaction[],
  scope: string = 'all',
  currencyUnit: CurrencyUnit = 'TOMAN',
  filename = `financely-transactions-${Date.now()}.xlsx`
): void {
  const filtered = transactions.filter((t) => {
    if (scope === 'income') return t.type === 'income';
    if (scope === 'expense') return t.type === 'expense';
    return true;
  });

  const unitLabel = currencyUnit === 'RIAL' ? 'ریال' : 'تومان';

  const data = filtered.map((t, index) => {
    const amountVal = currencyUnit === 'RIAL' ? t.amount * 10 : t.amount;
    return {
      'ردیف': index + 1,
      'تاریخ': t.date,
      'عنوان تراکنش': t.title,
      'نوع': t.type === 'income' ? 'درآمد' : 'هزینه',
      'دسته‌بندی': t.category,
      [`مبلغ (${unitLabel})`]: amountVal,
      'توضیحات': t.description || '-',
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(data);

  // Column width configuration for proper layout
  worksheet['!cols'] = [
    { wch: 8 },  // ردیف
    { wch: 14 }, // تاریخ
    { wch: 28 }, // عنوان
    { wch: 12 }, // نوع
    { wch: 20 }, // دسته‌بندی
    { wch: 20 }, // مبلغ
    { wch: 35 }, // توضیحات
  ];

  // Set Right-To-Left view on worksheet for Persian
  worksheet['!views'] = [{ RTL: true }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'تراکنش‌ها');

  XLSX.writeFile(workbook, filename);
}

// CSV Export with UTF-8 BOM
export function exportToCSV(
  transactions: Transaction[],
  scope: string = 'all',
  currencyUnit: CurrencyUnit = 'TOMAN',
  filename = `financely-transactions-${Date.now()}.csv`
): void {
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
}

