import { Tabs } from 'expo-router';
import { FloatingTabBar } from '@/components/ui/floating-tab-bar';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="accounts" />
      <Tabs.Screen name="budgets" />
      <Tabs.Screen name="insights" />
      {/* Hidden screens — accessible via router.push but not in tab bar */}
      <Tabs.Screen name="subscriptions" options={{ href: null }} />
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}
