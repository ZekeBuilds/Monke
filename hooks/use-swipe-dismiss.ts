import { useRef, useEffect } from 'react';
import { Animated, PanResponder } from 'react-native';

/**
 * Swipe-to-dismiss for bottom sheets.
 * Attach panHandlers to the handle bar and wrap the sheet in Animated.View
 * with transform: [{ translateY }].
 */
export function useSwipeDismiss(visible: boolean, onDismiss: () => void) {
  // Keep onDismiss ref up-to-date so stale closures inside PanResponder don't matter
  const ref = useRef(onDismiss);
  ref.current = onDismiss;

  const translateY = useRef(new Animated.Value(0)).current;

  // Reset position each time the sheet opens
  useEffect(() => {
    if (visible) translateY.setValue(0);
  }, [visible]);

  const panHandlers = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 100 || gs.vy > 0.4) {
          // Call dismiss directly — animationType="slide" on the Modal
          // handles the visual exit from whatever position we're at.
          ref.current();
        } else {
          Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    }),
  ).current.panHandlers;

  return { translateY, panHandlers };
}
