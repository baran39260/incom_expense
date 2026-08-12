import React, { useState } from 'react';
import {
  Printer,
  Download,
  Image as ImageIcon,
  FileSpreadsheet,
  FileType,
  Landmark,
  ArrowUp,
  ArrowDown,
  TrendingUp,
  Search,
  Filter,
  Plus,
  Trash2,
  Calendar,
  FileText,
} from 'lucide-react';
import { CurrencyUnit, ExportFormat, NumberStyle, ToastState, Transaction } from '../types';
import { formatCurrency, formatTransactionAmount, toPersianDigits } from '../utils/formatters';
import { exportToCSV, exportToExcel, exportToHTML, exportToPDF, exportToPNG } from '../utils/exportHelpers';
import { JalaliDatePicker } from './JalaliDatePicker';
import { ExportConfirmModal } from './ExportConfirmModal';

interface ReportViewProps {
  transactions: Transaction[];
  onDeleteTransaction: (id: string) => void;
  onAddTransaction: (newTx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  currencyUnit: CurrencyUnit;
  numberStyle: NumberStyle;
  onToast?: (toast: ToastState) => void;
}

export const ReportView: React.FC<ReportViewProps> = ({
  transactions,
  onDeleteTransaction,
  onAddTransaction,
  currencyUnit,
  numberStyle,
  onToast,
}) => {
  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [reportPeriod, setReportPeriod] = useState('مهر ۱۴۰۲');
  const [docNumber, setDocNumber] = useState('۱۴۰۲-۹۹۸۱۲');
  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmFormat, setConfirmFormat] = useState<ExportFormat | null>(null);

