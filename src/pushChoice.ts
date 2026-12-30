import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Remembers that the user turned notifications on inside Divi Mood.
 * Android 12 and older allow notifications without asking, so the system permission
 * alone does not show that the user agreed. Read only by onesignal.android.ts.
 */
const PUSH_CHOICE_KEY = 'wifeymood.pushAllowed';

export async function recordPushAllowed(): Promise<void> {
  try { await AsyncStorage.setItem(PUSH_CHOICE_KEY, '1'); } catch { /* best-effort */ }
}

export async function wasPushAllowed(): Promise<boolean> {
  try { return (await AsyncStorage.getItem(PUSH_CHOICE_KEY)) === '1'; } catch { return false; }
}

export function clearPushChoice(): void {
  AsyncStorage.removeItem(PUSH_CHOICE_KEY).catch(() => {});
}
