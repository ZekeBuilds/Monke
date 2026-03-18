/**
 * Budget storage helpers.
 * Thin wrappers over the Zustand store for use outside React components.
 */

import { useBudgetStore } from '@/stores/budget-store';
import type { Budget, BudgetPeriod } from '@/types';

export function getAllBudgets(): Budget[] {
  return useBudgetStore.getState().budgets;
}

export function getBudgetByCategory(category: string): Budget | undefined {
  return useBudgetStore.getState().getByCategory(category);
}

export function saveBudget(budget: Omit<Budget, 'id' | 'spent'>): Budget {
  return useBudgetStore.getState().addBudget(budget);
}

export function updateBudget(id: string, updates: Partial<Budget>): void {
  useBudgetStore.getState().updateBudget(id, updates);
}

export function deleteBudget(id: string): void {
  useBudgetStore.getState().deleteBudget(id);
}

export function setBudgetSpent(id: string, spent: number): void {
  useBudgetStore.getState().setSpent(id, spent);
}

export function getGlobalLimit(): number {
  return useBudgetStore.getState().globalLimit;
}

export function setGlobalLimit(limit: number): void {
  useBudgetStore.getState().setGlobalLimit(limit);
}

export function getGlobalPeriod(): BudgetPeriod {
  return useBudgetStore.getState().globalPeriod;
}
