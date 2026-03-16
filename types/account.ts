export type AccountType = 'wallet' | 'savings' | 'credit' | 'cash';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  color: string;
  isDefault: boolean;
}

// Lightweight account transaction (within account detail view)
export interface AccountTx {
  id: string;
  note: string;
  amount: number;
  type: 'expense' | 'income';
  date: string; // display string
}
