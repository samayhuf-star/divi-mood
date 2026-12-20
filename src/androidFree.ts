import { Platform } from 'react-native';

/**
 * Android monetization model: FREE with AdMob ads by default.
 *  - Every Divi Plus feature is unlocked on Android (no hard paywall) -> hasAllFeatures().
 *  - Ads show until the user owns any Divi Plus plan (Weekly / Monthly / Annual / Lifetime) -> shouldShowAds().
 *  - "Remove ads" (Settings card, pill above the banner, soft post-onboarding paywall) opens the Plus paywall.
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

/** Android-only "Remove ads" entry point, visible while ads are still showing. */
export function showRemoveAds(premium: boolean): boolean {
  return ANDROID_FREE_WITH_ADS && shouldShowAds(premium);
}
