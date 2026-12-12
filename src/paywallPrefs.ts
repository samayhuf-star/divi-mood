import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'wifeymood.paywall';

export interface PaywallPrefs {
  seenAfterOnboarding: boolean;
  cycleMilestoneShown: boolean;
}

let prefs: PaywallPrefs = { seenAfterOnboarding: false, cycleMilestoneShown: false };
const listeners = new Set<(p: PaywallPrefs) => void>();
let loaded = false;

AsyncStorage.getItem(KEY).then((raw) => {
  loaded = true;
  if (!raw) {
    listeners.forEach((l) => l(prefs));
    return;
  }
  try {
    const p = JSON.parse(raw);
    prefs = {
      seenAfterOnboarding: !!p?.seenAfterOnboarding,
      cycleMilestoneShown: !!p?.cycleMilestoneShown,
    };
  } catch { /* keep defaults */ }
  listeners.forEach((l) => l(prefs));
}).catch(() => { loaded = true; listeners.forEach((l) => l(prefs)); });

function write(next: PaywallPrefs): void {
  prefs = next;
  AsyncStorage.setItem(KEY, JSON.stringify(prefs)).catch(() => {});
  listeners.forEach((l) => l(prefs));
}

export function getPaywallPrefs(): PaywallPrefs {
  return prefs;
}

export function isPaywallPrefsLoaded(): boolean {
  return loaded;
}

export function subscribePaywallPrefs(listener: (p: PaywallPrefs) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function markPostOnboardingPaywallSeen(): void {
  write({ ...prefs, seenAfterOnboarding: true });
}

export function markCycleMilestonePaywallShown(): void {
  write({ ...prefs, cycleMilestoneShown: true });
}

export function clearPaywallPrefs(): void {
  write({ seenAfterOnboarding: false, cycleMilestoneShown: false });
  AsyncStorage.removeItem(KEY).catch(() => {});
}
