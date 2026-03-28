import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStorage } from '@/lib/storage/mmkv';

export interface CustomCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
}

interface CategoryState {
  customCategories: CustomCategory[];
  addCategory: (cat: Omit<CustomCategory, 'id'>) => void;
  deleteCategory: (id: string) => void;
  updateCategory: (id: string, updates: Partial<Omit<CustomCategory, 'id'>>) => void;
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const useCategoryStore = create<CategoryState>()(
  persist(
    (set) => ({
      customCategories: [],

      addCategory: (cat) =>
        set((s) => ({ customCategories: [...s.customCategories, { ...cat, id: uid() }] })),

      deleteCategory: (id) =>
        set((s) => ({ customCategories: s.customCategories.filter((c) => c.id !== id) })),

      updateCategory: (id, updates) =>
        set((s) => ({
          customCategories: s.customCategories.map((c) =>
            c.id === id ? { ...c, ...updates } : c
          ),
        })),
    }),
    {
      name: 'category-store',
      storage: createJSONStorage(() => mmkvStorage),
    }
  )
);
