import { CurrencyUnit, NumberStyle, Transaction, TransactionType, UserSettings } from '../types';

// Convert English numbers to Persian digits
export function toPersianDigits(num: string | number): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(num).replace(/\d/g, (x) => persianDigits[parseInt(x, 10)]);
}

// Format numbers with thousands separators (commas)
export function formatNumberWithCommas(num: number): string {
  if (isNaN(num)) return '۰';
  return Math.abs(num).toLocaleString('en-US');
}

// Comprehensive amount formatter respecting Currency Unit & Number Style
export function formatCurrency(
  amount: number,
  unit: CurrencyUnit = 'TOMAN',
  style: NumberStyle = 'persian'
): string {
  const isNegative = amount < 0;
  let displayValue = Math.abs(amount);
  
  if (unit === 'RIAL') {
    displayValue = displayValue * 10;
  }

  const formattedWithCommas = formatNumberWithCommas(displayValue);
  const result = style === 'persian' ? toPersianDigits(formattedWithCommas) : formattedWithCommas;
  const unitSuffix = unit === 'RIAL' ? 'ریال' : 'تومان';

  if (isNegative) {
    return `${result}- ${unitSuffix}`;
  }

  return `${result} ${unitSuffix}`;
}

// Formatter for transaction items with explicit + / - sign placed on the right side of digits
export function formatTransactionAmount(
  amount: number,
  type: TransactionType,
  unit: CurrencyUnit = 'TOMAN',
  style: NumberStyle = 'persian'
): string {
  let displayValue = Math.abs(amount);
  
  if (unit === 'RIAL') {
    displayValue = displayValue * 10;
  }

  const formattedWithCommas = formatNumberWithCommas(displayValue);
  const result = style === 'persian' ? toPersianDigits(formattedWithCommas) : formattedWithCommas;
  const unitSuffix = unit === 'RIAL' ? 'ریال' : 'تومان';
  const sign = type === 'income' ? '+' : '-';

  return `${result}${sign} ${unitSuffix}`;
}

// Convert English numbers typed by user to English digits for clean parsing
export function parsePersianInputToNumber(input: string): number {
  const persianDigitsMap: Record<string, string> = {
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
    '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
    '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
    '5': '5', '6': '6', '7': '7', '8': '8', '9': '9'
  };

  const normalized = input
    .split('')
    .map(ch => persianDigitsMap[ch] || (ch >= '0' && ch <= '9' ? ch : ''))
    .join('');

  const parsed = parseInt(normalized, 10);
  return isNaN(parsed) ? 0 : parsed;
}

// Get current Jalali (Persian Solar) date approximation string
export function getCurrentJalaliDate(): string {
  const now = new Date();
  // Using Intl with Persian calendar
  try {
    const formatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = formatter.formatToParts(now);
    const year = parts.find(p => p.type === 'year')?.value || '1403';
    const month = parts.find(p => p.type === 'month')?.value || '05';
    const day = parts.find(p => p.type === 'day')?.value || '21';
    
    // Normalize to YYYY/MM/DD in Persian
    return `${year}/${month}/${day}`;
  } catch {
    return '۱۴۰۳/۰۵/۲۱';
  }
}

// Automatically calculate exact report period / date range from transactions
export function calculateReportPeriod(transactions: Transaction[]): string {
  if (!transactions || transactions.length === 0) {
    return 'دوره جاری';
  }

  const monthNames = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
  ];

  const parseDateString = (dateStr: string) => {
    if (!dateStr) return null;
    const eng = dateStr.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    const parts = eng.split('/').map((p) => parseInt(p, 10));
    if (parts.length === 3 && !parts.some(isNaN)) {
      return { year: parts[0], month: parts[1], day: parts[2], raw: dateStr };
    }
    return null;
  };

  const parsed = transactions
    .map((t) => parseDateString(t.date))
    .filter((d): d is NonNullable<typeof d> => d !== null);

  if (parsed.length === 0) {
    return 'دوره جاری';
  }

  // Sort by year, month, day
  parsed.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.month !== b.month) return a.month - b.month;
    return a.day - b.day;
  });

  const earliest = parsed[0];
  const latest = parsed[parsed.length - 1];

  const earliestMonthName = monthNames[earliest.month - 1] || '';
  const latestMonthName = monthNames[latest.month - 1] || '';

  if (earliest.year === latest.year && earliest.month === latest.month) {
    if (earliest.day === latest.day) {
      return `${earliestMonthName} ${toPersianDigits(earliest.year)} (${toPersianDigits(earliest.raw)})`;
    }
    return `${earliestMonthName} ${toPersianDigits(earliest.year)} (از ${toPersianDigits(earliest.raw)} تا ${toPersianDigits(latest.raw)})`;
  }

  if (earliest.year === latest.year) {
    return `از ${earliestMonthName} تا ${latestMonthName} ${toPersianDigits(earliest.year)}`;
  }

  return `از ${toPersianDigits(earliest.raw)} تا ${toPersianDigits(latest.raw)}`;
}

