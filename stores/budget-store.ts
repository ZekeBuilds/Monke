import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStorage } from '@/lib/storage/mmkv';
import type { Budget, BudgetPeriod } from '@/types';

interface BudgetState {
  budgets: Budget[];
  globalLimit: number;       // overall spending limit
  globalPeriod: BudgetPeriod;

  // Actions
  addBudget: (budget: Omit<Budget, 'id' | 'spent'>) => Budget;
  updateBudget: (id: string, updates: Partial<Budget>) => void;
  deleteBudget: (id: string) => void;
  setSpent: (id: string, spent: number) => void;
  setGlobalLimit: (limit: number) => void;
  setGlobalPeriod: (period: BudgetPeriod) => void;
  clearAll: () => void;

  // Queries
  getByCategory: (category: string) => Budget | undefined;
  getTotalLimit: () => number;
  getTotalSpent: () => number;
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const useBudgetStore = create<BudgetState>()(
  persist(
    (set, get) => ({
      budgets: [],
      globalLimit: 15000,
      globalPeriod: 'Monthly',

      addBudget: (budget) => {
        const newBudget: Budget = { period: 'Monthly', ...budget, id: uid(), spent: 0 };
        set((s) => ({ budgets: [...s.budgets, newBudget] }));
        return newBudget;
      },

      updateBudget: (id, updates) =>
        set((s) => ({
          budgets: s.budgets.map((b) => (b.id === id ? { ...b, ...updates } : b)),
        })),

      deleteBudget: (id) =>
        set((s) => ({ budgets: s.budgets.filter((b) => b.id !== id) })),

      setSpent: (id, spent) =>
        set((s) => ({
          budgets: s.budgets.map((b) => (b.id === id ? { ...b, spent } : b)),
        })),

      setGlobalLimit: (globalLimit) => set({ globalLimit }),
      setGlobalPeriod: (globalPeriod) => set({ globalPeriod }),

      clearAll: () => set({ budgets: [], globalLimit: 0, globalPeriod: 'Monthly' }),

      getByCategory: (category) =>
        get().budgets.find((b) => b.category === category),

      getTotalLimit: () => get().budgets.reduce((sum, b) => sum + b.limit, 0),
      getTotalSpent: () => get().budgets.reduce((sum, b) => sum + b.spent, 0),
    }),
    {
      name: 'budget-store',
      storage: createJSONStorage(() => mmkvStorage),
    }
  )
);
