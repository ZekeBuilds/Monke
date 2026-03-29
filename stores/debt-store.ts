import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStorage } from '@/lib/storage/mmkv';

// ─── Types ────────────────────────────────────────────────────────────────────

export type DebtDirection = 'owed_to_me' | 'i_owe';

export interface Debt {
  id:           string;
  direction:    DebtDirection;
  person:       string;
  amount:       number;     // original total
  remaining:    number;     // what's still owed
  reason:       string;
  date:         number;     // unix timestamp
  accountId?:   string;     // which account was debited/credited
  settled:      boolean;
  settledDate?: number;
}

interface DebtState {
  debts: Debt[];

  addDebt:    (debt: Omit<Debt, 'id' | 'settled' | 'remaining'>) => Debt;
  payDebt:    (id: string, paidAmount: number) => void;
  settleDebt: (id: string) => void;
  deleteDebt: (id: string) => void;
  clearAll: () => void;

  getUnsettled:     () => Debt[];
  getTotalOwedToMe: () => number;
  getTotalIOwe:     () => number;
  getNetBalance:    () => number;
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const useDebtStore = create<DebtState>()(
  persist(
    (set, get) => ({
      debts: [],

      addDebt: (debt) => {
        const newDebt: Debt = { ...debt, id: uid(), settled: false, remaining: debt.amount };
        set((s) => ({ debts: [newDebt, ...s.debts] }));
        return newDebt;
      },

      payDebt: (id, paidAmount) =>
        set((s) => ({
          debts: s.debts.map((d) => {
            if (d.id !== id) return d;
            const newRemaining = Math.max(0, d.remaining - paidAmount);
            return {
              ...d,
              remaining:   newRemaining,
              settled:     newRemaining === 0,
              settledDate: newRemaining === 0 ? Date.now() : d.settledDate,
            };
          }),
        })),

      settleDebt: (id) =>
        set((s) => ({
          debts: s.debts.map((d) =>
            d.id === id ? { ...d, remaining: 0, settled: true, settledDate: Date.now() } : d,
          ),
        })),

      deleteDebt: (id) =>
        set((s) => ({ debts: s.debts.filter((d) => d.id !== id) })),

      clearAll: () => set({ debts: [] }),

      getUnsettled: () => get().debts.filter((d) => !d.settled),

      getTotalOwedToMe: () =>
        get().debts
          .filter((d) => !d.settled && d.direction === 'owed_to_me')
          .reduce((sum, d) => sum + d.remaining, 0),

      getTotalIOwe: () =>
        get().debts
          .filter((d) => !d.settled && d.direction === 'i_owe')
          .reduce((sum, d) => sum + d.remaining, 0),

      getNetBalance: () => {
        const s = get();
        return s.getTotalOwedToMe() - s.getTotalIOwe();
      },
    }),
    {
      name: 'debt-store',
      storage: createJSONStorage(() => mmkvStorage),
    },
  ),
);
