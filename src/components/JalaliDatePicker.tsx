import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { toPersianDigits } from '../utils/formatters';

interface JalaliDatePickerProps {
  value: string; // e.g. '۱۴۰۳/۰۵/۲۱' or '1403/05/21'
  onChange: (dateStr: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

const PERSIAN_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

const WEEK_DAY_LABELS = ['ش', '۱ش', '۲ش', '۳ش', '۴ش', '۵ش', 'ج'];

// Helper to parse any Jalali date string (Persian or Latin digits) like '1403/05/21' or '۱۴۰۳/۰۵/۲۱'
export function parseJalaliString(str: string) {
  if (!str) return null;
  const latinStr = str.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  const parts = latinStr.split(/[\/\-]/);
  if (parts.length === 3) {
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (!isNaN(y) && !isNaN(m) && !isNaN(d) && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return { year: y, month: m, day: d };
    }
  }
  return null;
}

// Convert Jalali (Y, M, D) to Gregorian Date
export function jalaliToGregorian(j_y: number, j_m: number, j_d: number): Date {
  let jy = j_y - 979;
  let jm = j_m - 1;
  let jd = j_d - 1;

  let j_day_no = 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4);
  for (let i = 0; i < jm; ++i) {
    j_day_no += i < 6 ? 31 : 30;
  }
  j_day_no += jd;

  let g_day_no = j_day_no + 79;

  let gy = 1600 + 400 * Math.floor(g_day_no / 146097);
  g_day_no = g_day_no % 146097;

  let leap = true;
  if (g_day_no >= 36525) {
    g_day_no--;
    gy += 100 * Math.floor(g_day_no / 36524);
    g_day_no = g_day_no % 36524;

    if (g_day_no >= 365) {
      g_day_no++;
    } else {
      leap = false;
    }
  }

  gy += 4 * Math.floor(g_day_no / 1461);
  g_day_no = g_day_no % 1461;

  if (g_day_no >= 366) {
    leap = false;
    g_day_no--;
    gy += Math.floor(g_day_no / 365);
    g_day_no = g_day_no % 365;
  }

  const g_days_in_month = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let i = 0;
  for (i = 0; i < 12 && g_day_no >= g_days_in_month[i]; i++) {
    g_day_no -= g_days_in_month[i];
  }
  const gm = i + 1;
  const gd = g_day_no + 1;

  return new Date(gy, gm - 1, gd);
}

// Get current Jalali date object
export function getTodayJalali() {
  const formatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  const parts = formatter.formatToParts(new Date());
  const year = parseInt(parts.find((p) => p.type === 'year')?.value || '1403', 10);
  const month = parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10);
  const day = parseInt(parts.find((p) => p.type === 'day')?.value || '1', 10);
  return { year, month, day };
}

// Days in Jalali month
export function getJalaliDaysInMonth(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  // Check leap year for month 12
  const breaches = [1, 5, 9, 13, 17, 22, 26, 30];
  const rem = ((year - 474) % 2820) % 33;
  const isLeap = breaches.includes(rem < 0 ? rem + 33 : rem);
  return isLeap ? 30 : 29;
}

