import React, { useRef } from 'react';
import { View, PanResponder, Dimensions } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { FloatingTabBar } from '@/components/ui/floating-tab-bar';

const TABS = ['/', '/accounts', '/subscriptions', '/insights'] as const;
const EDGE = 24;
const W = Dimensions.get('window').width;

export default function TabLayout() {
  const router = useRouter();
  const tabIndexRef = useRef(0);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (e, gs) => {
        const startX = e.nativeEvent.pageX - gs.dx;
        const fromEdge = startX <= EDGE || startX >= W - EDGE;
        return fromEdge && Math.abs(gs.dx) > 10 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.5;
      },
      onPanResponderRelease: (_, gs) => {
        if (Math.abs(gs.dx) < 50) return;
        const curr = tabIndexRef.current;
        if (gs.dx < 0 && curr < TABS.length - 1) {
          tabIndexRef.current = curr + 1;
          router.navigate(TABS[curr + 1] as any);
        } else if (gs.dx > 0 && curr > 0) {
          tabIndexRef.current = curr - 1;
          router.navigate(TABS[curr - 1] as any);
        }
      },
    }),
  ).current;

  return (
    <View style={{ flex: 1 }} {...pan.panHandlers}>
      <Tabs
        tabBar={(props) => {
          tabIndexRef.current = props.state.index;
          return <FloatingTabBar {...props} />;
        }}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="accounts" />
        <Tabs.Screen name="subscriptions" />
        <Tabs.Screen name="insights" />
      </Tabs>
    </View>
  );
}
