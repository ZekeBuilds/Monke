export type Plan = 'free' | 'pro';
export type PaydayType = 'monthly' | 'semi-monthly' | 'custom';
export type Currency = 'PHP' | 'USD' | 'SGD' | 'JPY' | 'EUR';

export interface UserProfile {
  id?: string;           // Clerk user ID (undefined if not signed in)
  displayName: string;
  currency: Currency;
  paydayDay: number;     // 1–28
  paydayType: PaydayType;
  plan: Plan;
  notificationsEnabled: boolean;
  weeklyRecapEnabled: boolean;
}
