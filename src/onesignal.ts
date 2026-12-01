import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { resolveOneSignalAppId } from './oneSignalId';

let started = false;
let starting = false;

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
  // Imported only after the id check so a missing or PENDING id never loads the native module.
  import('react-native-onesignal')
    .then(({ OneSignal }) => {
      OneSignal.initialize(appId);
      started = true;
    })
    .catch(() => {
      starting = false;
    });
}
