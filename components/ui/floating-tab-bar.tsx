import React from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { S } from '@/constants/theme';

const { width } = Dimensions.get('window');
const PILL_H = 62;
const FAB_SIZE = 52;
const H_PAD = 20;
// Wrapper paddingTop makes room above the pill so the FAB sits within wrapper bounds.
// Prevents Android from clipping the FAB (Android clips children outside parent bounds).
const FAB_TOP = 8;
const WRAPPER_EXTRA = FAB_SIZE / 2 + FAB_TOP; // = 34

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICON: Record<string, { active: IoniconName; inactive: IoniconName }> = {
  index:         { active: 'home',        inactive: 'home-outline'        },
  accounts:      { active: 'wallet',      inactive: 'wallet-outline'      },
  subscriptions: { active: 'repeat',      inactive: 'repeat-outline'      },
  insights:      { active: 'bar-chart',   inactive: 'bar-chart-outline'   },
};

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 12);

  const handleFabPress = () => {
    router.push('/modal');
  };

  const left = state.routes.slice(0, 2);
  const right = state.routes.slice(2, 4);

  const renderTab = (route: (typeof state.routes)[number]) => {
    const routeIdx = state.routes.findIndex((r) => r.key === route.key);
    const isFocused = state.index === routeIdx;
    const icons = TAB_ICON[route.name];
    const iconName = isFocused ? icons?.active : icons?.inactive;
    const iconColor = isFocused ? S.orange : S.tabBarInactive;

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
        hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
      >
        <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
          <Ionicons
            name={iconName ?? 'ellipse-outline'}
            size={22}
            color={iconColor}
          />
        </View>
      </Pressable>
    );
  };

  return (
    <View
      style={[styles.wrapper, { paddingBottom: bottomPad }]}
      pointerEvents="box-none"
    >
      <View style={styles.pill}>
        <View style={styles.side}>{left.map((r) => renderTab(r))}</View>
        <View style={styles.fabSlot} />
        <View style={styles.side}>{right.map((r) => renderTab(r))}</View>
      </View>

      {/* FAB — within wrapper bounds so Android never clips it */}
      <Pressable style={styles.fabWrap} onPress={handleFabPress} hitSlop={6}>
        <View style={styles.fab}>
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </View>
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
    paddingTop: WRAPPER_EXTRA,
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
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: S.orangeSoft,
  },
  fabWrap: {
    position: 'absolute',
    top: FAB_TOP,
    alignSelf: 'center',
    width: FAB_SIZE,
    height: FAB_SIZE,
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: S.orange,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: S.orange,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 18,
  },
});
