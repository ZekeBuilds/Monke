import { useMemo } from 'react';
import { useBudgetStore } from '@/stores/budget-store';
import { useTransactionStore } from '@/stores/transaction-store';
import type { Budget, BudgetPeriod } from '@/types';

export interface BudgetProgress {
  budget:    Budget;
  spent:     number;
  remaining: number;
  percent:   number;  // 0–1, can exceed 1 if over budget
  isWarning: boolean; // ≥80%
  isOver:    boolean; // >100%
}

function getPeriodBounds(period: BudgetPeriod): { start: number; end: number } {
  const now = new Date();
  if (period === 'Daily') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const end   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
    return { start, end };
  }
  if (period === 'Weekly') {
    const day   = now.getDay(); // 0 = Sunday
    const mon   = new Date(now);
    mon.setDate(now.getDate() - ((day + 6) % 7)); // Monday
    mon.setHours(0, 0, 0, 0);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    sun.setHours(23, 59, 59, 999);
    return { start: mon.getTime(), end: sun.getTime() };
  }
  // Monthly (default)
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
  return { start, end };
}

export function useBudgetProgress(): BudgetProgress[] {
  const budgets      = useBudgetStore((s) => s.budgets);
  const transactions = useTransactionStore((s) => s.transactions);

  return useMemo(() => {
    return budgets.map((budget) => {
      const period = budget.period ?? 'Monthly';
      const { start, end } = getPeriodBounds(period);

      const spent = transactions
        .filter(
          (tx) =>
            tx.type === 'expense' &&
            tx.category === budget.category &&
            tx.date >= start &&
            tx.date <= end,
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
