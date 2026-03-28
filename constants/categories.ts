import { S } from './theme';
import { useCategoryStore } from '@/stores/category-store';

export interface CategoryDef {
  name: string;
  icon: string;   // Ionicons name
  color: string;
}

export const CATEGORIES: CategoryDef[] = [
  { name: 'Food & Dining',  icon: 'restaurant-outline',   color: S.dotRed    },
  { name: 'Coffee',         icon: 'cafe-outline',          color: S.dotAmber  },
  { name: 'Transport',      icon: 'car-outline',           color: S.dotBlue   },
  { name: 'Groceries',      icon: 'basket-outline',        color: S.dotGreen  },
  { name: 'Shopping',       icon: 'bag-outline',           color: S.dotPurple },
  { name: 'Bills',          icon: 'receipt-outline',       color: S.dotBlack  },
  { name: 'Health',         icon: 'medkit-outline',        color: S.dotGreen  },
  { name: 'Entertainment',  icon: 'film-outline',          color: S.dotPurple },
  { name: 'Subscriptions',  icon: 'repeat-outline',        color: S.dotBlue   },
  { name: 'Transfer',       icon: 'swap-horizontal-outline', color: S.dotGray },
  { name: 'Savings',        icon: 'wallet-outline',        color: S.dotGreen  },
  { name: 'Other',          icon: 'ellipsis-horizontal-outline', color: S.dotGray },
];

export const CATEGORY_MAP: Record<string, CategoryDef> = Object.fromEntries(
  CATEGORIES.map((c) => [c.name, c])
);

export function getCategoryColor(name: string): string {
  if (CATEGORY_MAP[name]) return CATEGORY_MAP[name].color;
  const custom = useCategoryStore.getState().customCategories.find((c) => c.name === name);
  return custom?.color ?? S.dotGray;
}

export function getCategoryIcon(name: string): string {
  if (CATEGORY_MAP[name]) return CATEGORY_MAP[name].icon;
  const custom = useCategoryStore.getState().customCategories.find((c) => c.name === name);
  return custom?.icon ?? 'pricetag-outline';
}

/** Hook — returns built-in + user custom categories merged */
export function useAllCategories(): CategoryDef[] {
  const customCategories = useCategoryStore((s) => s.customCategories);
  return [...CATEGORIES, ...customCategories];
}
