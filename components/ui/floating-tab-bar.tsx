import React from 'react';
import {
  View,
  Pressable,
  Text,
  StyleSheet,
  Dimensions,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

const { width } = Dimensions.get('window');
const PILL_H = 62;
const FAB_SIZE = 56;
const H_PAD = 20;

const TAB_LABELS: Record<string, string> = {
  index: 'Home',
  accounts: 'Accounts',
  subscriptions: 'Subs',
  insights: 'Insights',
};

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 12);

  const left = state.routes.slice(0, 2);
  const right = state.routes.slice(2, 4);

  const renderTab = (route: (typeof state.routes)[number], visualIdx: number) => {
    const routeIdx = state.routes.findIndex((r) => r.key === route.key);
    const isFocused = state.index === routeIdx;

    return (
      <Pressable
        key={route.key}
        onPress={() => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        }}
        style={styles.tabItem}
        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      >
        <Text
          style={[
            styles.tabLabel,
            isFocused ? styles.tabLabelActive : styles.tabLabelInactive,
          ]}
        >
          {TAB_LABELS[route.name] ?? route.name}
        </Text>
        {isFocused && <View style={styles.activeDot} />}
      </Pressable>
    );
  };

  return (
    <View
      style={[styles.wrapper, { paddingBottom: bottomPad }]}
      pointerEvents="box-none"
    >
      {/* Pill */}
      <View style={styles.pill}>
        <View style={styles.side}>{left.map((r, i) => renderTab(r, i))}</View>
        {/* FAB slot — keeps the center spacing */}
        <View style={styles.fabSlot} />
        <View style={styles.side}>{right.map((r, i) => renderTab(r, i + 2))}</View>
      </View>

      {/* FAB */}
      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => router.push('/modal')}
      >
        <Text style={styles.fabIcon}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: H_PAD,
    // Pointer events pass through the transparent area
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: S.tabBar,
    borderRadius: S.radiusPill,
    height: PILL_H,
    width: width - H_PAD * 2,
    paddingHorizontal: 12,
    ...S.shadowLg,
  },
  side: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  fabSlot: {
    width: FAB_SIZE + 12,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 4,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    color: S.tabBarActive,
  },
  tabLabelInactive: {
    color: S.tabBarInactive,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: S.tabBarActive,
  },
  fab: {
    position: 'absolute',
    top: -(FAB_SIZE / 2) + 4,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: S.bgDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: S.bgDark,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
      },
      android: { elevation: 18 },
    }),
  },
  fabPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  fabIcon: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '300',
    lineHeight: 32,
    marginTop: -2,
  },
});
