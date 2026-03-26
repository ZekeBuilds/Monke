import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import * as SplashScreen from "expo-splash-screen";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import Purchases, { LOG_LEVEL } from "react-native-purchases";
import { useUserStore } from "@/stores/user-store";
import { configureNotificationHandler } from "@/lib/notifications/permissions";

const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL!);

SplashScreen.preventAutoHideAsync();
configureNotificationHandler();

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const hasCompletedOnboarding = useUserStore((s) => s.hasCompletedOnboarding);
  const segments = useSegments();
  const router = useRouter();

  // mounted ensures the <Stack> navigator is rendered before we navigate
  const [mounted, setMounted] = useState(false);

  // AsyncStorage hydration is async — default is false until storage is read.
  // Read hasHydrated() synchronously first so we don't flash /onboarding on
  // users who already completed it.
  const [hydrated, setHydrated] = useState(useUserStore.persist.hasHydrated());

  useEffect(() => {
    const key =
      Platform.OS === "ios"
        ? (process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? "")
        : (process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? "");
    if (!key) return;
    Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    Purchases.configure({ apiKey: key });
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      SplashScreen.hideAsync();
      return;
    }
    // Not yet hydrated — subscribe and wait
    const unsub = useUserStore.persist.onFinishHydration(() => {
      setHydrated(true);
      SplashScreen.hideAsync();
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!hydrated || !mounted) return; // wait for storage + navigator to mount
    const inOnboarding = segments[0] === "onboarding";
    if (!hasCompletedOnboarding && !inOnboarding) {
      router.replace("/onboarding");
    }
  }, [hydrated, mounted, hasCompletedOnboarding, segments]);

  return (
    <ConvexProvider client={convex}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="modal"
          options={{
            presentation: "transparentModal",
            headerShown: false,
            animation: "none",
          }}
        />
        <Stack.Screen
          name="settings"
          options={{ headerShown: false, animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="onboarding"
          options={{ headerShown: false, animation: "fade" }}
        />
        <Stack.Screen
          name="history"
          options={{ headerShown: false, animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="pro"
          options={{ presentation: "modal", headerShown: false }}
        />
        <Stack.Screen
          name="ai-chat"
          options={{ headerShown: false, animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="wrapped"
          options={{ headerShown: false, animation: "slide_from_bottom" }}
        />
        <Stack.Screen
          name="debts"
          options={{ headerShown: false, animation: "slide_from_right" }}
        />
      </Stack>
      <StatusBar style="dark" />
    </ConvexProvider>
  );
}
