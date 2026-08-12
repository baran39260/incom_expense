import { CurrencyUnit, NumberStyle, Transaction, UserSettings } from '../types';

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
  let displayValue = amount;
  
  if (unit === 'RIAL') {
    displayValue = amount * 10;
  }

  const formattedWithCommas = formatNumberWithCommas(displayValue);
  const result = style === 'persian' ? toPersianDigits(formattedWithCommas) : formattedWithCommas;
  const unitSuffix = unit === 'RIAL' ? 'ریال' : 'تومان';

  return `${result} ${unitSuffix}`;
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

// Initial sample data matching the exact figures from reference images!
export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    type: 'income',
    title: 'حقوق مهرماه',
    category: 'درآمد',
    amount: 120500000,
    date: '۱۴۰۲/۰۷/۰۱',
    createdAt: Date.now() - 600000,
    description: 'واریزی حقوق ماهانه شرکت - شماره پیگیری ۷۸۴۵۱۲',
  },
  {
    id: 'tx-2',
    type: 'expense',
    title: 'اجاره خانه',
    category: 'هزینه',
    amount: 20000000,
    date: '۱۴۰۲/۰۷/۰۵',
    createdAt: Date.now() - 500000,
    description: 'پرداخت اجاره ماهانه مسکن - واحد ۱۰۲',
  },
  {
    id: 'tx-3',
    type: 'expense',
    title: 'خرید خواروبار از فروشگاه شهروند',
    category: 'هزینه روزمره',
    amount: 4500000,
    date: '۱۴۰۲/۰۷/۱۲',
    createdAt: Date.now() - 400000,
    description: 'خرید اقلام مصرفی و پروتئینی منزل',
  },
  {
    id: 'tx-4',
    type: 'expense',
    title: 'پرداخت قبض برق و گاز',
    category: 'قبوض',
    amount: 1200000,
    date: '۱۴۰۲/۰۷/۱۸',
    createdAt: Date.now() - 300000,
    description: 'تسویه قبوض خدمات شهری دوره مهر',
  },
  {
    id: 'tx-5',
    type: 'expense',
    title: 'خرید اینترنت',
    category: 'هزینه روزمره',
    amount: 900000,
    date: '۱۴۰۲/۰۷/۲۲',
    createdAt: Date.now() - 200000,
    description: 'تمدید اشتراک اینترنت ۳ ماهه',
  },
  {
    id: 'tx-6',
    type: 'expense',
    title: 'هزینه تعمیر خودرو',
    category: 'پیش‌بینی نشده',
    amount: 8000000,
    date: '۱۴۰۲/۰۷/۲۸',
    createdAt: Date.now() - 100000,
    description: 'تعویض روغن و سرویس دوره‌ای خودرو',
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
  expenseCategories: ['اجاره خانه', 'خرید خواروبار', 'قبوض', 'هزینه روزمره', 'تعمیر خودرو', 'پزشکی و درمان', 'پوشاک', 'تفریح و سفر'],
};

