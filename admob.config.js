/**
 * Single source of truth for AdMob app IDs and ad unit IDs.
 *
 * Publisher: pub-1744216572388334
 *
 * Real production IDs (publisher pub-1744216572388334).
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
  iosAppId: 'ca-app-pub-1744216572388334~2577555580', // REAL iOS App ID
  androidAppId: 'ca-app-pub-1744216572388334~3376853125', // REAL Android App ID

  /**
   * Adaptive banner unit IDs.
   * REAL: ca-app-pub-1744216572388334/XXXXXXXXXX
   */
  iosBannerUnitId: 'ca-app-pub-1744216572388334/4026368622', // REAL iOS banner unit
  androidBannerUnitId: 'ca-app-pub-1744216572388334/1591776975', // REAL Android banner unit

  /**
   * Interstitial unit IDs.
   * REAL: ca-app-pub-1744216572388334/XXXXXXXXXX
   */
  iosInterstitialUnitId: 'ca-app-pub-1744216572388334/1121003687', // REAL iOS interstitial unit
  androidInterstitialUnitId: 'ca-app-pub-1744216572388334/8437608113', // REAL Android interstitial unit

  /**
   * Rewarded, native and app-open unit IDs.
   * TEST: Google's official sample units until the real Divi Mood units are created.
   */
  iosRewardedUnitId: 'ca-app-pub-3940256099942544/1712485313', // TEST — replace with real iOS rewarded unit
  androidRewardedUnitId: 'ca-app-pub-3940256099942544/5224354917', // TEST — replace with real Android rewarded unit
  iosNativeUnitId: 'ca-app-pub-3940256099942544/3986624511', // TEST — replace with real iOS native unit
  androidNativeUnitId: 'ca-app-pub-3940256099942544/2247696110', // TEST — replace with real Android native unit
  iosAppOpenUnitId: 'ca-app-pub-3940256099942544/5575463023', // TEST — replace with real iOS app-open unit
  androidAppOpenUnitId: 'ca-app-pub-3940256099942544/9257395921', // TEST — replace with real Android app-open unit
};

module.exports = ADMOB;
