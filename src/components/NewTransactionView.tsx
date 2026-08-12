import React, { useState } from 'react';
import {
  PlusCircle,
  MinusCircle,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { CurrencyUnit, NumberStyle, Transaction, TransactionType } from '../types';
import {
  formatNumberWithCommas,
  getCurrentJalaliDate,
  parsePersianInputToNumber,
} from '../utils/formatters';
import { JalaliDatePicker } from './JalaliDatePicker';

interface NewTransactionViewProps {
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onNavigateToDashboard: () => void;
  currencyUnit: CurrencyUnit;
  numberStyle: NumberStyle;
  incomeCategories?: string[];
  expenseCategories?: string[];
}

export const NewTransactionView: React.FC<NewTransactionViewProps> = ({
  onAddTransaction,
  onNavigateToDashboard,
  currencyUnit,
  numberStyle,
  incomeCategories = ['حقوق', 'پاداش', 'سرمایه‌گذاری', 'فروش کالا', 'سایر'],
  expenseCategories = ['اجاره خانه', 'خرید خواروبار', 'قبوض', 'هزینه روزمره', 'تعمیر خودرو', 'پزشکی و درمان', 'پوشاک', 'تفریح و سفر'],
}) => {
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState(getCurrentJalaliDate());
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const activeCategories = txType === 'income' ? incomeCategories : expenseCategories;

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

    // Convert amount to Rials for unified database storage
    const amountInRials = currencyUnit === 'TOMAN' ? numericAmount * 10 : numericAmount;
    const defaultCat = category || (txType === 'income' ? 'درآمد' : 'هزینه روزمره');

    onAddTransaction({
      type: txType,
      title: title.trim(),
      category: defaultCat,
      amount: amountInRials,
      date: dateInput.trim() || getCurrentJalaliDate(),
      description: description.trim(),
    });

    if (redirectAfterAdd) {
      onNavigateToDashboard();
    } else {
      // Show Toast & reset form for another item
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
      setTitle('');
      setCategory('');
      setDescription('');
      setAmountInput('');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Success Notification Toast */}
      {showSuccessToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#006e2e] text-white px-6 py-3.5 rounded-2xl shadow-xl flex items-center gap-2.5 text-sm font-bold animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-[#93f9a2]" />
          <span>تراکنش با موفقیت ثبت شد! می‌توانید مورد بعدی را وارد کنید.</span>
        </div>
      )}

      {/* Top Navigation & Header */}
      <div className="flex items-center justify-between border-b border-[#e0e2eb] pb-5">
        <button
          type="button"
          onClick={onNavigateToDashboard}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-[#c2c6d5] hover:bg-[#f2f3fc] text-[#004394] font-bold text-xs transition-colors shadow-xs"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به داشبورد</span>
        </button>

        <div className="flex items-center gap-2 text-[#004394]">
          <Sparkles className="w-5 h-5 text-[#005ac1]" />
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#181c22]">
            صفحه ثبت مورد جدید
          </h1>
        </div>
      </div>

      {/* Main Creation Card */}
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
                <PlusCircle className={`w-6 h-6 ${txType === 'income' ? 'text-[#005ac1]' : 'text-[#727784]'}`} />
                <div className="text-center sm:text-right">
                  <div>پولی که اومده (درآمد)</div>
                  <div className="text-[11px] font-normal text-[#727784]">حقوق، فروش، واریزی...</div>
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
                <MinusCircle className={`w-6 h-6 ${txType === 'expense' ? 'text-[#ba1a1a]' : 'text-[#727784]'}`} />
                <div className="text-center sm:text-right">
                  <div>پولی که رفته (هزینه)</div>
                  <div className="text-[11px] font-normal text-[#727784]">خرید، اجاره، قبوض...</div>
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
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً: حقوق این ماه، خرید لوازم منزل..."
              className="w-full px-4 py-3.5 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] focus:ring-2 focus:ring-[#005ac1]/20 outline-none text-base font-bold text-[#181c22] placeholder-[#727784] transition-all"
            />
          </div>

          {/* Step 3: Amount Input */}
          <div className="space-y-2">
            <label className="block text-xs font-extrabold text-[#181c22]">
              ۳. مبلغ دقیق ({currencyUnit === 'RIAL' ? 'ریال' : 'تومان'}):
            </label>
            <div className="relative">
              <input
                type="text"
                value={amountInput}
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
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="مثلاً: شماره کارت مقصد، شماره فاکتور، یادداشت شخصی..."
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
    </div>
  );
};
