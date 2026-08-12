import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  Sliders,
  Tag,
  Download,
  Upload,
  RefreshCw,
  Trash2,
  CheckCircle2,
  DollarSign,
  FileText,
  PieChart,
  ShieldAlert,
  Plus,
  X,
  Sparkles,
  Info,
  Building,
  Database,
  Check,
  FileSpreadsheet,
} from 'lucide-react';
import { Transaction, UserSettings } from '../types';
import {
  formatCurrency,
  formatNumberWithCommas,
  parsePersianInputToNumber,
  toPersianDigits,
} from '../utils/formatters';
import { exportToCSV } from '../utils/exportHelpers';
import { DatabaseStats, getLocalDatabaseStats } from '../db/localDb';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (newSettings: UserSettings) => void;
  transactions: Transaction[];
  onImportData: (importedTransactions: Transaction[], importedSettings?: UserSettings) => void;
  onResetData: () => void;
  onClearAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  transactions,
  onImportData,
  onResetData,
  onClearAllData,
}) => {
  const [saveToast, setSaveToast] = useState(false);
  const [newIncomeCat, setNewIncomeCat] = useState('');
  const [newExpenseCat, setNewExpenseCat] = useState('');
  const [dbStats, setDbStats] = useState<DatabaseStats>({
    transactionCount: transactions.length,
    hasSettings: true,
    status: 'active',
    lastUpdated: new Date().toLocaleTimeString('fa-IR'),
  });

  useEffect(() => {
    async function loadStats() {
      const stats = await getLocalDatabaseStats();
      setDbStats(stats);
    }
    loadStats();
  }, [transactions, settings]);
  const [budgetInput, setBudgetInput] = useState(() => {
    const amountInUserUnit =
      settings.currencyUnit === 'RIAL' ? settings.monthlyBudget * 10 : settings.monthlyBudget;
    return formatNumberWithCommas(amountInUserUnit);
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Calculate current monthly expense total to compare against budget limit
  const currentExpenseTotal = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const budgetRatio = settings.monthlyBudget > 0 ? (currentExpenseTotal / settings.monthlyBudget) * 100 : 0;

  // Show Toast
  const triggerSaveNotification = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  // Field update helpers
  const handleNameChange = (userName: string) => {
    onUpdateSettings({ ...settings, userName });
    triggerSaveNotification();
  };

  const handleBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const numeric = parsePersianInputToNumber(rawVal);
    
    // Stored in Rials
    const rialVal = settings.currencyUnit === 'RIAL' ? Math.floor(numeric / 10) : numeric;

    setBudgetInput(formatNumberWithCommas(numeric));
    onUpdateSettings({ ...settings, monthlyBudget: rialVal });
    triggerSaveNotification();
  };

  const handleCurrencyChange = (unit: 'RIAL' | 'TOMAN') => {
    const updated = { ...settings, currencyUnit: unit };
    onUpdateSettings(updated);
    // Adjust budget display string for new unit
    const displayVal = unit === 'RIAL' ? settings.monthlyBudget * 10 : settings.monthlyBudget;
    setBudgetInput(formatNumberWithCommas(displayVal));
    triggerSaveNotification();
  };

  const handleNumberStyleChange = (style: 'persian' | 'latin') => {
    onUpdateSettings({ ...settings, numberStyle: style });
    triggerSaveNotification();
  };

  const handleExportFormatChange = (defaultExportFormat: 'pdf' | 'png' | 'html') => {
    onUpdateSettings({ ...settings, defaultExportFormat });
    triggerSaveNotification();
  };

  const handleReportSubtitleChange = (reportSubtitle: string) => {
    onUpdateSettings({ ...settings, reportSubtitle });
    triggerSaveNotification();
  };

  // Add Income Category
  const handleAddIncomeCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIncomeCat.trim()) return;
    if (settings.incomeCategories.includes(newIncomeCat.trim())) {
      alert('این دسته‌بندی قبلاً ثبت شده است.');
      return;
    }
    const updatedCats = [...settings.incomeCategories, newIncomeCat.trim()];
    onUpdateSettings({ ...settings, incomeCategories: updatedCats });
    setNewIncomeCat('');
    triggerSaveNotification();
  };

  // Remove Income Category
  const handleRemoveIncomeCategory = (catToRemove: string) => {
    const updatedCats = settings.incomeCategories.filter((c) => c !== catToRemove);
    onUpdateSettings({ ...settings, incomeCategories: updatedCats });
    triggerSaveNotification();
  };

  // Add Expense Category
  const handleAddExpenseCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpenseCat.trim()) return;
    if (settings.expenseCategories.includes(newExpenseCat.trim())) {
      alert('این دسته‌بندی قبلاً ثبت شده است.');
      return;
    }
    const updatedCats = [...settings.expenseCategories, newExpenseCat.trim()];
    onUpdateSettings({ ...settings, expenseCategories: updatedCats });
    setNewExpenseCat('');
    triggerSaveNotification();
  };

  // Remove Expense Category
  const handleRemoveExpenseCategory = (catToRemove: string) => {
    const updatedCats = settings.expenseCategories.filter((c) => c !== catToRemove);
    onUpdateSettings({ ...settings, expenseCategories: updatedCats });
    triggerSaveNotification();
  };

  // Backup Export JSON
  const handleExportBackupJSON = () => {
    const backupData = {
      app: 'Financely',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      settings,
      transactions,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `financely-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Backup Import JSON
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);

        if (parsed.transactions && Array.isArray(parsed.transactions)) {
          onImportData(parsed.transactions, parsed.settings);
          alert(`پشتیبان با موفقیت بازیابی شد! (${parsed.transactions.length} تراکنش بارگذاری شد)`);
        } else if (Array.isArray(parsed)) {
          onImportData(parsed);
          alert(`پشتیبان با موفقیت بازیابی شد! (${parsed.length} تراکنش بارگذاری شد)`);
        } else {
          alert('فرمت فایل پشتیبان معتبر نیست.');
        }
      } catch (err) {
        console.error('Failed to parse backup JSON', err);
        alert('خطا در خواندن فایل پشتیبان. لطفاً مطمئن شوید فایل JSON معتبر انتخاب کرده‌اید.');
      }
    };
    reader.readAsText(file);
    // reset input
    e.target.value = '';
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8 relative">
      {/* Toast Save Notification */}
      {saveToast && (
        <div className="fixed bottom-6 left-6 z-50 bg-[#004394] text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-[#93f9a2]" />
          <span>تنظیمات با موفقیت به‌روزرسانی شد.</span>
        </div>
      )}

      {/* Top Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e0e2eb] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-6 h-6 text-[#005ac1]" />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#181c22] tracking-tight">
              تنظیمات برنامه
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#727784] font-medium mt-1">
            شخصی‌سازی واحد‌های مالی، دسته‌بندی‌های تراکنش، سقف بودجه و پشتیبان‌گیری از داده‌ها
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#f2f3fc] border border-[#e0e2eb] text-[#004394] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#005ac1]" />
            <span>تنظیمات هوشمند ذخیره‌شده</span>
          </span>
        </div>
      </div>

      {/* Grid Section 1: User Profile & Budget Limit */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* User Profile Info */}
        <div className="bg-white rounded-3xl p-6 border border-[#e0e2eb] shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 text-[#004394]">
            <div className="w-9 h-9 rounded-2xl bg-[#c8d8ff] flex items-center justify-center">
              <User className="w-5 h-5 text-[#004394]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#181c22]">پروفایل و اطلاعات کاربر</h2>
              <p className="text-xs text-[#727784]">اطلاعات نمایش داده شده در پیام‌ها و گزارش‌ها</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#424753] mb-2">
                نام صاحب حساب / عنوان کاربر:
              </label>
              <input
                type="text"
                value={settings.userName || ''}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="مثلاً: علی محمدی"
                className="w-full px-4 py-3 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] focus:ring-2 focus:ring-[#005ac1]/20 outline-none text-sm font-semibold text-[#181c22]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#424753] mb-2">
                زیرعنوان گزارش‌های صادرشده:
              </label>
              <input
                type="text"
                value={settings.reportSubtitle || ''}
                onChange={(e) => handleReportSubtitleChange(e.target.value)}
                placeholder="عنوان پایین یا بالابرگ سند"
                className="w-full px-4 py-3 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] focus:ring-2 focus:ring-[#005ac1]/20 outline-none text-sm font-medium text-[#181c22]"
              />
            </div>
          </div>
        </div>

        {/* Budget Limit & Meter Card */}
        <div className="bg-white rounded-3xl p-6 border border-[#e0e2eb] shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 text-[#004394]">
            <div className="w-9 h-9 rounded-2xl bg-[#c8d8ff] flex items-center justify-center">
              <PieChart className="w-5 h-5 text-[#004394]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#181c22]">سقف بودجه ماهانه هزینه</h2>
              <p className="text-xs text-[#727784]">کنترل و هشدارهای مدیریت مخارج</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#424753] mb-2">
                سقف مجاز هزینه در ماه ({settings.currencyUnit === 'RIAL' ? 'ریال' : 'تومان'}):
              </label>
              <input
                type="text"
                value={budgetInput || ''}
                onChange={handleBudgetChange}
                placeholder="0"
                className="w-full px-4 py-3 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] focus:ring-2 focus:ring-[#005ac1]/20 outline-none text-base font-extrabold text-[#181c22] dir-ltr text-center"
              />
            </div>

            {/* Budget Progress Meter */}
            <div className="bg-[#f2f3fc] p-4 rounded-2xl border border-[#e0e2eb] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#424753]">مصرف‌شده از بودجه:</span>
                <span className={budgetRatio > 100 ? 'text-[#ba1a1a]' : 'text-[#006e2e]'}>
                  {formatCurrency(currentExpenseTotal, settings.currencyUnit, settings.numberStyle)}
                  {' / '}
                  {formatCurrency(settings.monthlyBudget, settings.currencyUnit, settings.numberStyle)}
                </span>
              </div>

              <div className="w-full bg-[#e0e2eb] h-3 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    budgetRatio > 100
                      ? 'bg-[#ba1a1a]'
                      : budgetRatio > 85
                      ? 'bg-[#d97706]'
                      : 'bg-[#005ac1]'
                  }`}
                  style={{ width: `${Math.min(budgetRatio, 100)}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-[11px] text-[#727784]">
                <span>
                  {budgetRatio > 100
                    ? '⚠️ از سقف تعیین‌شده عبور کرده‌اید!'
                    : budgetRatio > 85
                    ? '⚡ در حال نزدیک‌شدن به سقف بودجه'
                    : '✅ وضعیت بودجه مطلوب است'}
                </span>
                <span className="font-mono font-bold">
                  {settings.numberStyle === 'persian'
                    ? toPersianDigits(Math.round(budgetRatio))
                    : Math.round(budgetRatio)}
                  %
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Section 2: Currency & Formatting Defaults */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#e0e2eb] shadow-xs space-y-6">
        <div className="flex items-center gap-2.5 text-[#004394]">
          <div className="w-9 h-9 rounded-2xl bg-[#c8d8ff] flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-[#004394]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#181c22]">تنظیمات نمایش واحد پول و اعداد</h2>
            <p className="text-xs text-[#727784]">نحوه محاسبه و نمایش مبالغ مالی در تمامی بخش‌های برنامه</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Currency Switcher Card */}
          <div className="p-4 rounded-2xl border border-[#e0e2eb] bg-[#f9f9ff] space-y-3">
            <label className="block text-xs font-bold text-[#181c22]">واحد پول پایه:</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCurrencyChange('TOMAN')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                  settings.currencyUnit === 'TOMAN'
                    ? 'bg-[#005ac1] text-white border-[#005ac1] shadow-xs'
                    : 'bg-white text-[#424753] border-[#c2c6d5] hover:bg-[#f2f3fc]'
                }`}
              >
                تومان
              </button>
              <button
                type="button"
                onClick={() => handleCurrencyChange('RIAL')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                  settings.currencyUnit === 'RIAL'
                    ? 'bg-[#005ac1] text-white border-[#005ac1] shadow-xs'
                    : 'bg-white text-[#424753] border-[#c2c6d5] hover:bg-[#f2f3fc]'
                }`}
              >
                ریال
              </button>
            </div>
            <p className="text-[11px] text-[#727784]">
              تمام تراکنش‌ها به صورت استاندارد ذخیره می‌شوند و طبق این تنظیم نمایش داده خواهند شد.
            </p>
          </div>

          {/* Digit Style Switcher Card */}
          <div className="p-4 rounded-2xl border border-[#e0e2eb] bg-[#f9f9ff] space-y-3">
            <label className="block text-xs font-bold text-[#181c22]">نوع نمایش ارقام:</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleNumberStyleChange('persian')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                  settings.numberStyle === 'persian'
                    ? 'bg-[#005ac1] text-white border-[#005ac1] shadow-xs'
                    : 'bg-white text-[#424753] border-[#c2c6d5] hover:bg-[#f2f3fc]'
                }`}
              >
                فارسی (۱۲۳)
              </button>
              <button
                type="button"
                onClick={() => handleNumberStyleChange('latin')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                  settings.numberStyle === 'latin'
                    ? 'bg-[#005ac1] text-white border-[#005ac1] shadow-xs'
                    : 'bg-white text-[#424753] border-[#c2c6d5] hover:bg-[#f2f3fc]'
                }`}
              >
                English (123)
              </button>
            </div>
            <p className="text-[11px] text-[#727784]">
              نمایش ارقام در گزارش‌ها، نمودارها و جدول‌ها به این فونت رقم تبدیل می‌شوند.
            </p>
          </div>

          {/* Export Default Format Card */}
          <div className="p-4 rounded-2xl border border-[#e0e2eb] bg-[#f9f9ff] space-y-3">
            <label className="block text-xs font-bold text-[#181c22]">فرمت خروجی پیش‌فرض:</label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => handleExportFormatChange('pdf')}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                  settings.defaultExportFormat === 'pdf'
                    ? 'bg-[#005ac1] text-white border-[#005ac1] shadow-xs'
                    : 'bg-white text-[#424753] border-[#c2c6d5] hover:bg-[#f2f3fc]'
                }`}
              >
                PDF
              </button>
              <button
                type="button"
                onClick={() => handleExportFormatChange('png')}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                  settings.defaultExportFormat === 'png'
                    ? 'bg-[#005ac1] text-white border-[#005ac1] shadow-xs'
                    : 'bg-white text-[#424753] border-[#c2c6d5] hover:bg-[#f2f3fc]'
                }`}
              >
                PNG
              </button>
              <button
                type="button"
                onClick={() => handleExportFormatChange('html')}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                  settings.defaultExportFormat === 'html'
                    ? 'bg-[#005ac1] text-white border-[#005ac1] shadow-xs'
                    : 'bg-white text-[#424753] border-[#c2c6d5] hover:bg-[#f2f3fc]'
                }`}
              >
                HTML
              </button>
            </div>
            <p className="text-[11px] text-[#727784]">
              فرمت اولیه انتخاب‌شده هنگام کلیک روی دکمه دریافت گزارش.
            </p>
          </div>
        </div>
      </div>

      {/* Grid Section 3: Categories Management */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#e0e2eb] shadow-xs space-y-6">
        <div className="flex items-center gap-2.5 text-[#004394]">
          <div className="w-9 h-9 rounded-2xl bg-[#c8d8ff] flex items-center justify-center">
            <Tag className="w-5 h-5 text-[#004394]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#181c22]">مدیریت دسته‌بندی‌های تراکنش</h2>
            <p className="text-xs text-[#727784]">افزودن برچسب‌ها و دسته‌بندی‌های سفارشی برای درآمد و هزینه</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Income Categories */}
          <div className="p-5 rounded-2xl border border-[#e0e2eb] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#006e2e] flex items-center gap-1">
                <span>دسته‌بندی‌های درآمد</span>
              </span>
              <span className="text-[11px] text-[#727784] font-medium">
                {settings.incomeCategories.length} برچسب
              </span>
            </div>

            {/* Existing Chips */}
            <div className="flex flex-wrap gap-2 min-h-[60px] p-2 bg-[#f9f9ff] rounded-xl border border-[#e0e2eb]/60">
              {settings.incomeCategories.map((cat, idx) => (
                <span
                  key={`inc-cat-${cat}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#93f9a2]/40 text-[#005321] border border-[#77dc89]/40"
                >
                  <span>{cat}</span>
                  {settings.incomeCategories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveIncomeCategory(cat)}
                      className="hover:text-[#ba1a1a] transition-colors"
                      title="حذف دسته‌بندی"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </span>
              ))}
            </div>

            {/* Add New Income Category Form */}
            <form onSubmit={handleAddIncomeCategory} className="flex gap-2">
              <input
                type="text"
                value={newIncomeCat}
                onChange={(e) => setNewIncomeCat(e.target.value)}
                placeholder="عنوان دسته‌بندی جدید..."
                className="flex-1 px-3 py-2 rounded-xl border border-[#c2c6d5] text-xs focus:border-[#005ac1] outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#006e2e] hover:bg-[#005321] text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن</span>
              </button>
            </form>
          </div>

          {/* Expense Categories */}
          <div className="p-5 rounded-2xl border border-[#e0e2eb] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#ba1a1a] flex items-center gap-1">
                <span>دسته‌بندی‌های هزینه</span>
              </span>
              <span className="text-[11px] text-[#727784] font-medium">
                {settings.expenseCategories.length} برچسب
              </span>
            </div>

            {/* Existing Chips */}
            <div className="flex flex-wrap gap-2 min-h-[60px] p-2 bg-[#f9f9ff] rounded-xl border border-[#e0e2eb]/60">
              {settings.expenseCategories.map((cat, idx) => (
                <span
                  key={`exp-cat-${cat}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#ffdad5]/60 text-[#93000a] border border-[#ffb4ab]/40"
                >
                  <span>{cat}</span>
                  {settings.expenseCategories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveExpenseCategory(cat)}
                      className="hover:text-[#ba1a1a] transition-colors"
                      title="حذف دسته‌بندی"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </span>
              ))}
            </div>

            {/* Add New Expense Category Form */}
            <form onSubmit={handleAddExpenseCategory} className="flex gap-2">
              <input
                type="text"
                value={newExpenseCat}
                onChange={(e) => setNewExpenseCat(e.target.value)}
                placeholder="عنوان دسته‌بندی جدید..."
                className="flex-1 px-3 py-2 rounded-xl border border-[#c2c6d5] text-xs focus:border-[#005ac1] outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#ba1a1a] hover:bg-[#93000a] text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن</span>
              </button>
            </form>
          </div>

        </div>
      </div>

      {/* Grid Section 4: Data Maintenance & Backup */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#e0e2eb] shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[#004394]">
            <div className="w-9 h-9 rounded-2xl bg-[#c8d8ff] flex items-center justify-center">
              <Download className="w-5 h-5 text-[#004394]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#181c22]">پشتیبان‌گیری و مدیریت کامل داده‌ها</h2>
              <p className="text-xs text-[#727784]">پایگاه داده لوکال مرجع (IndexedDB)، ذخیره‌سازی همزمان و بازیابی فایل‌ها</p>
            </div>
          </div>
        </div>

        {/* Local DB Live Status Banner */}
        <div className="bg-[#f2f3fc] p-4 rounded-2xl border border-[#e0e2eb] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#005ac1] text-white flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-[#181c22]">وضعیت پایگاه داده لوکال مرورگر (IndexedDB):</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#93f9a2]/40 text-[#005321] border border-[#77dc89]/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#006e2e] animate-pulse" />
                  <span>فعال و همگام‌سازی‌شده</span>
                </span>
              </div>
              <div className="text-[11px] text-[#727784] mt-0.5">
                تعداد کل رکوردها در دیتابیس لوکال: {settings.numberStyle === 'persian' ? toPersianDigits(dbStats.transactionCount) : dbStats.transactionCount} مورد
              </div>
            </div>
          </div>

          <div className="text-xs font-mono font-semibold text-[#004394] bg-white px-3 py-1.5 rounded-xl border border-[#e0e2eb]">
            آخرین به‌روزرسانی: {dbStats.lastUpdated}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Export CSV File */}
          <button
            type="button"
            onClick={() => exportToCSV(transactions, 'all', settings.currencyUnit)}
            className="flex flex-col items-center justify-center text-center p-5 rounded-2xl border border-[#77dc89] bg-[#93f9a2]/10 hover:bg-[#93f9a2]/30 transition-all space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#006e2e]/10 text-[#006e2e] flex items-center justify-center group-hover:scale-110 transition-transform">
              <FileSpreadsheet className="w-5 h-5 text-[#006e2e]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#005321]">خروجی CSV (اکسل)</div>
              <div className="text-[11px] text-[#006e2e] mt-0.5">دانلود فایل .csv</div>
            </div>
          </button>

          {/* Export JSON Backup */}
          <button
            type="button"
            onClick={handleExportBackupJSON}
            className="flex flex-col items-center justify-center text-center p-5 rounded-2xl border border-[#c2c6d5] bg-white hover:bg-[#f2f3fc] transition-all space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#005ac1]/10 text-[#005ac1] flex items-center justify-center group-hover:scale-110 transition-transform">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#181c22]">دانلود نسخه پشتیبان</div>
              <div className="text-[11px] text-[#727784] mt-0.5">خروجی JSON کامل</div>
            </div>
          </button>

          {/* Import JSON Backup */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center text-center p-5 rounded-2xl border border-[#c2c6d5] bg-white hover:bg-[#f2f3fc] transition-all space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#005ac1]/10 text-[#005ac1] flex items-center justify-center group-hover:scale-110 transition-transform">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#181c22]">بازیابی فایل پشتیبان</div>
              <div className="text-[11px] text-[#727784] mt-0.5">بارگذاری فایل JSON</div>
            </div>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json"
            className="hidden"
          />

          {/* Reset to Initial Sample Data */}
          <button
            type="button"
            onClick={onResetData}
            className="flex flex-col items-center justify-center text-center p-5 rounded-2xl border border-[#c2c6d5] bg-white hover:bg-[#f2f3fc] transition-all space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#d97706]/10 text-[#d97706] flex items-center justify-center group-hover:scale-110 transition-transform">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#181c22]">بازنشانی داده‌های نمونه</div>
              <div className="text-[11px] text-[#727784] mt-0.5">بازیابی اطلاعات اولیه</div>
            </div>
          </button>

          {/* Clear All Transactions */}
          <button
            type="button"
            onClick={onClearAllData}
            className="flex flex-col items-center justify-center text-center p-5 rounded-2xl border border-[#ffb4ab] bg-[#ffdad5]/30 hover:bg-[#ffdad5] transition-all space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#ba1a1a]/10 text-[#ba1a1a] flex items-center justify-center group-hover:scale-110 transition-transform">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#ba1a1a]">پاک‌سازی کامل لیست</div>
              <div className="text-[11px] text-[#93000a] mt-0.5">حذف تمام تراکنش‌ها</div>
            </div>
          </button>
        </div>
      </div>

      {/* Info & App Version Card */}
      <div className="bg-[#f2f3fc] rounded-3xl p-6 border border-[#e0e2eb] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#727784]">
        <div className="flex items-center gap-3">
          <Building className="w-5 h-5 text-[#004394]" />
          <div>
            <div className="font-bold text-[#181c22]">سیستم حسابداری شخصی Financely</div>
            <div>طراحی با بالاتری استاندارد تجربیات کاربری جهت مدیریت هوشمند حساب‌های مالی شما</div>
          </div>
        </div>
        <div className="text-left font-mono font-bold text-[#004394] bg-white px-3 py-1.5 rounded-xl border border-[#e0e2eb]">
          نسخه ۱٫۲٫۰ (ویرایش پیشرفته)
        </div>
      </div>
    </div>
  );
};
