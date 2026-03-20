import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { mmkvStorage } from "@/lib/storage/mmkv";
import type { UserProfile, Plan, Currency, PaydayType } from "@/types";

interface UserState extends UserProfile {
  hasCompletedOnboarding: boolean;
  subsCountTowardBudget: boolean;
  loggingMode: "smart" | "legacy";

  // Actions
  setProfile: (profile: Partial<UserProfile>) => void;
  setName: (name: string) => void;
  setPlan: (plan: Plan) => void;
  setCurrency: (currency: Currency) => void;
  setPayday: (day: number, type: PaydayType) => void;
  setNotifications: (enabled: boolean) => void;
  setWeeklyRecap: (enabled: boolean) => void;
  setSubsCountTowardBudget: (enabled: boolean) => void;
  setLoggingMode: (mode: "smart" | "legacy") => void;
  completeOnboarding: () => void;
  reset: () => void;
}

const DEFAULT_STATE: UserProfile & {
  hasCompletedOnboarding: boolean;
  subsCountTowardBudget: boolean;
  loggingMode: "smart" | "legacy";
} = {
  id: undefined,
  displayName: "",
  currency: "PHP",
  paydayDay: 15,
  paydayType: "monthly",
  plan: "pro", // TODO: change to 'free' before release
  notificationsEnabled: true,
  weeklyRecapEnabled: true,
  hasCompletedOnboarding: false,
  subsCountTowardBudget: false,
  loggingMode: "smart",
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      ...DEFAULT_STATE,

      setProfile: (profile) => set((s) => ({ ...s, ...profile })),
      setName: (displayName) => set({ displayName }),
      setPlan: (plan) => set({ plan }),
      setCurrency: (currency) => set({ currency }),
      setPayday: (paydayDay, paydayType) => set({ paydayDay, paydayType }),
      setNotifications: (notificationsEnabled) => set({ notificationsEnabled }),
      setWeeklyRecap: (weeklyRecapEnabled) => set({ weeklyRecapEnabled }),
      setSubsCountTowardBudget: (subsCountTowardBudget) =>
        set({ subsCountTowardBudget }),
      setLoggingMode: (loggingMode) => set({ loggingMode }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
      reset: () => set(DEFAULT_STATE),
    }),
    {
      name: "user-store",
      storage: createJSONStorage(() => mmkvStorage),
    },
  ),
);
