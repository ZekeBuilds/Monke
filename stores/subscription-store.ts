import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStorage } from '@/lib/storage/mmkv';
import type { Subscription, SubStatus, Frequency } from '@/types';

interface SubscriptionState {
  subscriptions: Subscription[];

  // Actions
  addSubscription: (sub: Omit<Subscription, 'id'>) => Subscription;
  updateSubscription: (id: string, updates: Partial<Subscription>) => void;
  deleteSubscription: (id: string) => void;
  toggleStatus: (id: string) => void;
  clearAll: () => void;

  // Queries
  getActive: () => Subscription[];
  getPaused: () => Subscription[];
  getMonthlyTotal: () => number;
  getYearlyTotal: () => number;
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function monthlyAmount(sub: Subscription): number {
  switch (sub.frequency) {
    case 'Weekly':  return sub.amount * 4.33;
    case 'Yearly':  return sub.amount / 12;
    default:        return sub.amount; // Monthly
  }
}

export const useSubscriptionStore = create<SubscriptionState>()(
  persist(
    (set, get) => ({
      subscriptions: [],

      addSubscription: (sub) => {
        const newSub: Subscription = { ...sub, id: uid() };
        set((s) => ({ subscriptions: [...s.subscriptions, newSub] }));
        return newSub;
      },

      updateSubscription: (id, updates) =>
        set((s) => ({
          subscriptions: s.subscriptions.map((sub) =>
            sub.id === id ? { ...sub, ...updates } : sub
          ),
        })),

      deleteSubscription: (id) =>
        set((s) => ({
          subscriptions: s.subscriptions.filter((sub) => sub.id !== id),
        })),

      toggleStatus: (id) =>
        set((s) => ({
          subscriptions: s.subscriptions.map((sub) =>
            sub.id === id
              ? { ...sub, status: sub.status === 'active' ? 'paused' : 'active' as SubStatus }
              : sub
          ),
        })),

      getActive: () => get().subscriptions.filter((s) => s.status === 'active'),

      getPaused: () => get().subscriptions.filter((s) => s.status === 'paused'),

      getMonthlyTotal: () =>
        get()
          .subscriptions.filter((s) => s.status === 'active')
          .reduce((sum, s) => sum + monthlyAmount(s), 0),

      getYearlyTotal: () => get().getMonthlyTotal() * 12,

      clearAll: () => set({ subscriptions: [] }),
    }),
    {
      name: 'subscription-store',
      storage: createJSONStorage(() => mmkvStorage),
    }
  )
);
