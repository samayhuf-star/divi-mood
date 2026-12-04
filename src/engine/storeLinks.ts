/** Store links per platform. Android users get Google Play, everyone else the App Store. */
export const IOS_APP_ID = '6835859517';
export const ANDROID_PACKAGE = 'com.samay.wifeymood';

export const APP_STORE_LINK = `https://apps.apple.com/app/id${IOS_APP_ID}`;
export const PLAY_STORE_LINK = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;

export type OS = 'ios' | 'android' | 'web' | string;

export const storeName = (os: OS) => (os === 'android' ? 'Google Play' : 'the App Store');
export const storeLink = (os: OS) => (os === 'android' ? PLAY_STORE_LINK : APP_STORE_LINK);

/**
 * Where the Settings "Rate Divi Mood" button goes. Both stores ask that a button opens the
 * store page rather than calling the in-app review prompt (which may show nothing).
 */
export function rateUrls(os: OS): { primary: string; fallback: string } {
  if (os === 'android') {
    return { primary: `market://details?id=${ANDROID_PACKAGE}`, fallback: `${PLAY_STORE_LINK}&showAllReviews=true` };
  }
  const web = `${APP_STORE_LINK}?action=write-review`;
  return { primary: `itms-apps://itunes.apple.com/app/id${IOS_APP_ID}?action=write-review`, fallback: web };
}
