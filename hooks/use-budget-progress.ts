import { useMemo } from 'react';
import { useBudgetStore } from '@/stores/budget-store';
import { useTransactionStore } from '@/stores/transaction-store';
import type { Budget } from '@/types';

export interface BudgetProgress {
  budget:       Budget;
  spent:        number;
  remaining:    number;
  percent:      number;  // 0–1, can exceed 1 if over budget
  isWarning:    boolean; // ≥80%
  isOver:       boolean; // >100%
}

export function useBudgetProgress(): BudgetProgress[] {
  const budgets      = useBudgetStore((s) => s.budgets);
  const transactions = useTransactionStore((s) => s.transactions);

  return useMemo(() => {
    // Use current month bounds for budget period
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).getTime();

    return budgets.map((budget) => {
      const spent = transactions
        .filter(
          (tx) =>
            tx.type === 'expense' &&
            tx.category === budget.category &&
            tx.date >= start &&
            tx.date <= end
        )
        .reduce((sum, tx) => sum + tx.amount, 0);

      const remaining = Math.max(0, budget.limit - spent);
      const percent   = budget.limit > 0 ? spent / budget.limit : 0;

      return {
        budget,
        spent,
        remaining,
        percent,
        isWarning: percent >= 0.8,
        isOver:    percent > 1,
      };
    });
  }, [budgets, transactions]);
}
