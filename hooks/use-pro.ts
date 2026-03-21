import type { Plan } from "@/types";

export interface ProResult {
  isPro: boolean;
  plan: Plan;
  isLoading: boolean;
}

// App is paid — all users have full access.
export function usePro(): ProResult {
  return {
    isPro: true,
    plan: "pro",
    isLoading: false,
  };
}
