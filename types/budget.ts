export type BudgetPeriod = 'Daily' | 'Weekly' | 'Monthly';

export interface Budget {
  id: string;
  category: string;
  color: string;
  limit: number;
  spent: number;
  periodStart?: number; // unix timestamp
  periodEnd?: number;   // unix timestamp
}
