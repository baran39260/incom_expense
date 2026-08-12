export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  category: string;
  amount: number; // Stored in Rials
  date: string; // Persian date format e.g., '1402/07/01'
  createdAt: number;
  description?: string; // توضیحات تکمیلی
}

export type ExportFormat = 'png' | 'html' | 'pdf' | 'excel' | 'csv';
export type ExportScope = 'all' | 'income' | 'expense';
export type CurrencyUnit = 'RIAL' | 'TOMAN';
export type NumberStyle = 'persian' | 'latin';
export type ActiveTab = 'dashboard' | 'report' | 'settings' | 'add-transaction';

export interface FilterOptions {
  search: string;
  typeFilter: 'all' | 'income' | 'expense';
  categoryFilter: string;
}

export interface UserSettings {
  userName: string;
  monthlyBudget: number; // Stored in Rials
  currencyUnit: CurrencyUnit;
  numberStyle: NumberStyle;
  defaultExportFormat: ExportFormat;
  reportSubtitle: string;
  incomeCategories: string[];
  expenseCategories: string[];
}

export interface ToastState {
  id?: string;
  show: boolean;
  type: 'loading' | 'success' | 'error' | 'info';
  title: string;
  message: string;
  format?: ExportFormat;
}


