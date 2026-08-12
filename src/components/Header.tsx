import React from 'react';
import { Landmark, LayoutDashboard, PlusCircle, FileText, Settings, RefreshCw } from 'lucide-react';
import { ActiveTab, CurrencyUnit, NumberStyle } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  currencyUnit?: CurrencyUnit;
  setCurrencyUnit?: (unit: CurrencyUnit) => void;
  numberStyle?: NumberStyle;
  setNumberStyle?: (style: NumberStyle) => void;
  onResetData: () => void;
  userName?: string;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onResetData,
  userName = 'کاربر عزیز',
}) => {
  return (
    <header className="no-print bg-white border-b border-[#e0e2eb] sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Left / Right Branding & Greeting */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-[#004394]">
            <div className="w-10 h-10 rounded-xl bg-[#c8d8ff] flex items-center justify-center text-[#004394]">
              <Landmark className="w-6 h-6" />
            </div>
            <div>
              <span className="text-2xl font-extrabold tracking-tight">Financely</span>
              <span className="block text-[11px] text-[#727784] font-medium -mt-1">سیستم حسابداری شخصی</span>
            </div>
          </div>

          <div className="hidden md:block h-6 w-px bg-[#e0e2eb]" />

          <div className="hidden md:block text-xs font-medium text-[#424753]">
            <span className="text-[#004394] font-bold">سلام، {userName}</span> خوش آمدید
          </div>
        </div>

        {/* View Tabs Selector */}
        <div className="flex items-center bg-[#f2f3fc] p-1 rounded-2xl border border-[#e0e2eb]">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeTab === 'dashboard'
                ? 'bg-[#005ac1] text-white shadow-xs'
                : 'text-[#424753] hover:text-[#181c22]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>داشبورد</span>
          </button>

          <button
            onClick={() => setActiveTab('add-transaction')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeTab === 'add-transaction'
                ? 'bg-[#005ac1] text-white shadow-xs'
                : 'text-[#004394] hover:text-[#181c22] font-extrabold'
            }`}
          >
            <PlusCircle className={`w-4 h-4 ${activeTab === 'add-transaction' ? 'text-white' : 'text-[#005ac1]'}`} />
            <span>ثبت مورد جدید</span>
          </button>

          <button
            onClick={() => setActiveTab('report')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeTab === 'report'
                ? 'bg-[#005ac1] text-white shadow-xs'
                : 'text-[#424753] hover:text-[#181c22]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>گزارش جامع</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeTab === 'settings'
                ? 'bg-[#005ac1] text-white shadow-xs'
                : 'text-[#424753] hover:text-[#181c22]'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>تنظیمات</span>
          </button>
        </div>

        {/* Quick Settings Bar */}
        <div className="flex items-center gap-2">
          {/* Reset Mock Data */}
          <button
            onClick={onResetData}
            title="بازنشانی داده‌های نمونه"
            className="p-2 rounded-xl border border-[#c2c6d5] text-[#727784] hover:text-[#ba1a1a] hover:border-[#ba1a1a] bg-white transition-colors flex items-center gap-1.5 text-xs font-semibold"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden sm:inline">بازنشانی</span>
          </button>
        </div>
      </div>
    </header>
  );
};

