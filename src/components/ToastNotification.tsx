import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileType,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileCode,
  X,
  Info,
} from 'lucide-react';
import { ToastState } from '../types';

interface ToastNotificationProps {
  toast: ToastState | null;
  onClose: () => void;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({ toast, onClose }) => {
  useEffect(() => {
    if (toast && (toast.type === 'success' || toast.type === 'info')) {
      const timer = setTimeout(() => {
        onClose();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast, onClose]);

  if (!toast || !toast.show) return null;

  const renderFormatIcon = () => {
    switch (toast.format) {
      case 'pdf':
        return <FileType className="w-5 h-5 text-[#ba1a1a]" />;
      case 'png':
        return <FileImage className="w-5 h-5 text-[#005ac1]" />;
      case 'excel':
        return <FileSpreadsheet className="w-5 h-5 text-[#006e2e]" />;
      case 'csv':
        return <FileText className="w-5 h-5 text-[#006e2e]" />;
      case 'html':
        return <FileCode className="w-5 h-5 text-[#005ac1]" />;
      default:
        return null;
    }
  };

  const renderStatusIcon = () => {
    if (toast.type === 'loading') {
      return <Loader2 className="w-5 h-5 text-[#005ac1] animate-spin" />;
    }
    if (toast.type === 'success') {
      return <CheckCircle2 className="w-5 h-5 text-[#006e2e]" />;
    }
    if (toast.type === 'error') {
      return <AlertCircle className="w-5 h-5 text-[#ba1a1a]" />;
    }
    return <Info className="w-5 h-5 text-[#005ac1]" />;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 sm:left-6 sm:translate-x-0 z-50 w-[92vw] sm:w-[380px] no-print"
      >
        <div
          className={`p-4 rounded-2xl border shadow-xl backdrop-blur-md transition-all flex items-start gap-3 relative ${
            toast.type === 'loading'
              ? 'bg-white/95 border-[#005ac1]/30 shadow-[#005ac1]/10'
              : toast.type === 'success'
              ? 'bg-[#f2ffed]/95 border-[#77dc89] shadow-[#006e2e]/10'
              : toast.type === 'error'
              ? 'bg-[#fff5f4]/95 border-[#ffb4ab] shadow-[#ba1a1a]/10'
              : 'bg-white/95 border-[#c2c6d5] shadow-md'
          }`}
        >
          {/* Main Status & Format Icons */}
          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
            {renderFormatIcon()}
            {renderStatusIcon()}
          </div>

          {/* Title and Message */}
          <div className="flex-1 min-w-0 pr-1">
            <h4
              className={`text-xs font-extrabold leading-snug ${
                toast.type === 'success'
                  ? 'text-[#005321]'
                  : toast.type === 'error'
                  ? 'text-[#93000a]'
                  : 'text-[#181c22]'
              }`}
            >
              {toast.title}
            </h4>
            <p className="text-[11px] font-medium text-[#424753] mt-0.5 leading-relaxed">
              {toast.message}
            </p>
          </div>

          {/* Dismiss Button */}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-xl text-[#727784] hover:text-[#181c22] hover:bg-black/5 transition-colors shrink-0"
            title="بستن اعلان"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
