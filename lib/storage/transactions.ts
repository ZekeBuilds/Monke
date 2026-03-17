/**
 * Transaction storage helpers.
 * Thin wrappers over the Zustand store so lib code (non-React) can
 * read/write transactions without calling hooks.
 */

import { useTransactionStore } from '@/stores/transaction-store';
import { useAccountStore } from '@/stores/account-store';
import { useBudgetStore } from '@/stores/budget-store';
import { useUserStore } from '@/stores/user-store';
import type { Transaction } from '@/types';

export function saveTransaction(tx: Omit<Transaction, 'id'>): Transaction {
  const newTx = useTransactionStore.getState().addTransaction(tx);

  // Adjust account balance
  if (tx.accountId) {
    const delta = tx.type === 'expense' ? -tx.amount : tx.amount;
    useAccountStore.getState().adjustBalance(tx.accountId, delta);
  }

  // Update budget spent for expense category
  // Subscriptions are excluded from budget by default unless the user opts in.
  // affectedBudget is stored on the transaction so delete can reverse correctly
  // regardless of what the setting is at deletion time.
  const subsCountTowardBudget = useUserStore.getState().subsCountTowardBudget;
  const isSubscription = tx.category === 'Subscriptions';
  const affectedBudget = tx.type === 'expense' && (!isSubscription || subsCountTowardBudget);
  if (affectedBudget) {
    const budget = useBudgetStore.getState().getByCategory(tx.category);
    if (budget) {
      useBudgetStore.getState().setSpent(budget.id, budget.spent + tx.amount);
    }
  }
  // Patch the saved transaction with the affectedBudget flag
  useTransactionStore.getState().updateTransaction(newTx.id, { affectedBudget });

  return newTx;
}

export function updateTransaction(id: string, updates: Partial<Transaction>): void {
  useTransactionStore.getState().updateTransaction(id, updates);
}

export function deleteTransaction(id: string): void {
  const tx = useTransactionStore.getState().transactions.find((t) => t.id === id);
  if (tx) {
    // Reverse the balance adjustment
    if (tx.accountId) {
      const delta = tx.type === 'expense' ? tx.amount : -tx.amount;
      useAccountStore.getState().adjustBalance(tx.accountId, delta);
    }
    // Reverse budget spent only if it was counted when saved
    if (tx.affectedBudget) {
      const budget = useBudgetStore.getState().getByCategory(tx.category);
      if (budget) {
        useBudgetStore.getState().setSpent(budget.id, Math.max(0, budget.spent - tx.amount));
      }
    }
  }
  useTransactionStore.getState().deleteTransaction(id);
}

export function getRecentTransactions(limit = 5): Transaction[] {
  return useTransactionStore.getState().getRecent(limit);
}

export function getAllTransactions(): Transaction[] {
  return useTransactionStore.getState().transactions;
}

export function getTransactionsByDateRange(from: number, to: number): Transaction[] {
  return useTransactionStore.getState().getByDateRange(from, to);
}