export const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({
  value,
  onChange,
  placeholder = 'انتخاب تاریخ...',
  label,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse existing value or fallback to today
  const parsedValue = parseJalaliString(value) || getTodayJalali();
  const [viewYear, setViewYear] = useState<number>(parsedValue.year);
  const [viewMonth, setViewMonth] = useState<number>(parsedValue.month);

  // Sync view when popover opens or value changes
  useEffect(() => {
    const current = parseJalaliString(value) || getTodayJalali();
    setViewYear(current.year);
    setViewMonth(current.month);
  }, [value, isOpen]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectDay = (day: number) => {
    const mStr = viewMonth < 10 ? `0${viewMonth}` : `${viewMonth}`;
    const dStr = day < 10 ? `0${day}` : `${day}`;
    // Format in Persian digits e.g. ۱۴۰۳/۰۵/۲۱
    const formatted = toPersianDigits(`${viewYear}/${mStr}/${dStr}`);
    onChange(formatted);
    setIsOpen(false);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectToday = () => {
    const today = getTodayJalali();
    const mStr = today.month < 10 ? `0${today.month}` : `${today.month}`;
    const dStr = today.day < 10 ? `0${today.day}` : `${today.day}`;
    const formatted = toPersianDigits(`${today.year}/${mStr}/${dStr}`);
    onChange(formatted);
    setViewYear(today.year);
    setViewMonth(today.month);
    setIsOpen(false);
  };

  // Calendar matrix calculations
  const totalDays = getJalaliDaysInMonth(viewYear, viewMonth);
  // Get starting day of week for (viewYear, viewMonth, 1)
  const firstDayGregorian = jalaliToGregorian(viewYear, viewMonth, 1);
  // Saturday = 0, Sunday = 1, ..., Friday = 6
  const startDayOfWeek = (firstDayGregorian.getDay() + 1) % 7;

  const today = getTodayJalali();
  const selectedParsed = parseJalaliString(value);

  return (
    <div className={`relative inline-block w-full ${className}`} ref={containerRef}>
      {label && <label className="block text-xs font-bold text-[#181c22] mb-1.5">{label}</label>}

      {/* Input Field Trigger */}
      <div className="relative">
        <input
          type="text"
          value={value || ''}
          readOnly
          onClick={() => setIsOpen(!isOpen)}
          placeholder={placeholder}
          className="w-full px-4 py-3.5 pr-10 rounded-2xl border border-[#c2c6d5] focus:border-[#005ac1] focus:ring-2 focus:ring-[#005ac1]/20 bg-white outline-none text-sm font-semibold text-[#181c22] transition-all cursor-pointer select-none"
        />
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 text-[#727784] hover:text-[#005ac1] transition-colors"
          title="باز کردن تقویم شمسی"
        >
          <CalendarIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Calendar Popover */}
      {isOpen && (
        <div className="absolute z-50 mt-2 left-0 right-0 sm:left-auto sm:w-80 bg-white border border-[#e0e2eb] rounded-3xl shadow-xl p-4 space-y-4 animate-in fade-in zoom-in-95 duration-150">
          {/* Header Controls */}
          <div className="flex items-center justify-between border-b border-[#f2f3fc] pb-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-xl hover:bg-[#f2f3fc] text-[#424753] hover:text-[#005ac1] transition-colors"
              title="ماه قبل"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-[#181c22]">
                {PERSIAN_MONTH_NAMES[viewMonth - 1]}
              </span>

              {/* Year Dropdown */}
              <select
                value={viewYear}
                onChange={(e) => setViewYear(parseInt(e.target.value, 10))}
                className="font-bold text-xs bg-[#f2f3fc] text-[#004394] px-2 py-1 rounded-xl outline-none border border-[#e0e2eb] cursor-pointer"
              >
                {Array.from({ length: 30 }, (_, i) => 1390 + i).map((y) => (
                  <option key={y} value={y}>
                    {toPersianDigits(y)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-xl hover:bg-[#f2f3fc] text-[#424753] hover:text-[#005ac1] transition-colors"
              title="ماه بعد"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          {/* Weekday Labels Header */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEK_DAY_LABELS.map((dayLabel, idx) => (
              <div
                key={dayLabel}
                className={`text-[11px] font-extrabold py-1 ${
                  idx === 6 ? 'text-[#ba1a1a]' : 'text-[#727784]'
                }`}
              >
                {dayLabel}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {/* Blank leading slots */}
            {Array.from({ length: startDayOfWeek }).map((_, idx) => (
              <div key={`blank-${viewYear}-${viewMonth}-${idx}`} className="h-9" />
            ))}

            {/* Month Days */}
            {Array.from({ length: totalDays }, (_, idx) => {
              const day = idx + 1;
              const isSelected =
                selectedParsed &&
                selectedParsed.year === viewYear &&
                selectedParsed.month === viewMonth &&
                selectedParsed.day === day;

              const isToday =
                today.year === viewYear && today.month === viewMonth && today.day === day;

              const isFriday = (startDayOfWeek + idx) % 7 === 6;

              return (
                <button
                  key={`day-${viewYear}-${viewMonth}-${day}`}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-9 w-full rounded-2xl text-xs font-bold transition-all flex items-center justify-center relative ${
                    isSelected
                      ? 'bg-[#005ac1] text-white shadow-xs font-extrabold scale-105'
                      : isToday
                      ? 'bg-[#d8e2ff] text-[#001a41] border border-[#005ac1]'
                      : isFriday
                      ? 'text-[#ba1a1a] hover:bg-[#ffdad6]/50'
                      : 'text-[#181c22] hover:bg-[#f2f3fc]'
                  }`}
                >
                  <span>{toPersianDigits(day)}</span>
                  {isToday && !isSelected && (
                    <span className="absolute bottom-1 w-1 h-1 rounded-full bg-[#005ac1]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer Quick Today Action */}
          <div className="pt-2 border-t border-[#f2f3fc] flex items-center justify-between">
            <button
              type="button"
              onClick={handleSelectToday}
              className="text-xs font-bold text-[#005ac1] hover:underline px-2 py-1"
            >
              انتخاب امروز ({toPersianDigits(`${today.year}/${today.month}/${today.day}`)})
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-xl text-[#727784] hover:bg-[#f2f3fc]"
              title="بستن"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
