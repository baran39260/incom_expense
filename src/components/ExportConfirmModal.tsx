import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FileType, FileImage, FileSpreadsheet, FileText, FileCode, Check, X, ShieldCheck } from 'lucide-react';
import { CurrencyUnit, ExportFormat } from '../types';
import { toPersianDigits } from '../utils/formatters';

interface ExportConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  format: ExportFormat;
  itemCount: number;
  currencyUnit: CurrencyUnit;
}

export const ExportConfirmModal: React.FC<ExportConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  format,
  itemCount,
  currencyUnit,
}) => {
  if (!isOpen) return null;

  const getFormatDetails = () => {
    switch (format) {
      case 'pdf':
        return {
          title: 'تأیید دریافت خروجی PDF',
          description: 'گزارش استاندارد با سربرگ، پانویس و شماره‌گذاری صفحات تولید خواهد شد.',
          badge: 'فایل سند PDF',
          badgeColor: 'bg-[#ffdad6] text-[#ba1a1a]',
          icon: <FileType className="w-7 h-7 text-[#ba1a1a]" />,
        };
      case 'png':
        return {
          title: 'تأیید دریافت خروجی تصویری PNG',
          description: 'تصویر تک‌فایل با کیفیت بالا از گزارش مالی آماده و ذخیره می‌گردد.',
          badge: 'فایل تصویری PNG',
          badgeColor: 'bg-[#d8e2ff] text-[#004394]',
          icon: <FileImage className="w-7 h-7 text-[#005ac1]" />,
        };
      case 'excel':
        return {
          title: 'تأیید دریافت خروجی اکسل',
          description: 'فایل جدول تراکنش‌ها با کدگذاری استاندارد UTF-8 تولید می‌شود.',
          badge: 'جدول اکسل',
          badgeColor: 'bg-[#93f9a2] text-[#005321]',
          icon: <FileSpreadsheet className="w-7 h-7 text-[#006e2e]" />,
        };
      case 'csv':
        return {
          title: 'تأیید دریافت خروجی CSV',
          description: 'فایل متنی جدول متغیر برای استفاده در نرم‌افزارهای مختلف استخراج می‌شود.',
          badge: 'فایل CSV',
          badgeColor: 'bg-[#93f9a2] text-[#005321]',
          icon: <FileText className="w-7 h-7 text-[#006e2e]" />,
        };
      case 'html':
        return {
          title: 'تأیید دریافت خروجی HTML',
          description: 'یک صفحه وب کاملاً مستقل و قابل مشاهده در انواع مرورگرها ذخیره خواهد شد.',
          badge: 'صفحه وب HTML',
          badgeColor: 'bg-[#e2e7f7] text-[#004394]',
          icon: <FileCode className="w-7 h-7 text-[#005ac1]" />,
        };
      default:
        return {
          title: 'تأیید دریافت خروجی',
          description: 'گزارش تراکنش‌ها در فرمت انتخابی دانلود می‌شود.',
          badge: 'فایل گزارش',
          badgeColor: 'bg-[#e0e2eb] text-[#181c22]',
          icon: <FileType className="w-7 h-7 text-[#005ac1]" />,
        };
    }
  };

  const details = getFormatDetails();

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs no-print">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="bg-white rounded-3xl border border-[#e0e2eb] shadow-2xl max-w-md w-full overflow-hidden"
        >
          {/* Header */}
          <div className="p-6 pb-4 border-b border-[#f2f3fc] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-[#f2f3fc] border border-[#e0e2eb]/60">
                {details.icon}
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#181c22]">
                  {details.title}
                </h3>
                <span className={`inline-block px-2.5 py-0.5 mt-1 rounded-full text-[10px] font-bold ${details.badgeColor}`}>
                  {details.badge}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#727784] hover:text-[#181c22] hover:bg-[#f2f3fc] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Content Details */}
          <div className="p-6 space-y-4">
            <p className="text-xs text-[#424753] leading-relaxed">
              {details.description}
            </p>

            <div className="bg-[#f9f9ff] p-4 rounded-2xl border border-[#e0e2eb]/70 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#424753]">
                <span>تعداد تراکنش‌های شامل:</span>
                <span className="font-extrabold text-[#181c22]">
                  {toPersianDigits(itemCount)} مورد
                </span>
              </div>
              <div className="flex items-center justify-between text-[#424753]">
                <span>واحد مالی گزارش:</span>
                <span className="font-extrabold text-[#004394]">
                  {currencyUnit === 'RIAL' ? 'ریال' : 'تومان'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#006e2e] pt-1 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>فرمت رسمی و سازگار با سیستم‌های مالی</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="p-6 pt-2 flex items-center justify-end gap-3 bg-[#f9f9ff] border-t border-[#f2f3fc]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-2xl border border-[#c2c6d5] text-xs font-bold text-[#424753] hover:bg-[#ecedf6] transition-colors cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className="px-6 py-2.5 rounded-2xl bg-[#004394] hover:bg-[#005ac1] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>تأیید و دریافت فایل</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
