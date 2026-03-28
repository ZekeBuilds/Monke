import { useMemo } from 'react';
import { useBudgetStore } from '@/stores/budget-store';
import { useTransactionStore } from '@/stores/transaction-store';
import type { BudgetPeriod } from '@/types';

// ─── Period helpers ───────────────────────────────────────────────────────────

function getPeriodBounds(period: BudgetPeriod): {
  start: number; end: number; daysLeft: number; totalDays: number; daysElapsed: number;
} {
  const now   = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === 'Daily') {
    const start = today.getTime();
    const end   = start + 86_400_000 - 1;
    return { start, end, daysLeft: 1, totalDays: 1, daysElapsed: 1 };
  }

  if (period === 'Weekly') {
    // Week starts Monday
    const dow      = (today.getDay() + 6) % 7; // 0=Mon … 6=Sun
    const start    = today.getTime() - dow * 86_400_000;
    const end      = start + 7 * 86_400_000 - 1;
    const daysLeft = Math.max(1, 7 - dow);
    return { start, end, daysLeft, totalDays: 7, daysElapsed: Math.max(1, dow + 1) };
  }

  // Monthly
  const start       = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const end         = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
  const lastDay     = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft    = Math.max(1, lastDay - now.getDate() + 1);
  const daysElapsed = Math.max(1, now.getDate());
  return { start, end, daysLeft, totalDays: lastDay, daysElapsed };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface SafeToSpendResult {
  safeToSpend:     number;
  spent:           number;
  limit:           number;
  period:          BudgetPeriod;
  daysLeft:        number;
  daysElapsed:     number;
  totalDays:       number;
  dailyAvg:        number;
  projectedTotal:  number;   // dailyAvg × totalDays
  projectedOverBy: number;   // projectedTotal − limit (positive = over, negative = under)
  percentUsed:     number;   // 0–1
  isWarning:       boolean;  // ≥75%
  isDanger:        boolean;  // ≥90%
}

export function useSafeToSpend(): SafeToSpendResult {
  const limit   = useBudgetStore((s) => s.globalLimit);
  const period  = useBudgetStore((s) => s.globalPeriod);
  const transactions = useTransactionStore((s) => s.transactions);

  return useMemo(() => {
    const now = new Date();
    const { start, end, daysLeft, totalDays, daysElapsed } = getPeriodBounds(period);

    const spent = transactions
      .filter((tx) => tx.type === 'expense' && tx.date >= start && tx.date <= end)
      .reduce((sum, tx) => sum + tx.amount, 0);

    const safeToSpend = Math.max(0, limit - spent);
    const percentUsed = limit > 0 ? Math.min(spent / limit, 1) : 0;
    const dailyAvg    = spent / daysElapsed;

    // Projection: 3-day rolling average using only days that had actual spending as denominator.
    // Avoids diluting the rate when the user is new or had a quiet day.
    const windowDays   = Math.min(3, daysElapsed);
    const rollingStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (windowDays - 1)).getTime();
    const rollingTxs   = transactions.filter(
      (tx) => tx.type === 'expense' && tx.date >= rollingStart && tx.date <= end
    );
    const activeDays   = new Set(rollingTxs.map((tx) => new Date(tx.date).toDateString())).size;
    const rollingSpent = rollingTxs.reduce((sum, tx) => sum + tx.amount, 0);
    const rollingRate  = rollingSpent / Math.max(1, activeDays);
    // daysLeft includes today, so remaining days after today = daysLeft - 1
    const projectedTotal  = Math.round(spent + rollingRate * Math.max(0, daysLeft - 1));
    const projectedOverBy = projectedTotal - limit;

    return {
      safeToSpend,
      spent,
      limit,
      period,
      daysLeft,
      daysElapsed,
      totalDays,
      dailyAvg,
      projectedTotal,
      projectedOverBy,
      percentUsed,
      isWarning: percentUsed >= 0.75,
      isDanger:  percentUsed >= 0.90,
    };
  }, [transactions, limit, period]);
}
