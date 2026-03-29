import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStorage } from '@/lib/storage/mmkv';
import type { Transaction, TxType } from '@/types';

interface TransactionState {
  transactions: Transaction[];

  // Actions
  addTransaction: (tx: Omit<Transaction, 'id'>) => Transaction;
  updateTransaction: (id: string, updates: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  clearAll: () => void;

  // Queries (computed selectors — call inside components)
  getByAccount: (accountId: string) => Transaction[];
  getByCategory: (category: string) => Transaction[];
  getByDateRange: (from: number, to: number) => Transaction[];
  getRecent: (limit?: number) => Transaction[];
  getTotalByType: (type: TxType, from?: number, to?: number) => number;
  getTotalSpentByCategory: (category: string, from?: number, to?: number) => number;
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const useTransactionStore = create<TransactionState>()(
  persist(
    (set, get) => ({
      transactions: [],

      addTransaction: (tx) => {
        const newTx: Transaction = { affectedBudget: true, ...tx, id: uid() };
        set((s) => ({ transactions: [newTx, ...s.transactions] }));
        return newTx;
      },

      updateTransaction: (id, updates) =>
        set((s) => ({
          transactions: s.transactions.map((tx) =>
            tx.id === id ? { ...tx, ...updates } : tx
          ),
        })),

      deleteTransaction: (id) =>
        set((s) => ({
          transactions: s.transactions.filter((tx) => tx.id !== id),
        })),

      clearAll: () => set({ transactions: [] }),

      getByAccount: (accountId) =>
        get().transactions.filter((tx) => tx.accountId === accountId),

      getByCategory: (category) =>
        get().transactions.filter((tx) => tx.category === category),

      getByDateRange: (from, to) =>
        get().transactions.filter((tx) => tx.date >= from && tx.date <= to),

      getRecent: (limit = 5) =>
        get().transactions.slice(0, limit),

      getTotalByType: (type, from, to) => {
        let txs = get().transactions.filter((tx) => tx.type === type);
        if (from !== undefined && to !== undefined) {
          txs = txs.filter((tx) => tx.date >= from && tx.date <= to);
        }
        return txs.reduce((sum, tx) => sum + tx.amount, 0);
      },

      getTotalSpentByCategory: (category, from, to) => {
        let txs = get().transactions.filter(
          (tx) => tx.type === 'expense' && tx.category === category
        );
        if (from !== undefined && to !== undefined) {
          txs = txs.filter((tx) => tx.date >= from && tx.date <= to);
        }
        return txs.reduce((sum, tx) => sum + tx.amount, 0);
      },
    }),
    {
      name: 'transaction-store',
      storage: createJSONStorage(() => mmkvStorage),
    }
  )
);
