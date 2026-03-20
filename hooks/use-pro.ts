import { useEffect, useState } from "react";
import Purchases, { CustomerInfo } from "react-native-purchases";
import { useUserStore } from "@/stores/user-store";
import type { Plan } from "@/types";

export interface ProResult {
  isPro: boolean;
  plan: Plan;
  isLoading: boolean;
}

export function usePro(): ProResult {
  const plan = useUserStore((s) => s.plan);
  const setPlan = useUserStore((s) => s.setPlan);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function check() {
      try {
        const info: CustomerInfo = await Purchases.getCustomerInfo();
        const hasPro = typeof info.entitlements.active["pro"] !== "undefined";
        if (active) {
          setPlan(hasPro ? "pro" : "free");
        }
      } catch {
        // RevenueCat not configured or no network — fall back to store value
      } finally {
        if (active) setIsLoading(false);
      }
    }

    check();
    return () => {
      active = false;
    };
  }, [setPlan]);

  return {
    isPro: plan === "pro",
    plan,
    isLoading,
  };
}
