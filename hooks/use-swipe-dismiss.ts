import { useRef } from 'react';
import { Animated, PanResponder } from 'react-native';

/**
 * Swipe-to-dismiss for bottom sheets.
 * Attach panHandlers to the handle bar and wrap the sheet in Animated.View
 * with transform: [{ translateY }].
 */
export function useSwipeDismiss(onDismiss: () => void) {
  // Keep onDismiss ref up-to-date so stale closures inside PanResponder don't matter
  const ref = useRef(onDismiss);
  ref.current = onDismiss;

  const translateY = useRef(new Animated.Value(0)).current;

  const panHandlers = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 100 || gs.vy > 0.4) {
          translateY.setValue(0); // reset so next open starts at correct position
          ref.current();
        } else {
          Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    }),
  ).current.panHandlers;

  return { translateY, panHandlers };
}
