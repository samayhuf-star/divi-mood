import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { resolveOneSignalAppId } from './oneSignalId';

let started = false;
let starting = false;
let OneSignalMod: typeof import('react-native-onesignal').OneSignal | null = null;

/**
 * Initialize OneSignal at startup.
 * Reads EXPO_PUBLIC_ONESIGNAL_APP_ID, then expo extra.oneSignalAppId.
 * Does nothing on web, when the native module is missing, or when the id is blank or PENDING.
 */
export function initOneSignal(): void {
  if (started || starting || Platform.OS === 'web') return;
  const appId = resolveOneSignalAppId(process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID, Constants.expoConfig?.extra?.oneSignalAppId);
  if (!appId) return;
  starting = true;
  import('react-native-onesignal')
    .then(({ OneSignal }) => {
      OneSignal.initialize(appId);
      // Permission is requested gently later; do not spam the system prompt at cold start.
      OneSignal.Notifications.requestPermission(false).catch(() => {});
      OneSignalMod = OneSignal;
      started = true;
    })
    .catch(() => {
      starting = false;
    });
}

/**
 * Push preference tags for dashboard / Journey targeting.
 * Cycle-timed reminders are scheduled locally (see notifications.ts) so we do not
 * also fire OneSignal pushes for the same kinds — tags only describe toggles.
 */
export function syncOneSignalReminderTags(prefs: {
  periodExpected: boolean;
  fertileWindow: boolean;
  dailyMood: boolean;
}): void {
  if (Platform.OS === 'web' || !OneSignalMod) return;
  try {
    OneSignalMod.User.addTags({
      reminder_period: prefs.periodExpected ? '1' : '0',
      reminder_fertile: prefs.fertileWindow ? '1' : '0',
      reminder_mood: prefs.dailyMood ? '1' : '0',
      // Signal that helpful reminders are delivered locally — avoid duplicate remote campaigns.
      local_helpful_reminders: '1',
      max_helpful_per_day: '3',
    });
  } catch { /* best-effort */ }
}
