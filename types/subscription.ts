export type Frequency = 'Monthly' | 'Weekly' | 'Yearly';
export type SubStatus = 'active' | 'paused';

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  frequency: Frequency;
  nextDue: number;   // unix timestamp
  dueDate: string;   // display string (e.g. 'Mar 18')
  color: string;
  status: SubStatus;
  autoDetected: boolean;
}
