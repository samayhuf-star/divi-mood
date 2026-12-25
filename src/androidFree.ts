import { Platform } from 'react-native';

/**
 * Android monetization model: FREE with AdMob ads by default.
 *  - Every Divi Plus feature is unlocked on Android (no hard paywall) -> hasAllFeatures().
 *  - Ads are shown to everyone on Android (no purchase removes them for now) -> shouldShowAds().
 *  - No paywall anywhere on Android: no post-onboarding, cycle-milestone, "Remove ads" or Settings Plus paywall.
 * iOS is unchanged: ANDROID_FREE_WITH_ADS is false and hasAllFeatures is the real entitlement.
 */
export const ANDROID_FREE_WITH_ADS: boolean = Platform.OS === 'android';

export function hasAllFeatures(premium: boolean): boolean {
  return ANDROID_FREE_WITH_ADS || premium;
}

/** Ads are shown unless the user owns an active Divi Plus plan. Same rule on both platforms. */
export function shouldShowAds(premium: boolean): boolean {
  return !premium;
}

/**
 * Android is 100% free with ads for now: no Divi Plus purchase, no "Remove ads" upsell, no paywall.
 * Always false (kept so iOS call sites are unchanged).
 */
export function showRemoveAds(_premium: boolean): boolean {
  return false;
}

/** True when paywalls / purchase UI must never be shown (Android). iOS keeps its paywall. */
export const ANDROID_NO_PAYWALL: boolean = ANDROID_FREE_WITH_ADS;
