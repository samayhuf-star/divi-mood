import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { LOCK_KEY } from './engine/persist';

export interface LockSettings {
  enabled: boolean;
  biometrics: boolean;
  /** Set when a PIN has been stored. The PIN itself never leaves SecureStore. */
  hasPin: boolean;
}

const PIN_KEY = 'wifeymood.pin';
const DEFAULT: LockSettings = { enabled: false, biometrics: false, hasPin: false };
let cached: LockSettings = { ...DEFAULT };
const listeners = new Set<(s: LockSettings) => void>();

AsyncStorage.getItem(LOCK_KEY).then((v) => {
  if (!v) return;
  try {
    const p = JSON.parse(v);
    cached = {
      enabled: !!p.enabled,
      biometrics: !!p.biometrics,
      hasPin: !!p.hasPin,
    };
    listeners.forEach((l) => l(cached));
  } catch { /* keep default */ }
}).catch(() => {}).finally(() => { loaded = true; });

let loaded = false;
/** True once the stored lock settings have been read at startup. */
export function isLockLoaded(): boolean {
  return loaded;
}

function publish(next: LockSettings) {
  cached = next;
  AsyncStorage.setItem(LOCK_KEY, JSON.stringify(next)).catch(() => {});
  listeners.forEach((l) => l(next));
}

export function getLockSettings(): LockSettings {
  return cached;
}

export function subscribeLock(listener: (s: LockSettings) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

async function writePin(pin: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(PIN_KEY, pin);
    return;
  }
  await SecureStore.setItemAsync(PIN_KEY, pin);
}

async function readPin(): Promise<string | null> {
  if (Platform.OS === 'web') return AsyncStorage.getItem(PIN_KEY);
  try {
    return await SecureStore.getItemAsync(PIN_KEY);
  } catch {
    return null;
  }
}

async function erasePin(): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(PIN_KEY);
    return;
  }
  try { await SecureStore.deleteItemAsync(PIN_KEY); } catch { /* ok */ }
}

export async function enablePin(pin: string): Promise<boolean> {
  const clean = pin.replace(/\D/g, '');
  if (clean.length < 4 || clean.length > 8) return false;
  await writePin(clean);
  publish({ ...cached, enabled: true, hasPin: true });
  return true;
}

export async function disableLock(): Promise<void> {
  await erasePin();
  publish({ enabled: false, biometrics: false, hasPin: false });
}

export async function setBiometrics(on: boolean): Promise<void> {
  publish({ ...cached, biometrics: on && cached.enabled });
}

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = await readPin();
  return !!stored && stored === pin.replace(/\D/g, '');
}

export async function canUseBiometrics(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const hw = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return hw && enrolled;
  } catch {
    return false;
  }
}

export async function unlockWithBiometrics(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Divi Mood',
      cancelLabel: 'Use PIN',
      disableDeviceFallback: false,
    });
    return res.success;
  } catch {
    return false;
  }
}

export function clearAppLock(): void {
  erasePin().catch(() => {});
  publish({ ...DEFAULT });
  AsyncStorage.removeItem(LOCK_KEY).catch(() => {});
}
