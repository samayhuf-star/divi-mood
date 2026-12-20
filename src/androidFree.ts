import { Platform } from 'react-native';

/**
 * Android ships free: every Divi Plus feature is unlocked and there is no paywall / IAP UI.
 * Revenue on Android comes from AdMob only, so this flag unlocks FEATURES only and
 * must never be used to hide ads. Ad gating keeps using the real store entitlement
 * ("premium" state), which is always false on Android because purchases are never
 * initialised there. iOS is unchanged: this is false on iOS.
 */
export const ANDROID_FREE_WITH_ADS: boolean = Platform.OS === 'android';
