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
      // Never ask for notification permission here. The onboarding step and reminder settings
      // ask, and a second system alert at launch can hide the App Tracking prompt.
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
      /** Local + journey caps align on 2–3 genuinely helpful pushes per day. */
      max_helpful_per_day: '3',
      min_helpful_per_day: '2',
    });
  } catch { /* best-effort */ }
}
