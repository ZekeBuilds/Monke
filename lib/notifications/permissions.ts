import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Request notification permissions.
 * Returns true if granted, false otherwise.
 * Safe to call multiple times — no-ops if already granted.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  // Notifications not supported on web/simulator without extra setup
  if (Platform.OS === 'web') return false;

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Check current notification permission status without prompting.
 */
export async function hasNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

/**
 * Configure how notifications appear while app is foregrounded.
 * Call once at app startup.
 * Also sets up Android notification channels (required for Android 8+).
 */
export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge:  false,
      shouldShowBanner: true,
      shouldShowList:   true,
    }),
  });

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'General',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF8C00',
    });
    Notifications.setNotificationChannelAsync('budget', {
      name: 'Budget Alerts',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF8C00',
    });
    Notifications.setNotificationChannelAsync('subscriptions', {
      name: 'Subscription Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    Notifications.setNotificationChannelAsync('recap', {
      name: 'Weekly Recap',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}
