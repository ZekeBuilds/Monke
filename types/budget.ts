export type BudgetPeriod = 'Daily' | 'Weekly' | 'Monthly';

export interface Budget {
  id: string;
  category: string;
  color: string;
  limit: number;
  spent: number;
  period: BudgetPeriod;
  periodStart?: number; // unix timestamp
  periodEnd?: number;   // unix timestamp
}
