import React, { useState, useEffect } from 'react';
import { ActiveTab, CurrencyUnit, NumberStyle, ToastState, Transaction, UserSettings } from './types';
import { DEFAULT_USER_SETTINGS, INITIAL_TRANSACTIONS } from './utils/formatters';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ReportView } from './components/ReportView';
import { SettingsView } from './components/SettingsView';
import { NewTransactionView } from './components/NewTransactionView';
import { ToastNotification } from './components/ToastNotification';
import {
  getSettingsFromLocalDB,
  getTransactionsFromLocalDB,
  saveSettingsToLocalDB,
  saveTransactionsToLocalDB,
} from './db/localDb';

const STORAGE_KEY = 'financely_transactions_v6';
const SETTINGS_KEY = 'financely_settings_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [toast, setToast] = useState<ToastState | null>(null);

  // Transactions State with localStorage initial value
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to load transactions from localStorage', e);
    }
    return INITIAL_TRANSACTIONS;
  });

  // User Settings State with localStorage initial value
  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        return { ...DEFAULT_USER_SETTINGS, ...parsed };
      }
    } catch (e) {
      console.error('Failed to load settings from localStorage', e);
    }
    return DEFAULT_USER_SETTINGS;
  });

  // Hydrate state from IndexedDB Local DB on mount if available
  useEffect(() => {
    async function hydrateFromLocalDatabase() {
      try {
        const dbTransactions = await getTransactionsFromLocalDB();
        if (dbTransactions && dbTransactions.length > 0) {
          setTransactions(dbTransactions);
        } else {
          // Seed IndexedDB with initial state
          saveTransactionsToLocalDB(transactions);
        }

        const dbSettings = await getSettingsFromLocalDB();
        if (dbSettings) {
          setSettings((prev) => ({ ...prev, ...dbSettings }));
        } else {
          saveSettingsToLocalDB(settings);
        }
      } catch (err) {
        console.warn('IndexedDB initial load skipped or failed:', err);
      }
    }
    hydrateFromLocalDatabase();
  }, []);

  // Save transactions to localStorage and IndexedDB Local DB
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
      saveTransactionsToLocalDB(transactions);
    } catch (e) {
      console.error('Failed to save transactions', e);
    }
  }, [transactions]);

  // Save settings to localStorage and IndexedDB Local DB
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      saveSettingsToLocalDB(settings);
    } catch (e) {
      console.error('Failed to save settings', e);
    }
  }, [settings]);

  // Quick Switcher Handlers
  const setCurrencyUnit = (unit: CurrencyUnit) => {
    setSettings((prev) => ({ ...prev, currencyUnit: unit }));
  };

  const setNumberStyle = (style: NumberStyle) => {
    setSettings((prev) => ({ ...prev, numberStyle: style }));
  };

  // Handlers
  const handleAddTransaction = (newTxData: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...newTxData,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    };
    setTransactions((prev) => [newTx, ...prev]);
  };

  const handleBatchAddTransactions = (newTxsData: Omit<Transaction, 'id' | 'createdAt'>[]) => {
    const formatted = newTxsData.map((item, index) => ({
      ...item,
      id: `tx-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now() - index * 100,
    }));
    setTransactions((prev) => [...formatted, ...prev]);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const handleResetData = () => {
    if (window.confirm('آیا مطمئن هستید که می‌خواهید داده‌ها را به حالت پیش‌فرض بازگردانید؟')) {
      setTransactions(INITIAL_TRANSACTIONS);
      setSettings(DEFAULT_USER_SETTINGS);
    }
  };

  const handleClearAllData = () => {
    if (window.confirm('⚠️ آیا مطمئن هستید که می‌خواهید تمام تراکنش‌ها را پاک کنید؟ این عمل قابل بازگشت نیست.')) {
      setTransactions([]);
    }
  };

  const handleImportData = (importedTransactions: Transaction[], importedSettings?: UserSettings) => {
    if (importedTransactions && importedTransactions.length >= 0) {
      setTransactions(importedTransactions);
    }
    if (importedSettings) {
      setSettings((prev) => ({ ...prev, ...importedSettings }));
    }
  };

  return (
    <div className="min-h-screen bg-[#f9f9ff] text-[#181c22] font-['Vazirmatn',sans-serif] flex flex-col selection:bg-[#c8d8ff] selection:text-[#001a41]">
      {/* Navigation Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currencyUnit={settings.currencyUnit}
        setCurrencyUnit={setCurrencyUnit}
        numberStyle={settings.numberStyle}
        setNumberStyle={setNumberStyle}
        onResetData={handleResetData}
        userName={settings.userName}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {activeTab === 'dashboard' ? (
          <DashboardView
            transactions={transactions}
            onAddTransaction={handleAddTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            currencyUnit={settings.currencyUnit}
            numberStyle={settings.numberStyle}
            onNavigateToAddTransaction={() => setActiveTab('add-transaction')}
            onToast={setToast}
          />
        ) : activeTab === 'add-transaction' ? (
          <NewTransactionView
            onAddTransaction={handleAddTransaction}
            onBatchAddTransactions={handleBatchAddTransactions}
            onNavigateToDashboard={() => setActiveTab('dashboard')}
            currencyUnit={settings.currencyUnit}
            numberStyle={settings.numberStyle}
            incomeCategories={settings.incomeCategories}
            expenseCategories={settings.expenseCategories}
          />
        ) : activeTab === 'report' ? (
          <ReportView
            transactions={transactions}
            onDeleteTransaction={handleDeleteTransaction}
            onAddTransaction={handleAddTransaction}
            currencyUnit={settings.currencyUnit}
            numberStyle={settings.numberStyle}
            onToast={setToast}
          />
        ) : (
          <SettingsView
            settings={settings}
            onUpdateSettings={setSettings}
            transactions={transactions}
            onImportData={handleImportData}
            onResetData={handleResetData}
            onClearAllData={handleClearAllData}
          />
        )}
      </main>

      {/* Global Toast Notifications */}
      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