// Initial sample data with Bank Melli transactions converted to Tomans
export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-melli-ishaq-1',
    type: 'expense',
    title: 'حواله پایا اینترنتی - اسحاق ملاحی (بانک ملی)',
    category: 'انتقالی',
    amount: 200000000,
    date: '۱۴۰۵/۰۵/۲۰',
    createdAt: Date.now() - 10000,
    description: 'شعبه: 251 | پیگیری: BCG۱۹۴۳۵ | توضیحات: 505200172472849 | حساب: 0227396944000 | انتقال به حساب اسحاق ملاحی | زمان: ۲۱:۵۹',
  },
  {
    id: 'tx-melli-ishaq-2',
    type: 'expense',
    title: 'کارمزد پایا - اسحاق ملاحی (بانک ملی)',
    category: 'کارمزد بانک',
    amount: 7500,
    date: '۱۴۰۵/۰۵/۲۰',
    createdAt: Date.now() - 20000,
    description: 'شعبه: 251 | پیگیری: BCG۱۹۴۳۵ | مقصد: 505200172472849 | حساب: 0227396944000 | بابت: انتقال به حساب اسحاق ملاحی | زمان: ۲۱:۵۹',
  },
  {
    id: 'tx-melli-aref-1',
    type: 'expense',
    title: 'حواله ساتنا - عارف حمودی (بانک ملی)',
    category: 'انتقالی',
    amount: 500000000,
    date: '۱۴۰۵/۰۵/۱۹',
    createdAt: Date.now() - 50000,
    description: 'شعبه: 7626 | پیگیری: Vcsx۰۰۴۳ | مقصد: 505190171022928 | حساب: 0227396944000 | انتقال به حساب عارف حمودی | زمان: ۱۰:۲۸',
  },
  {
    id: 'tx-melli-aref-2',
    type: 'expense',
    title: 'کارمزد پایا - عارف حمودی (بانک ملی)',
    category: 'کارمزد بانک',
    amount: 7500,
    date: '۱۴۰۵/۰۵/۱۸',
    createdAt: Date.now() - 100000,
    description: 'شعبه: 251 | پیگیری: BCG۱۹۴۸۵ | مقصد: 505180172665345 | حساب: 0227396944000 | بابت: انتقال به حساب عارف حمودی | زمان: ۱۱:۲۵',
  },
  {
    id: 'tx-melli-aref-3',
    type: 'expense',
    title: 'حواله پایا اینترنتی - عارف حمودی (بانک ملی)',
    category: 'انتقالی',
    amount: 200000000,
    date: '۱۴۰۵/۰۵/۱۸',
    createdAt: Date.now() - 150000,
    description: 'شعبه: 251 | پیگیری: BCG۱۹۴۸۵ | توضیحات: 505180172665345 | حساب: 0227396944000 | انتقال به حساب عارف حمودی | زمان: ۱۱:۲۵',
  },
  {
    id: 'tx-melli-aref-4',
    type: 'expense',
    title: 'حواله ساتنا - عارف حمودی (بانک ملی)',
    category: 'انتقالی',
    amount: 500000000,
    date: '۱۴۰۵/۰۵/۱۸',
    createdAt: Date.now() - 200000,
    description: 'شعبه: 7626 | پیگیری: Vcsx۰۰۶۸ | مقصد: 505180171028852 | حساب: 0227396944000 | انتقال به حساب عارف حمودی | زمان: ۱۰:۵۹',
  },
  {
    id: 'tx-melli-aref-5',
    type: 'expense',
    title: 'کارمزد ساتنا - عارف حمودی (بانک ملی)',
    category: 'کارمزد بانک',
    amount: 37500,
    date: '۱۴۰۵/۰۵/۱۸',
    createdAt: Date.now() - 250000,
    description: 'شعبه: 7626 | پیگیری: Vcsx۰۰۶۸ | مقصد: 505180171028852 | حساب: 0227396944000 | بابت: انتقال به حساب عارف حمودی | زمان: ۱۰:۵۹',
  },
  {
    id: 'tx-melli-1',
    type: 'income',
    title: 'حواله پل - بانک ملی',
    category: 'واریزی',
    amount: 100000000,
    date: '۱۴۰۵/۰۴/۲۳',
    createdAt: Date.now() - 1400000,
    description: 'شعبه: 8893 | پیگیری: POL_۸۲۰۸ | مقصد: رامون کاتوزپور | زمان: ۲۳:۲۴',
  },
  {
    id: 'tx-melli-2',
    type: 'income',
    title: 'انتقالی - بانک ملی',
    category: 'واریزی',
    amount: 200000000,
    date: '۱۴۰۵/۰۴/۲۳',
    createdAt: Date.now() - 1300000,
    description: 'شعبه: 251 | پیگیری: BCG۱۵۶۴۸ | توضیحات: 0376602667000 | زمان: ۲۳:۳۱',
  },
  {
    id: 'tx-melli-3',
    type: 'income',
    title: 'حواله پایا - بانک ملی',
    category: 'واریزی',
    amount: 200000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 1200000,
    description: 'شعبه: 8890 | پیگیری: ACH۱۰۰۸۶ | مقصد: 14050423053212257353 | توضیحات: 405042305321225 | زمان: ۰۶:۲۳',
  },
  {
    id: 'tx-melli-gap-1',
    type: 'income',
    title: 'واریز ساتنا / پایا (اصلاحیه مانده) - بانک ملی',
    category: 'واریزی',
    amount: 200000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 1150000,
    description: 'واریزی بین‌بانکی تکمیلی جهت تطبیق با مانده حساب بانک ملی | زمان: ۰۷:۰۰',
  },
  {
    id: 'tx-melli-4',
    type: 'income',
    title: 'انتقالی - بانک ملی',
    category: 'واریزی',
    amount: 100000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 1100000,
    description: 'شعبه: 5411 | پیگیری: HxpI۰۰۱۸ | توضیحات: 0364080739000 | زمان: ۰۸:۲۴',
  },
  {
    id: 'tx-melli-5',
    type: 'income',
    title: 'حواله ساتنا - بانک ملی',
    category: 'واریزی',
    amount: 130000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 1000000,
    description: 'شعبه: 8892 | پیگیری: GH۰۱۴۰۷۹ | توضیحات: 504240601709272 | زمان: ۱۱:۱۹',
  },
  {
    id: 'tx-melli-gap-2',
    type: 'income',
    title: 'حواله ساتنا (اصلاحیه مانده) - بانک ملی',
    category: 'واریزی',
    amount: 500000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 950000,
    description: 'واریزی بین‌بانکی تکمیلی جهت تطبیق با مانده حساب بانک ملی | زمان: ۱۲:۰۰',
  },
  {
    id: 'tx-melli-6',
    type: 'income',
    title: 'حواله ساتنا - بانک ملی',
    category: 'واریزی',
    amount: 400000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 900000,
    description: 'شعبه: 8892 | پیگیری: GH۰۱۶۶۴۰ | توضیحات: 504240531592583 | زمان: ۱۲:۴۵',
  },
  {
    id: 'tx-melli-7',
    type: 'income',
    title: 'حواله پایا - بانک ملی',
    category: 'واریزی',
    amount: 40000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 800000,
    description: 'شعبه: 8890 | پیگیری: ACH۲۴۹۴۴ | مقصد: 14050424054200027647 | توضیحات: 405042405420002 | زمان: ۱۳:۰۵',
  },
  {
    id: 'tx-melli-gap-3',
    type: 'income',
    title: 'انتقالی / واریز (اصلاحیه مانده) - بانک ملی',
    category: 'واریزی',
    amount: 200000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 750000,
    description: 'واریزی بین‌بانکی تکمیلی جهت تطبیق با مانده حساب بانک ملی | زمان: ۱۳:۰۵',
  },
  {
    id: 'tx-melli-8',
    type: 'income',
    title: 'حواله پایا - بانک ملی',
    category: 'واریزی',
    amount: 80000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 700000,
    description: 'شعبه: 8890 | پیگیری: ACH۱۴۴۲۳ | مقصد: 140504240162895193 | توضیحات: 405042401628951 | زمان: ۱۳:۰۶',
  },
  {
    id: 'tx-melli-9',
    type: 'income',
    title: 'انتقالی - بانک ملی',
    category: 'واریزی',
    amount: 70000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 600000,
    description: 'شعبه: 251 | پیگیری: BCG۱۴۹۱۳ | توضیحات: 0364127389006 | زمان: ۱۴:۳۱',
  },
  {
    id: 'tx-melli-10',
    type: 'income',
    title: 'حواله پایا - بانک ملی',
    category: 'واریزی',
    amount: 180000000,
    date: '۱۴۰۵/۰۴/۲۴',
    createdAt: Date.now() - 500000,
    description: 'شعبه: 8890 | پیگیری: ACH۲۱۳۲۵ | مقصد: 14050424012267432045 | توضیحات: 405042401226743 | زمان: ۱۹:۱۰',
  },
  {
    id: 'tx-melli-11',
    type: 'income',
    title: 'حواله پایا - بانک ملی',
    category: 'واریزی',
    amount: 90000000,
    date: '۱۴۰۵/۰۴/۲۵',
    createdAt: Date.now() - 400000,
    description: 'شعبه: 8890 | پیگیری: ACH۱۵۵۱۵ | مقصد: 14050424012267661507 | توضیحات: 405042401226766 | زمان: ۰۶:۴۸',
  },
  {
    id: 'tx-melli-12',
    type: 'income',
    title: 'انتقالی - بانک ملی',
    category: 'واریزی',
    amount: 310000000,
    date: '۱۴۰۵/۰۴/۲۵',
    createdAt: Date.now() - 300000,
    description: 'شعبه: 251 | پیگیری: BCG۱۷۲۲۹ | توضیحات: 0218859408007 | زمان: ۱۲:۱۴',
  },
  {
    id: 'tx-melli-13',
    type: 'income',
    title: 'حواله پایا - بانک ملی',
    category: 'واریزی',
    amount: 50000000,
    date: '۱۴۰۵/۰۴/۳۱',
    createdAt: Date.now() - 200000,
    description: 'شعبه: 8890 | پیگیری: ACH۱۸۸۷۶ | مقصد: 140504300182187516 | توضیحات: 405043001821875 | زمان: ۰۵:۵۰',
  },
  {
    id: 'tx-melli-14',
    type: 'income',
    title: 'حواله ساتنا - بانک ملی',
    category: 'واریزی',
    amount: 150000000,
    date: '۱۴۰۵/۰۴/۳۱',
    createdAt: Date.now() - 100000,
    description: 'شعبه: 8892 | پیگیری: GH۰۱۵۷۹۷ | توضیحات: 504300641400386 | زمان: ۰۷:۴۸',
  },
];

export const DEFAULT_USER_SETTINGS: UserSettings = {
  userName: 'کاربر عزیز',
  monthlyBudget: 500000000, // 500 million Rials = 50 million Tomans
  currencyUnit: 'TOMAN',
  numberStyle: 'persian',
  defaultExportFormat: 'pdf',
  reportSubtitle: 'سیستم مدیریت مالی و حسابداری شخصی',
  incomeCategories: ['حقوق', 'پاداش', 'سرمایه‌گذاری', 'فروش کالا', 'سایر'],
  expenseCategories: ['انتقالی', 'کارمزد بانک', 'اجاره خانه', 'خرید خواروبار', 'قبوض', 'هزینه روزمره', 'تعمیر خودرو', 'پزشکی و درمان', 'پوشاک', 'تفریح و سفر'],
};

