import { Platform } from 'react-native';
// Shared CommonJS module — keep IDs in one place for app.config.js + runtime.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ADMOB = require('../../admob.config.js') as {
  publisherId: string;
  iosAppId: string;
  androidAppId: string;
  iosBannerUnitId: string;
  androidBannerUnitId: string;
  iosInterstitialUnitId: string;
  androidInterstitialUnitId: string;
};

export const ADMOB_PUBLISHER_ID = ADMOB.publisherId;

export const ADMOB_APP_IDS = {
  ios: ADMOB.iosAppId,
  android: ADMOB.androidAppId,
} as const;

export const ADMOB_BANNER_UNIT_IDS = {
  ios: ADMOB.iosBannerUnitId,
  android: ADMOB.androidBannerUnitId,
} as const;

export const ADMOB_INTERSTITIAL_UNIT_IDS = {
  ios: ADMOB.iosInterstitialUnitId,
  android: ADMOB.androidInterstitialUnitId,
} as const;

/** Adaptive banner unit for the current platform (TEST IDs until replaced in admob.config.js). */
export function bannerUnitId(): string {
  return Platform.OS === 'ios' ? ADMOB_BANNER_UNIT_IDS.ios : ADMOB_BANNER_UNIT_IDS.android;
}

/** Interstitial unit for the current platform (TEST IDs until replaced in admob.config.js). */
export function interstitialUnitId(): string {
  return Platform.OS === 'ios' ? ADMOB_INTERSTITIAL_UNIT_IDS.ios : ADMOB_INTERSTITIAL_UNIT_IDS.android;
}
