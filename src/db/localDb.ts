import { Transaction, UserSettings } from '../types';

const DB_NAME = 'FinancelyLocalDB';
const DB_VERSION = 1;
const STORE_TRANSACTIONS = 'transactions';
const STORE_SETTINGS = 'settings';

export interface DatabaseStats {
  transactionCount: number;
  hasSettings: boolean;
  status: 'active' | 'error' | 'loading';
  lastUpdated: string;
}

// Helper to open IndexedDB
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB in this browser is not supported.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('Error opening IndexedDB:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Store 1: Transactions
      if (!db.objectStoreNames.contains(STORE_TRANSACTIONS)) {
        const txStore = db.createObjectStore(STORE_TRANSACTIONS, { keyPath: 'id' });
        txStore.createIndex('date', 'date', { unique: false });
        txStore.createIndex('type', 'type', { unique: false });
      }

      // Store 2: Settings
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
    };
  });
}

// Save all transactions to IndexedDB
export async function saveTransactionsToLocalDB(transactions: Transaction[]): Promise<boolean> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
    const store = tx.objectStore(STORE_TRANSACTIONS);

    // Clear existing to sync fresh full set
    await new Promise<void>((resolve, reject) => {
      const clearReq = store.clear();
      clearReq.onsuccess = () => resolve();
      clearReq.onerror = () => reject(clearReq.error);
    });

    // Bulk put
    for (const item of transactions) {
      store.put(item);
    }

    return new Promise((resolve) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (err) {
    console.error('Failed to write transactions to IndexedDB', err);
    return false;
  }
}

// Read all transactions from IndexedDB
export async function getTransactionsFromLocalDB(): Promise<Transaction[] | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_TRANSACTIONS, 'readonly');
    const store = tx.objectStore(STORE_TRANSACTIONS);

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        resolve(request.result as Transaction[]);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to read transactions from IndexedDB', err);
    return null;
  }
}

// Save User Settings to IndexedDB
export async function saveSettingsToLocalDB(settings: UserSettings): Promise<boolean> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_SETTINGS, 'readwrite');
    const store = tx.objectStore(STORE_SETTINGS);

    store.put({ key: 'user_settings', data: settings, updatedAt: Date.now() });

    return new Promise((resolve) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (err) {
    console.error('Failed to save settings to IndexedDB', err);
    return false;
  }
}

// Read User Settings from IndexedDB
export async function getSettingsFromLocalDB(): Promise<UserSettings | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_SETTINGS, 'readonly');
    const store = tx.objectStore(STORE_SETTINGS);

    return new Promise((resolve, reject) => {
      const request = store.get('user_settings');
      request.onsuccess = () => {
        if (request.result && request.result.data) {
          resolve(request.result.data as UserSettings);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to read settings from IndexedDB', err);
    return null;
  }
}

// Get Database Info Stats
export async function getLocalDatabaseStats(): Promise<DatabaseStats> {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_TRANSACTIONS, STORE_SETTINGS], 'readonly');
    const txStore = tx.objectStore(STORE_TRANSACTIONS);
    const setStore = tx.objectStore(STORE_SETTINGS);

    const countReq = txStore.count();
    const setReq = setStore.get('user_settings');

    return new Promise((resolve) => {
      tx.oncomplete = () => {
        resolve({
          transactionCount: countReq.result || 0,
          hasSettings: !!setReq.result,
          status: 'active',
          lastUpdated: new Date().toLocaleTimeString('fa-IR'),
        });
      };
      tx.onerror = () => {
        resolve({
          transactionCount: 0,
          hasSettings: false,
          status: 'error',
          lastUpdated: '-',
        });
      };
    });
  } catch {
    return {
      transactionCount: 0,
      hasSettings: false,
      status: 'error',
      lastUpdated: '-',
    };
  }
}

// Clear whole IndexedDB database
export async function clearLocalDatabase(): Promise<boolean> {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_TRANSACTIONS, STORE_SETTINGS], 'readwrite');
    tx.objectStore(STORE_TRANSACTIONS).clear();
    tx.objectStore(STORE_SETTINGS).clear();

    return new Promise((resolve) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}
