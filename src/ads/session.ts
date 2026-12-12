import AsyncStorage from '@react-native-async-storage/async-storage';

const SESSION_FLAG_KEY = 'wifeymood.ads.hasCompletedSession';

let firstSessionKnown = false;
let isFirst = true;

/**
 * Call once at app start. First launch after install is the first session
 * (no interstitials). Later cold starts are not.
 */
export async function loadAdSessionState(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_FLAG_KEY);
    isFirst = raw !== '1';
  } catch {
    isFirst = true;
  }
  firstSessionKnown = true;
  return isFirst;
}

export function isFirstAdSession(): boolean {
  return isFirst;
}

export function isAdSessionReady(): boolean {
  return firstSessionKnown;
}

/** Mark that this install has completed at least one session (call on background). */
export async function markAdSessionCompleted(): Promise<void> {
  if (!isFirst) return;
  try {
    await AsyncStorage.setItem(SESSION_FLAG_KEY, '1');
    isFirst = false;
  } catch {
    /* best-effort */
  }
}
