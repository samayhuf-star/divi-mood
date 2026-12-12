import { adUnitId } from './remoteConfig';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ADMOB = require('../../admob.config.js') as { publisherId: string; iosAppId: string; androidAppId: string };

export const ADMOB_PUBLISHER_ID = ADMOB.publisherId;
export const ADMOB_APP_IDS = { ios: ADMOB.iosAppId, android: ADMOB.androidAppId } as const;

/** Unit IDs: Firebase Remote Config override, falling back to admob.config.js. */
export const bannerUnitId = (): string => adUnitId('banner');
export const interstitialUnitId = (): string => adUnitId('interstitial');
export const rewardedUnitId = (): string => adUnitId('rewarded');
export const nativeUnitId = (): string => adUnitId('native');
export const appOpenUnitId = (): string => adUnitId('app_open');
