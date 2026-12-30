import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { resolveOneSignalAppId } from './oneSignalId';
import { wasPushAllowed } from './pushChoice';

/**
 * Android version of onesignal.ts (Metro picks this file on Android builds).
 *
 * - OneSignal is not started, and so is not contacted, until notifications are allowed.
 *   Its consent setting is not enough: the SDK still downloads its settings without consent.
 * - Reminder choices are never sent. They can reveal that someone tracks their cycle.
 */

/** Labels sent by 1.3.0 and older. Removed from OneSignal the next time the app connects. */
export const LEGACY_REMINDER_TAGS = ['reminder_period', 'reminder_fertile', 'reminder_mood'];

/** Same for every user: reminders are delivered locally, and remote campaigns stay capped. */
const DELIVERY_TAGS = {
  local_helpful_reminders: '1',
  max_helpful_per_day: '3',
  min_helpful_per_day: '2',
};

let started = false;
let pending: Promise<void> | null = null;

async function notificationsAllowed(): Promise<boolean> {
  if (!(await Notifications.getPermissionsAsync()).granted) return false;
  // Android 13+ asked the user. Older versions did not, so rely on the choice made in the app.
  return Number(Platform.Version) >= 33 || (await wasPushAllowed());
}

async function connect(appId: string): Promise<void> {
  if (!(await notificationsAllowed())) return;
  const { OneSignal } = await import('react-native-onesignal');
  OneSignal.initialize(appId);
  started = true;
  OneSignal.User.addTags(DELIVERY_TAGS);
  const tags = await OneSignal.User.getTags();
  const old = LEGACY_REMINDER_TAGS.filter((key) => key in tags);
  if (old.length) OneSignal.User.removeTags(old);
}

/**
 * Starts OneSignal if notifications are allowed; otherwise does nothing.
 * Safe to call often: at launch, and again whenever the permission may have changed.
 */
export function initOneSignal(): void {
  if (started) return;
  const appId = resolveOneSignalAppId(process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID, Constants.expoConfig?.extra?.oneSignalAppId);
  if (!appId) return;
  // Queue behind a running check, so a permission granted meanwhile is not missed.
  const run = (pending ?? Promise.resolve())
    .then(() => (started ? undefined : connect(appId)))
    .catch(() => {});
  pending = run;
}

/** Android sends no reminder choices. The call only signals that the permission may have changed. */
export function syncOneSignalReminderTags(_prefs: {
  periodExpected: boolean;
  fertileWindow: boolean;
  dailyMood: boolean;
}): void {
  initOneSignal();
}
