/**
 * Single source of truth for AdMob app IDs and ad unit IDs.
 *
 * Publisher: pub-1744216572388334
 *
 * CURRENTLY USING GOOGLE'S OFFICIAL TEST IDs (safe for development).
 * Drop in real IDs under that publisher before shipping a production build:
 *   1. Replace every `TEST — replace with real` value below.
 *   2. Rebuild the native app (EAS / prebuild) so the Expo config plugin
 *      picks up the new app IDs.
 *
 * Google sample app IDs: https://developers.google.com/admob/ios/test-ads
 *                        https://developers.google.com/admob/android/test-ads
 */

/** @type {const} */
const ADMOB = {
  publisherId: 'pub-1744216572388334',

  /**
   * App IDs (native — also wired into the Expo config plugin via app.config.js).
   * REAL: ca-app-pub-1744216572388334~XXXXXXXXXX
   */
  iosAppId: 'ca-app-pub-3940256099942544~1458002511', // TEST — replace with real iOS App ID
  androidAppId: 'ca-app-pub-3940256099942544~3347511713', // TEST — replace with real Android App ID

  /**
   * Adaptive banner unit IDs.
   * REAL: ca-app-pub-1744216572388334/XXXXXXXXXX
   */
  iosBannerUnitId: 'ca-app-pub-3940256099942544/2435281174', // TEST — replace with real iOS banner unit
  androidBannerUnitId: 'ca-app-pub-3940256099942544/9214589741', // TEST — replace with real Android banner unit

  /**
   * Interstitial unit IDs.
   * REAL: ca-app-pub-1744216572388334/XXXXXXXXXX
   */
  iosInterstitialUnitId: 'ca-app-pub-3940256099942544/4411468910', // TEST — replace with real iOS interstitial unit
  androidInterstitialUnitId: 'ca-app-pub-3940256099942544/1033173712', // TEST — replace with real Android interstitial unit
};

module.exports = ADMOB;