  // New Transaction Form state for quick add in report view
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newType, setNewType] = useState<'income' | 'expense'>('income');
  const [newDate, setNewDate] = useState('۱۴۰۲/۰۷/۳۰');

  // Trigger confirmed export
  const handleConfirmExport = () => {
    if (!confirmFormat) return;
    if (confirmFormat === 'pdf') {
      exportToPDF('report-export-container', 'financely-report.pdf', currencyUnit, onToast);
    } else if (confirmFormat === 'png') {
      exportToPNG('report-export-container', 'financely-report.png', onToast);
    } else if (confirmFormat === 'csv') {
      exportToCSV(transactions, 'all', currencyUnit, undefined, onToast);
    } else if (confirmFormat === 'excel') {
      exportToExcel(transactions, 'all', currencyUnit, undefined, onToast);
    } else if (confirmFormat === 'html') {
      exportToHTML(
        transactions,
        { balance: netBalance, income: totalIncome, expense: totalExpense },
        'all',
        currencyUnit,
        numberStyle,
        onToast
      );
    }
  };

  // Compute Totals
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense;

  // Filtered List
  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      t.title.includes(searchTerm) || t.category.includes(searchTerm);
    const matchesType =
      filterType === 'all' || t.type === filterType;
    return matchesSearch && matchesType;
  });

  // Handle Quick Add Modal Submit
  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(newAmount.replace(/,/g, ''), 10);
    if (!newTitle || isNaN(parsed) || parsed <= 0) {
      alert('اطلاعات تراکنش را به درستی وارد نمایید.');
      return;
    }
    onAddTransaction({
      type: newType,
      title: newTitle,
      category: newCategory || (newType === 'income' ? 'درآمد' : 'هزینه روزمره'),
      amount: parsed,
      date: newDate || '۱۴۰۲/۰۷/۳۰',
      description: newDescription.trim(),
    });
    setNewTitle('');
    setNewDescription('');
    setNewAmount('');
    setShowAddModal(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      
      {/* Printable Report Wrapper */}
      <div
        id="report-export-container"
        className="bg-white rounded-3xl p-6 sm:p-10 border border-[#e0e2eb] shadow-md space-y-8 print:border-none print:shadow-none print:p-0"
      >
        {/* Top Report Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#e0e2eb] pb-6 gap-4">
          
          {/* Action Icons (CSV, Excel, PDF, Image, Download, Print) */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              onClick={() => setConfirmFormat('csv')}
              title="خروجی فایل CSV"
              className="p-2.5 rounded-xl border border-[#006e2e]/30 text-[#006e2e] bg-[#93f9a2]/10 hover:bg-[#93f9a2]/40 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#006e2e]" />
              <span className="hidden sm:inline">CSV (.csv)</span>
            </button>
            <button
              onClick={() => setConfirmFormat('excel')}
              title="خروجی فایل اکسل (CSV)"
              className="p-2.5 rounded-xl border border-[#77dc89] text-[#006e2e] bg-[#93f9a2]/20 hover:bg-[#93f9a2]/50 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#006e2e]" />
              <span className="hidden sm:inline">اکسل (.csv)</span>
            </button>
            <button
              onClick={() => setConfirmFormat('pdf')}
              title="خروجی فایل PDF"
              className="p-2.5 rounded-xl border border-[#ba1a1a]/30 text-[#ba1a1a] bg-[#ffdad6]/20 hover:bg-[#ffdad6]/50 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <FileType className="w-4 h-4 text-[#ba1a1a]" />
              <span className="hidden sm:inline">پی‌دی‌اف (.pdf)</span>
            </button>
            <button
              onClick={() => setConfirmFormat('png')}
              title="خروجی تصویر (PNG)"
              className="p-2.5 rounded-xl border border-[#c2c6d5] text-[#005ac1] hover:bg-[#d8e2ff]/40 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <ImageIcon className="w-4 h-4" />
              <span className="hidden sm:inline">تصویر (.png)</span>
            </button>
            <button
              onClick={() => setConfirmFormat('html')}
              title="خروجی فایل HTML"
              className="p-2.5 rounded-xl border border-[#c2c6d5] text-[#005ac1] hover:bg-[#d8e2ff]/40 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">HTML</span>
            </button>
            <button
              onClick={() => window.print()}
              title="پرینت مرورگر"
              className="p-2.5 rounded-xl border border-[#c2c6d5] text-[#005ac1] hover:bg-[#d8e2ff]/40 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">پرینت</span>
            </button>
          </div>

          {/* Report Period & Doc Number */}
          <div className="text-center sm:text-right">
            <div className="text-xs font-semibold text-[#424753]">
              دوره گزارش: <span className="font-bold text-[#181c22]">{reportPeriod}</span>
            </div>
            <div className="text-xs text-[#727784] mt-0.5">
              شماره سند: <span className="font-mono text-[#181c22]">{docNumber}</span>
            </div>
          </div>

          {/* Logo */}
          <div className="flex items-center gap-2 text-[#004394] justify-center sm:justify-end">
            <span className="text-2xl font-black tracking-tight">Financely</span>
            <Landmark className="w-6 h-6" />
          </div>
        </div>

        {/* Report Main Header Title */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#181c22]">
            گزارش جامع مالی
          </h1>
          <p className="text-xs sm:text-sm text-[#727784] font-medium">
            خلاصه وضعیت درآمد و هزینه‌ها در دوره مشخص شده
          </p>
        </div>

        {/* 3 Metric Cards Row (Matching Screenshot 2) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Card 1: Final Balance (تراز نهایی) */}
          <div className="bg-white rounded-2xl p-5 border border-[#e0e2eb] flex flex-col justify-between space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#424753]">تراز نهایی</span>
              <div className="w-8 h-8 rounded-full bg-[#005ac1] text-white flex items-center justify-center">
                <Landmark className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#004394]">
                {formatCurrency(netBalance, currencyUnit, numberStyle)}
              </div>
              <div className="text-[11px] text-[#006e2e] font-semibold flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3" />
                <span>+۱۲٪ نسبت به ماه قبل</span>
              </div>
            </div>
          </div>

          {/* Card 2: Total Income (مجموع درآمدها) */}
          <div className="bg-white rounded-2xl p-5 border border-[#e0e2eb] flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#424753]">مجموع درآمدها</span>
              <div className="w-8 h-8 rounded-full bg-[#93f9a2] text-[#006e2e] flex items-center justify-center">
                <ArrowDown className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#006e2e]">
                {formatCurrency(totalIncome, currencyUnit, numberStyle)}
              </div>
              <div className="text-[11px] text-[#727784] font-medium mt-1">
                شامل حقوق و پاداش
              </div>
            </div>
          </div>

          {/* Card 3: Total Expenses (مجموع هزینه‌ها) */}
          <div className="bg-white rounded-2xl p-5 border border-[#e0e2eb] flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#424753]">مجموع هزینه‌ها</span>
              <div className="w-8 h-8 rounded-full bg-[#ffdad5] text-[#ba1a1a] flex items-center justify-center">
                <ArrowUp className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#ba1a1a]">
                {formatCurrency(totalExpense, currencyUnit, numberStyle)}
              </div>
              <div className="text-[11px] text-[#727784] font-medium mt-1">
                مربوط به {numberStyle === 'persian' ? toPersianDigits(transactions.length) : transactions.length} تراکنش
              </div>
            </div>
          </div>
        </div>

        {/* Transaction List Table Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[#181c22]">لیست تراکنش‌ها</h2>

            {/* Interactive Search & Action Controls (no-print) */}
            <div className="flex items-center gap-2 no-print">
              {/* Search Box */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="جستجو..."
                  value={searchTerm || ''}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-[#c2c6d5] text-xs focus:border-[#005ac1] outline-none"
                />
                <Search className="w-3.5 h-3.5 text-[#727784] absolute left-2.5 top-1/2 -translate-y-1/2" />
              </div>

              {/* Type Filter */}
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as any)}
                className="px-3 py-1.5 rounded-xl border border-[#c2c6d5] text-xs font-semibold text-[#424753] bg-white outline-none"
              >
                <option value="all">همه تراکنش‌ها</option>
                <option value="income">درآمدها</option>
                <option value="expense">هزینه‌ها</option>
              </select>

              {/* Quick Add Button */}
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#005ac1] text-white text-xs font-bold hover:bg-[#004394] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن</span>
              </button>
            </div>
          </div>

          {/* Table Container */}
          <div className="border border-[#e0e2eb] rounded-2xl overflow-hidden">
            <table className="w-full text-right border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#f2f3fc] text-[#424753] font-bold border-b border-[#e0e2eb]">
                  <th className="py-3 px-4 w-32">تاریخ</th>
                  <th className="py-3 px-4">شرح تراکنش</th>
                  <th className="py-3 px-4 text-center w-36">نوع</th>
                  <th className="py-3 px-4 text-left w-44">مبلغ (تومان)</th>
                  <th className="py-3 px-2 text-center w-12 no-print">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e0e2eb]">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#727784]">
                      هیچ تراکنشی یافت نشد.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#f9f9ff] transition-colors avoid-break">
                      <td className="py-3.5 px-4 font-medium text-[#424753] align-middle">{tx.date}</td>
                      <td className="py-3.5 px-4 font-bold text-[#181c22] align-middle">
                        <div>{tx.title}</div>
                        {tx.description && (
                          <div className="text-[11px] font-normal text-[#727784] mt-0.5">{tx.description}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center align-middle">
                        <span
                          className={`inline-flex items-center justify-center text-center px-3 py-1 rounded-full font-bold text-xs border leading-none ${
                            tx.type === 'income'
                              ? 'bg-[#93f9a2] text-[#005321] border-[#72f687]'
                              : 'bg-[#ffdad5] text-[#930009] border-[#ffb3ac]'
                          }`}
                        >
                          {tx.category}
                        </span>
                      </td>
                      <td
                        className={`py-3.5 px-4 font-extrabold text-left ${
                          tx.type === 'income' ? 'text-[#006e2e]' : 'text-[#ba1a1a]'
                        }`}
                      >
                        {formatTransactionAmount(tx.amount, tx.type, currencyUnit, numberStyle)}
                      </td>
                      <td className="py-3.5 px-2 text-center no-print">
                        <button
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="p-1 rounded-lg text-[#727784] hover:text-[#ba1a1a] hover:bg-[#ffdad6]"
                          title="حذف تراکنش"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer (Matching Screenshot 2) */}
        <div className="pt-6 border-t border-[#e0e2eb] flex flex-col sm:flex-row items-center justify-between text-xs text-[#727784] gap-2">
          <div>
            Financely Financial Systems. All rights reserved. Generated on 2024 Oct 24
          </div>
          <div className="flex items-center gap-1.5 font-bold text-[#424753]">
            <span>تولید شده توسط سیستم حسابداری شخصی Financely</span>
            <Landmark className="w-4 h-4 text-[#004394]" />
          </div>
        </div>
      </div>

      {/* Quick Add Modal (no-print) */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-[#181c22]">افزودن تراکنش سریع</h3>
            <form onSubmit={handleQuickAdd} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">نوع:</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as any)}
                  className="w-full p-2 rounded-xl border border-[#c2c6d5] text-xs"
                >
                  <option value="income">درآمد (+)</option>
                  <option value="expense">هزینه (-)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">عنوان:</label>
                <input
                  type="text"
                  value={newTitle || ''}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="عنوان تراکنش"
                  className="w-full p-2 rounded-xl border border-[#c2c6d5] text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">توضیحات تکمیلی (اختیاری):</label>
                <input
                  type="text"
                  value={newDescription || ''}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="توضیحات یا یادداشت اضافه"
                  className="w-full p-2 rounded-xl border border-[#c2c6d5] text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">مبلغ (به تومان):</label>
                <input
                  type="text"
                  value={newAmount || ''}
                  onChange={(e) => setNewAmount(e.target.value)}
                  placeholder="مثلاً ۱۰,۰۰۰,۰۰۰"
                  className="w-full p-2 rounded-xl border border-[#c2c6d5] text-xs dir-ltr"
                  required
                />
              </div>

              <div>
                <JalaliDatePicker
                  label="تاریخ:"
                  value={newDate}
                  onChange={(d) => setNewDate(d)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#c2c6d5] text-xs font-semibold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#005ac1] text-white text-xs font-bold"
                >
                  ثبت
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Export Confirmation Modal */}
      {confirmFormat && (
        <ExportConfirmModal
          isOpen={!!confirmFormat}
          onClose={() => setConfirmFormat(null)}
          onConfirm={handleConfirmExport}
          format={confirmFormat}
          itemCount={transactions.length}
          currencyUnit={currencyUnit}
        />
      )}
    </div>
  );
};
