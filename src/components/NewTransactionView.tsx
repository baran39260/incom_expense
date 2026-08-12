import React, { useState } from 'react';
import {
  PlusCircle,
  MinusCircle,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  RotateCcw,
  MessageSquareCode,
  FileText,
  Trash2,
  Zap,
  Check,
} from 'lucide-react';
import { CurrencyUnit, NumberStyle, Transaction, TransactionType } from '../types';
import {
  formatCurrency,
  formatTransactionAmount,
  formatNumberWithCommas,
  getCurrentJalaliDate,
  parsePersianInputToNumber,
  toPersianDigits,
} from '../utils/formatters';
import { JalaliDatePicker } from './JalaliDatePicker';
import { parseBankSmsText, ParsedSmsTransaction } from '../utils/smsParser';

interface NewTransactionViewProps {
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onBatchAddTransactions?: (txs: Omit<Transaction, 'id' | 'createdAt'>[]) => void;
  onNavigateToDashboard: () => void;
  currencyUnit: CurrencyUnit;
  numberStyle: NumberStyle;
  incomeCategories?: string[];
  expenseCategories?: string[];
}

export const NewTransactionView: React.FC<NewTransactionViewProps> = ({
  onAddTransaction,
  onBatchAddTransactions,
  onNavigateToDashboard,
  currencyUnit,
  numberStyle,
  incomeCategories = ['حقوق', 'پاداش', 'سرمایه‌گذاری', 'فروش کالا', 'واریزی', 'سایر'],
  expenseCategories = [
    'انتقالی',
    'کارمزد بانک',
    'اجاره خانه',
    'خرید خواروبار',
    'قبوض',
    'هزینه روزمره',
    'تعمیر خودرو',
    'پزشکی و درمان',
    'پوشاک',
    'تفریح و سفر',
  ],
}) => {
  // Mode Selection: 'single' | 'sms'
  const [entryMode, setEntryMode] = useState<'single' | 'sms'>('single');

  // Single Form State
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState(getCurrentJalaliDate());
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  // SMS Import State
  const [smsRawText, setSmsRawText] = useState('');
  const [smsGlobalNote, setSmsGlobalNote] = useState('انتقال به حساب عارف حمودی');
  const [parsedItems, setParsedItems] = useState<ParsedSmsTransaction[]>([]);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const numeric = parsePersianInputToNumber(rawVal);
    setAmountInput(formatNumberWithCommas(numeric));
  };

  const handleFormSubmit = (e: React.FormEvent, redirectAfterAdd = true) => {
    e.preventDefault();

    const numericAmount = parsePersianInputToNumber(amountInput);
    if (!title.trim() || numericAmount <= 0) {
      alert('لطفاً بابت/عنوان تراکنش و مبلغ معتبر را وارد نمایید.');
      return;
    }

    // Convert input amount to Tomans (our unified base storage)
    const amountInTomans = currencyUnit === 'RIAL' ? Math.round(numericAmount / 10) : numericAmount;
    const defaultCat = category || (txType === 'income' ? 'درآمد' : 'هزینه روزمره');

    onAddTransaction({
      type: txType,
      title: title.trim(),
      category: defaultCat,
      amount: amountInTomans,
      date: dateInput.trim() || getCurrentJalaliDate(),
      description: description.trim(),
    });

    if (redirectAfterAdd) {
      onNavigateToDashboard();
    } else {
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
      setTitle('');
      setCategory('');
      setDescription('');
      setAmountInput('');
    }
  };

  // Process SMS Text Action
  const handleProcessSmsText = () => {
    if (!smsRawText.trim()) {
      alert('لطفاً متن پیامک‌های بانکی را در کادر مربوطه وارد نمایید.');
      return;
    }
    const items = parseBankSmsText(smsRawText, smsGlobalNote);
    if (items.length === 0) {
      alert('هیچ تراکنش معتبری از متن وارد شده شناسایی نشد. لطفاً از فرمت پیامک‌های بانکی مطمئن شوید.');
    } else {
      setParsedItems(items);
    }
  };

  // Remove parsed item from list
  const handleRemoveParsedItem = (id: string) => {
    setParsedItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Submit All Parsed SMS Items
  const handleConfirmBatchSmsImport = () => {
    if (parsedItems.length === 0) return;

    const formattedList = parsedItems.map((item) => ({
      type: item.type,
      title: item.title,
      category: item.category,
      amount: item.amount,
      date: item.date,
      description: item.description,
    }));

    if (onBatchAddTransactions) {
      onBatchAddTransactions(formattedList);
    } else {
      formattedList.forEach((tx) => onAddTransaction(tx));
    }

    onNavigateToDashboard();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Success Notification Toast */}
      {showSuccessToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#006e2e] text-white px-6 py-3.5 rounded-2xl shadow-xl flex items-center gap-2.5 text-sm font-bold animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-[#93f9a2]" />
          <span>تراکنش با موفقیت ثبت شد! می‌توانید مورد بعدی را وارد کنید.</span>
        </div>
      )}

      {/* Top Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#e0e2eb] pb-5 gap-4">
        <button
          type="button"
          onClick={onNavigateToDashboard}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-[#c2c6d5] hover:bg-[#f2f3fc] text-[#004394] font-bold text-xs transition-colors shadow-xs self-start sm:self-auto"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به داشبورد</span>
        </button>

        <div className="flex items-center gap-2 text-[#004394]">
          <Sparkles className="w-5 h-5 text-[#005ac1]" />
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#181c22]">
            ثبت تراکنش و استخراج هوشمند پیامک
          </h1>
        </div>
      </div>

      {/* Entry Mode Switcher Tabs */}
      <div className="flex p-1 bg-[#f2f3fc] rounded-2xl border border-[#e0e2eb] max-w-md mx-auto">
        <button
          type="button"
          onClick={() => setEntryMode('single')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            entryMode === 'single'
              ? 'bg-[#005ac1] text-white shadow-xs'
              : 'text-[#424753] hover:text-[#181c22]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>ثبت دستی فردی</span>
        </button>

        <button
          type="button"
          onClick={() => setEntryMode('sms')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            entryMode === 'sms'
              ? 'bg-[#005ac1] text-white shadow-xs'
              : 'text-[#004394] hover:text-[#181c22] font-extrabold'
          }`}
        >
          <MessageSquareCode className="w-4 h-4" />
          <span>ورود هوشمند پیامک بانکی</span>
        </button>
      </div>

      {/* MODE 1: Single Manual Entry */}
      {entryMode === 'single' ? (
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#e0e2eb] shadow-sm space-y-8">
          <form onSubmit={(e) => handleFormSubmit(e, true)} className="space-y-7">
            {/* Step 1: Transaction Type Selection */}
            <div className="space-y-3">
              <label className="block text-xs font-extrabold text-[#181c22]">
                ۱. نوع تراکنش را مشخص کنید:
              </label>

              <div className="grid grid-cols-2 gap-4">
                {/* Income Button */}
                <button
                  type="button"
                  onClick={() => {
                    setTxType('income');
                    setCategory('');
                  }}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-2.5 py-4 px-4 rounded-2xl border-2 transition-all font-bold text-sm ${
                    txType === 'income'
                      ? 'border-[#005ac1] bg-[#005ac1]/10 text-[#004394] shadow-xs scale-[1.02]'
                      : 'border-[#c2c6d5] text-[#727784] bg-white hover:border-[#727784]'
                  }`}
                >
                  <PlusCircle
                    className={`w-6 h-6 ${txType === 'income' ? 'text-[#005ac1]' : 'text-[#727784]'}`}
                  />
                  <div className="text-center sm:text-right">
                    <div>پولی که اومده (درآمد)</div>
                    <div className="text-[11px] font-normal text-[#727784]">
                      حقوق، فروش، واریزی...
                    </div>
                  </div>
                </button>

                {/* Expense Button */}
                <button
                  type="button"
                  onClick={() => {
                    setTxType('expense');
                    setCategory('');
                  }}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-2.5 py-4 px-4 rounded-2xl border-2 transition-all font-bold text-sm ${
                    txType === 'expense'
                      ? 'border-[#ba1a1a] bg-[#ba1a1a]/10 text-[#93000a] shadow-xs scale-[1.02]'
                      : 'border-[#c2c6d5] text-[#727784] bg-white hover:border-[#727784]'
                  }`}
                >
                  <MinusCircle
                    className={`w-6 h-6 ${txType === 'expense' ? 'text-[#ba1a1a]' : 'text-[#727784]'}`}
                  />
                  <div className="text-center sm:text-right">
                    <div>پولی که رفته (هزینه / انتقال)</div>
                    <div className="text-[11px] font-normal text-[#727784]">
                      خرید، حواله، کارمزد...
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Step 2: Title & Category Tags */}
            <div className="space-y-3">
              <label className="block text-xs font-extrabold text-[#181c22]">
                ۲. بابت چی بود؟ (عنوان یا موضوع):
              </label>
              <input
                type="text"
                value={title || ''}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً: حواله ساتنا - بانک ملی، کارمزد انتقال..."
                className="w-full px-4 py-3.5 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] focus:ring-2 focus:ring-[#005ac1]/20 outline-none text-base font-bold text-[#181c22] placeholder-[#727784] transition-all"
              />

              {/* Quick Category Suggestions */}
              <div className="flex flex-wrap gap-2 pt-1">
                {(txType === 'income' ? incomeCategories : expenseCategories).map((cat, idx) => (
                  <button
                    key={`new-tx-cat-${cat}-${idx}`}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                      category === cat
                        ? 'bg-[#005ac1] text-white border-[#005ac1]'
                        : 'bg-[#f2f3fc] text-[#424753] border-[#e0e2eb] hover:bg-[#e0e2eb]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Amount Input */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-[#181c22]">
                ۳. مبلغ دقیق ({currencyUnit === 'RIAL' ? 'ریال' : 'تومان'}):
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={amountInput || ''}
                  onChange={handleAmountChange}
                  placeholder="0"
                  className="w-full px-4 py-4 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] focus:ring-2 focus:ring-[#005ac1]/20 outline-none text-xl font-extrabold text-[#181c22] placeholder-[#c2c6d5] transition-all dir-ltr text-center"
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#727784]">
                  {currencyUnit === 'RIAL' ? 'ریال' : 'تومان'}
                </div>
              </div>
            </div>

            {/* Step 4: Additional Description */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-[#181c22]">
                ۴. توضیحات تکمیلی یا شماره پیگیری (اختیاری):
              </label>
              <input
                type="text"
                value={description || ''}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="مثلاً: انتقال به حساب عارف حمودی | شماره پیگیری Vcsx۰۰۶۸..."
                className="w-full px-4 py-3.5 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] focus:ring-2 focus:ring-[#005ac1]/20 outline-none text-sm text-[#181c22] placeholder-[#727784] transition-all"
              />
            </div>

            {/* Step 5: Date Selection */}
            <div className="space-y-2">
              <JalaliDatePicker
                label="۵. تاریخ تراکنش (شمسی):"
                value={dateInput}
                onChange={(newDate) => setDateInput(newDate)}
                placeholder="انتخاب تاریخ شمسی..."
              />
            </div>

            {/* Form Submit Action Buttons */}
            <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="submit"
                className="w-full bg-[#004394] hover:bg-[#005ac1] active:bg-[#003170] text-white py-4 px-6 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>ثبت نهایی و بازگشت به داشبورد</span>
              </button>

              <button
                type="button"
                onClick={(e) => handleFormSubmit(e, false)}
                className="w-full bg-[#f2f3fc] hover:bg-[#e0e2eb] text-[#004394] py-4 px-6 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 border border-[#e0e2eb] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>ثبت و افزودن مورد بعدی</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* MODE 2: Smart SMS & Bank Text Bulk Parser */
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#e0e2eb] shadow-sm space-y-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#004394]">
              <Zap className="w-5 h-5 text-[#005ac1]" />
              <h2 className="text-base font-bold text-[#181c22]">
                پردازش هوشمند پیامک‌های تراکنش بانک ملی و سایر بانک‌ها
              </h2>
            </div>
            <p className="text-xs text-[#727784]">
              متن پیامک‌های بانکی (حواله، کارمزد، واریز، برداشت) را در کادر زیر قرار دهید تا مبلغ،
              تاریخ، شماره پیگیری و نوع تراکنش‌ها به‌طور خودکار استخراج شوند.
            </p>
          </div>

          {/* SMS Raw Text Input Area */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#181c22] mb-2">
                متن پیامک‌ها یا رسیدهای بانکی:
              </label>
              <textarea
                rows={8}
                value={smsRawText || ''}
                onChange={(e) => setSmsRawText(e.target.value)}
                placeholder={`مثلاً:
