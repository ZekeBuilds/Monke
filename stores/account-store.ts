import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStorage } from '@/lib/storage/mmkv';
import { S } from '@/constants/theme';
import type { Account, AccountType } from '@/types';

interface AccountState {
  accounts: Account[];

  // Actions
  addAccount: (account: Omit<Account, 'id'>) => Account;
  updateAccount: (id: string, updates: Partial<Account>) => void;
  deleteAccount: (id: string) => void;
  adjustBalance: (id: string, delta: number) => void; // negative = debit, positive = credit
  setDefault: (id: string) => void;
  clearAll: () => void;

  // Queries
  getDefault: () => Account | undefined;
  getById: (id: string) => Account | undefined;
  getTotalBalance: () => number;
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'cash',  name: 'Cash',  type: 'cash',   balance: 0, color: S.dotGreen,  isDefault: true  },
  { id: 'gcash', name: 'GCash', type: 'wallet', balance: 0, color: S.dotBlue,   isDefault: false },
  { id: 'maya',  name: 'Maya',  type: 'wallet', balance: 0, color: S.dotPurple, isDefault: false },
];

export const useAccountStore = create<AccountState>()(
  persist(
    (set, get) => ({
      accounts: DEFAULT_ACCOUNTS,

      addAccount: (account) => {
        const newAccount: Account = { ...account, id: uid() };
        set((s) => ({ accounts: [...s.accounts, newAccount] }));
        return newAccount;
      },

      updateAccount: (id, updates) =>
        set((s) => ({
          accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...updates } : a)),
        })),

      deleteAccount: (id) =>
        set((s) => ({
          accounts: s.accounts.filter((a) => a.id !== id),
        })),

      adjustBalance: (id, delta) =>
        set((s) => ({
          accounts: s.accounts.map((a) =>
            a.id === id ? { ...a, balance: a.balance + delta } : a
          ),
        })),

      setDefault: (id) =>
        set((s) => ({
          accounts: s.accounts.map((a) => ({ ...a, isDefault: a.id === id })),
        })),

      clearAll: () => set({ accounts: DEFAULT_ACCOUNTS }),

      getDefault: () => get().accounts.find((a) => a.isDefault) ?? get().accounts[0],

      getById: (id) => get().accounts.find((a) => a.id === id),

      getTotalBalance: () => get().accounts.reduce((sum, a) => sum + a.balance, 0),
    }),
    {
      name: 'account-store',
      storage: createJSONStorage(() => mmkvStorage),
    }
  )
);
