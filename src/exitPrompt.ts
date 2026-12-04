import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'divi-confirm-exit';
let enabled = true;
const listeners = new Set<(v: boolean) => void>();
AsyncStorage.getItem(KEY).then((v) => {
  if (v === '0') { enabled = false; listeners.forEach((l) => l(false)); }
}).catch(() => {});

/** Android: ask before the back button closes the app on Home. On by default, remembered on the device. */
export function useExitConfirmSetting(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(enabled);
  useEffect(() => { listeners.add(setOn); return () => { listeners.delete(setOn); }; }, []);
  const set = useCallback((v: boolean) => {
    enabled = v;
    AsyncStorage.setItem(KEY, v ? '1' : '0').catch(() => {});
    listeners.forEach((l) => l(v));
  }, []);
  return [on, set];
}
