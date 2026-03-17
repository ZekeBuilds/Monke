export type TxType = 'expense' | 'income';
export type ParseTier = 1 | 2 | 3;
export type ParseStatus = 'parsed' | 'pending';

export interface Transaction {
  id: string;
  rawText: string;       // original user input — never mutate
  merchant: string;
  category: string;
  amount: number;
  quantity: number;      // default 1
  type: TxType;
  accountId: string;
  date: number;          // unix timestamp
  status: ParseStatus;
  parseTier: ParseTier;
  notes: string;
  color: string;         // category color for display
  affectedBudget: boolean; // false for subscriptions when subsCountTowardBudget is off at save time
}