بانک ملّی ایران
#كارمزد_ساتنا
مبلغ: ۳۷۵,۰۰۰- ریال
مانده: ۲۴,۹۹۹,۹۷۶,۴۲۷ ریال
شماره حساب: #۰۲۲۷۳۹۶۹۴۴۰۰۰
شعبه: 7626
شماره پیگیری: Vcsx۰۰۶۸
زمان: ۱۰:۵۹ ۱۴۰۵/۰۵/۱۸`}
                className="w-full p-4 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] focus:ring-2 focus:ring-[#005ac1]/20 outline-none text-xs font-mono leading-relaxed text-[#181c22] placeholder-[#9398a6] transition-all dir-rtl"
              />
            </div>

            {/* Global Note Input */}
            <div>
              <label className="block text-xs font-bold text-[#181c22] mb-2">
                نام دریافت‌کننده / بابت (افزودن به تمامی موارد):
              </label>
              <input
                type="text"
                value={smsGlobalNote || ''}
                onChange={(e) => setSmsGlobalNote(e.target.value)}
                placeholder="مثلاً: انتقال به حساب عارف حمودی"
                className="w-full px-4 py-3 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] outline-none text-xs font-semibold text-[#181c22]"
              />
            </div>

            <button
              type="button"
              onClick={handleProcessSmsText}
              className="w-full bg-[#005ac1] hover:bg-[#004394] text-white py-3.5 px-6 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>پردازش و استخراج هوشمند تراکنش‌ها</span>
            </button>
          </div>

          {/* Parsed Results Preview Area */}
          {parsedItems.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-[#e0e2eb]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#006e2e]">
                  <CheckCircle2 className="w-5 h-5" />
                  <h3 className="text-sm font-extrabold text-[#181c22]">
                    تراکنش‌های استخراج‌شده ({numberStyle === 'persian' ? toPersianDigits(parsedItems.length) : parsedItems.length} مورد)
                  </h3>
                </div>
                <span className="text-xs text-[#727784]">
                  بررسی کنید و با یک کلیک در دیتابیس ثبت نمایید
                </span>
              </div>

              <div className="space-y-3">
                {parsedItems.map((item, idx) => (
                  <div
                    key={`parsed-sms-${item.id}-${idx}`}
                    className="p-4 rounded-2xl border border-[#e0e2eb] bg-[#f9f9ff] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center justify-center text-center px-2.5 py-1 rounded-full text-[11px] font-extrabold leading-none ${
                            item.type === 'income'
                              ? 'bg-[#93f9a2] text-[#005321]'
                              : 'bg-[#ffdad5] text-[#93000a]'
                          }`}
                        >
                          {item.category}
                        </span>
                        <span className="text-xs font-bold text-[#181c22]">{item.title}</span>
                      </div>
                      <div className="text-xs text-[#727784] font-medium">
                        {item.description}
                      </div>
                      <div className="text-[11px] text-[#004394] font-semibold">
                        تاریخ: {item.date}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <div className="text-left font-black text-sm text-[#ba1a1a]">
                        {formatTransactionAmount(item.amount, item.type, currencyUnit, numberStyle)}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveParsedItem(item.id)}
                        className="p-1.5 rounded-lg text-[#727784] hover:text-[#ba1a1a] hover:bg-[#ffdad6] transition-colors"
                        title="حذف این مورد"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleConfirmBatchSmsImport}
                className="w-full bg-[#006e2e] hover:bg-[#005321] text-white py-4 px-6 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <Check className="w-5 h-5" />
                <span>
                  ثبت نهایی تمامی {numberStyle === 'persian' ? toPersianDigits(parsedItems.length) : parsedItems.length} تراکنش در داشبورد
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
