import { useUserStore } from '@/stores/user-store';
import type { Plan } from '@/types';

export interface ProResult {
  isPro:  boolean;
  plan:   Plan;
  // Future: RevenueCat entitlement check wired here in Step 15
}

export function usePro(): ProResult {
  const plan = useUserStore((s) => s.plan);
  return {
    isPro: plan === 'pro',
    plan,
  };
}
