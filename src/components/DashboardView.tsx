import React, { useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Download,
  PlusCircle,
  FileCode,
  FileImage,
  FileType,
  FileSpreadsheet,
  FileText,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { CurrencyUnit, ExportFormat, ExportScope, NumberStyle, ToastState, Transaction } from '../types';
import {
  formatCurrency,
  formatTransactionAmount,
  toPersianDigits,
} from '../utils/formatters';
import { exportToCSV, exportToExcel, exportToHTML, exportToPDF, exportToPNG } from '../utils/exportHelpers';
import { ExportConfirmModal } from './ExportConfirmModal';

interface DashboardViewProps {
  transactions: Transaction[];
  onAddTransaction?: (newTx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onDeleteTransaction: (id: string) => void;
  currencyUnit: CurrencyUnit;
  numberStyle: NumberStyle;
  onNavigateToAddTransaction?: () => void;
  onToast?: (toast: ToastState) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  transactions,
  onDeleteTransaction,
  currencyUnit,
  numberStyle,
  onNavigateToAddTransaction,
  onToast,
}) => {
  // Export Settings State
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');
  const [exportScope, setExportScope] = useState<ExportScope>('all');
  const [isExporting, setIsExporting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Compute Totals
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense;

  // Execute Export
  const executeExport = async () => {
    setIsExporting(true);
    try {
      if (exportFormat === 'csv') {
        exportToCSV(transactions, exportScope, currencyUnit, undefined, onToast);
      } else if (exportFormat === 'excel') {
        exportToExcel(transactions, exportScope, currencyUnit, undefined, onToast);
      } else if (exportFormat === 'png') {
        await exportToPNG('dashboard-export-area', `financely-report-${Date.now()}.png`, onToast);
      } else if (exportFormat === 'html') {
        exportToHTML(
          transactions,
          { balance: netBalance, income: totalIncome, expense: totalExpense },
          exportScope,
          currencyUnit,
          numberStyle,
          onToast
        );
      } else {
        await exportToPDF('dashboard-export-area', `financely-report-${Date.now()}.pdf`, currencyUnit, onToast);
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportClick = () => {
    setShowConfirmModal(true);
  };


  return (
    <div id="dashboard-export-area" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Welcome Title & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-[#e0e2eb] shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#181c22] tracking-tight">
            سلام، خوش آمدید
          </h1>
          <p className="text-sm text-[#727784] font-medium mt-1">
            وضعیت مالی و خلاصه تراکنش‌های خود را در یک نگاه بررسی کنید.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          <span className="text-xs font-bold px-3.5 py-2 rounded-2xl bg-[#d8e2ff] text-[#001a41]">
            تعداد تراکنش‌ها: {numberStyle === 'persian' ? toPersianDigits(transactions.length) : transactions.length}
          </span>

          {onNavigateToAddTransaction && (
            <button
              onClick={onNavigateToAddTransaction}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#004394] hover:bg-[#005ac1] text-white text-xs font-extrabold transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>ثبت مورد جدید</span>
            </button>
          )}
        </div>
      </div>

      {/* Financial Status Cards (3-Column Layout) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#181c22] flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#005ac1]" />
            <span>خلاصه وضعیت مالی</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Balance Card */}
          <div className="bg-[#005ac1] text-white rounded-3xl p-6 shadow-md transition-transform hover:scale-[1.01] flex flex-col justify-between min-h-[140px]">
            <div className="text-xs font-bold text-[#c8d8ff] mb-2">
              مانده حساب کل (موجودی)
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold tracking-wide dir-ltr text-right">
              {formatCurrency(netBalance, currencyUnit, numberStyle)}
            </div>
          </div>

          {/* Green Income Card */}
          <div className="bg-[#93f9a2] text-[#006e2e] rounded-3xl p-6 border border-[#77dc89]/30 flex flex-col justify-between min-h-[140px]">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[#006e2e]">
                کل دریافتی‌ها (درآمد)
              </div>
              <div className="w-8 h-8 rounded-full bg-[#006e2e]/10 flex items-center justify-center text-[#006e2e]">
                <ArrowDown className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black dir-ltr text-right">
              {formatCurrency(totalIncome, currencyUnit, numberStyle)}
            </div>
          </div>

          {/* Red Expense Card */}
          <div className="bg-[#ffdad6] text-[#ba1a1a] rounded-3xl p-6 border border-[#ffb4ab]/30 flex flex-col justify-between min-h-[140px]">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[#ba1a1a]">
                کل پرداختی‌ها (هزینه‌ها)
              </div>
              <div className="w-8 h-8 rounded-full bg-[#ba1a1a]/10 flex items-center justify-center text-[#ba1a1a]">
                <ArrowUp className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black dir-ltr text-right">
              {formatCurrency(totalExpense, currencyUnit, numberStyle)}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Export Panel & Quick Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Download Final File Panel */}
        <div className="lg:col-span-12 bg-[#f2f3fc] rounded-3xl p-6 border border-[#e0e2eb] space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#004394]">
              <Download className="w-5 h-5" />
              <h3 className="text-base font-bold text-[#181c22]">دریافت خروجی و گزارش سریع</h3>
            </div>
          </div>

          <p className="text-xs text-[#727784] -mt-2">
            فرمت خروجی مدنظر را انتخاب کرده و فایل گزارش تراکنش‌های خود را دانلود کنید.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* File Format Options */}
            <div>
              <label className="block text-xs font-semibold text-[#424753] mb-2">فرمت فایل:</label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => setExportFormat('csv')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all ${
                    exportFormat === 'csv'
                      ? 'border-[#006e2e] text-[#005321] bg-[#93f9a2]/30 shadow-xs font-extrabold ring-2 ring-[#006e2e]/20'
                      : 'border-[#c2c6d5] text-[#424753] bg-white hover:bg-[#ecedf6]'
                  }`}
                >
                  <FileText className="w-4 h-4 text-[#006e2e]" />
                  <span>CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => setExportFormat('excel')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all ${
                    exportFormat === 'excel'
                      ? 'border-[#006e2e] text-[#005321] bg-[#93f9a2]/30 shadow-xs font-extrabold ring-2 ring-[#006e2e]/20'
                      : 'border-[#c2c6d5] text-[#424753] bg-white hover:bg-[#ecedf6]'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#006e2e]" />
                  <span>اکسل</span>
                </button>

                <button
                  type="button"
                  onClick={() => setExportFormat('pdf')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all ${
                    exportFormat === 'pdf'
                      ? 'border-[#005ac1] text-[#005ac1] bg-white shadow-xs font-extrabold ring-2 ring-[#005ac1]/20'
                      : 'border-[#c2c6d5] text-[#424753] bg-white hover:bg-[#ecedf6]'
                  }`}
                >
                  <FileType className="w-4 h-4" />
                  <span>نسخه PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setExportFormat('png')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all ${
                    exportFormat === 'png'
                      ? 'border-[#005ac1] text-[#005ac1] bg-white shadow-xs font-extrabold'
                      : 'border-[#c2c6d5] text-[#424753] bg-white hover:bg-[#ecedf6]'
                  }`}
                >
                  <FileImage className="w-4 h-4" />
                  <span>نسخه PNG</span>
                </button>

                <button
                  type="button"
                  onClick={() => setExportFormat('html')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all ${
                    exportFormat === 'html'
                      ? 'border-[#005ac1] text-[#005ac1] bg-white shadow-xs font-extrabold'
                      : 'border-[#c2c6d5] text-[#424753] bg-white hover:bg-[#ecedf6]'
                  }`}
                >
                  <FileCode className="w-4 h-4" />
                  <span>نسخه HTML</span>
                </button>
              </div>
            </div>

            {/* Scope Filter Options & Download Button */}
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-[#424753]">محدوده گزارش:</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setExportScope('all')}
                  className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all ${
                    exportScope === 'all'
                      ? 'border-[#005ac1] text-[#005ac1] bg-white shadow-xs'
                      : 'border-[#c2c6d5] text-[#424753] bg-white hover:bg-[#ecedf6]'
                  }`}
                >
                  همه موارد
                </button>

                <button
                  type="button"
                  onClick={() => setExportScope('income')}
                  className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all ${
                    exportScope === 'income'
                      ? 'border-[#005ac1] text-[#005ac1] bg-white shadow-xs'
                      : 'border-[#c2c6d5] text-[#424753] bg-white hover:bg-[#ecedf6]'
                  }`}
                >
                  فقط دریافتی‌ها
                </button>

                <button
                  type="button"
                  onClick={() => setExportScope('expense')}
                  className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all ${
                    exportScope === 'expense'
                      ? 'border-[#005ac1] text-[#005ac1] bg-white shadow-xs'
                      : 'border-[#c2c6d5] text-[#424753] bg-white hover:bg-[#ecedf6]'
                  }`}
                >
                  فقط پرداختی‌ها
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportClick}
            disabled={isExporting}
            className="w-full bg-[#004394] hover:bg-[#005ac1] active:bg-[#003170] text-white py-3.5 px-6 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'در حال صدور...' : 'دانلود فایل خروجی'}</span>
          </button>
        </div>
      </div>

      <ExportConfirmModal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={executeExport}
        format={exportFormat}
        itemCount={transactions.length}
        currencyUnit={currencyUnit}
      />

      {/* Live Recent Activity Table inside Dashboard */}
      <div className="bg-white rounded-3xl p-6 border border-[#e0e2eb] shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#005ac1]" />
            <h3 className="text-base font-bold text-[#181c22]">آخرین تراکنش‌های ثبت‌شده</h3>
          </div>
          <span className="text-xs font-medium text-[#727784]">
            {numberStyle === 'persian' ? toPersianDigits(transactions.length) : transactions.length} مورد
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-12 text-[#727784] text-sm space-y-3">
            <div>هنوز تراکنشی ثبت نشده است.</div>
            {onNavigateToAddTransaction && (
              <button
                onClick={onNavigateToAddTransaction}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#005ac1] text-white font-bold text-xs"
              >
                <PlusCircle className="w-4 h-4" />
                <span>اولین مورد را ثبت کنید</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#e0e2eb] text-[#727784] font-semibold">
                  <th className="pb-3 pr-2">تاریخ</th>
                  <th className="pb-3">شرح تراکنش</th>
                  <th className="pb-3 text-center">نوع / دسته‌بندی</th>
                  <th className="pb-3 text-left">مبلغ</th>
                  <th className="pb-3 text-center w-12">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f3fc]">
                {transactions.slice(0, 10).map((tx, idx) => (
                  <tr key={`dash-tx-${tx.id}-${idx}`} className="hover:bg-[#f9f9ff] transition-colors avoid-break">
                    <td className="py-3.5 pr-2 font-medium text-[#424753] align-middle">{tx.date}</td>
                    <td className="py-3.5 font-bold text-[#181c22] align-middle">
                      <div>{tx.title}</div>
                      {tx.description && (
                        <div className="text-[11px] font-normal text-[#727784] mt-0.5">{tx.description}</div>
                      )}
                    </td>
                    <td className="py-3.5 text-center align-middle">
                      <span
                        className={`inline-flex items-center justify-center text-center px-3 py-1 rounded-full font-bold text-xs border leading-none ${
                          tx.type === 'income'
                            ? 'bg-[#93f9a2] text-[#005321] border-[#72f687]'
                            : 'bg-[#ffdad6] text-[#93000a] border-[#ffb3ac]'
                        }`}
                      >
                        {tx.category}
                      </span>
                    </td>
                    <td
                      className={`py-3.5 font-extrabold text-left ${
                        tx.type === 'income' ? 'text-[#006e2e]' : 'text-[#ba1a1a]'
                      }`}
                    >
                      {formatTransactionAmount(tx.amount, tx.type, currencyUnit, numberStyle)}
                    </td>
                    <td className="py-3.5 text-center">
                      <button
                        onClick={() => onDeleteTransaction(tx.id)}
                        className="p-1.5 rounded-lg text-[#727784] hover:text-[#ba1a1a] hover:bg-[#ffdad6]/50 transition-colors"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
