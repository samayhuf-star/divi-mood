const fs = require('fs');
const path = require('path');
const admob = require('./admob.config.js');

/** Google-recommended SKAdNetwork identifiers for AdMob (update periodically). */
const SK_AD_NETWORK_ITEMS = [
  'cstr6suwn9.skadnetwork',
  '4fzdc2evr5.skadnetwork',
  '2fnua5tdw4.skadnetwork',
  'ydx93a7ass.skadnetwork',
  'p78axxw29g.skadnetwork',
  'v72qych5uu.skadnetwork',
  'ludvb6z3bs.skadnetwork',
  'cp8zw746q7.skadnetwork',
  '3sh42y64q3.skadnetwork',
  'c6k4g5qg8m.skadnetwork',
  's39g8k73mm.skadnetwork',
  'wg4vff78zm.skadnetwork',
  '3qy4746246.skadnetwork',
  'f38h382jlk.skadnetwork',
  'hs6bdukanm.skadnetwork',
  'mlmmfzh3r3.skadnetwork',
  'v4nxqhlyqp.skadnetwork',
  'wzmmz9fp6w.skadnetwork',
  'su67r6k2v3.skadnetwork',
  'yclnxrl5pm.skadnetwork',
  't38b2kh725.skadnetwork',
  '7ug5zh24hu.skadnetwork',
  'gta9lk7p23.skadnetwork',
  'vutu7akeur.skadnetwork',
  'y5ghdn5j9k.skadnetwork',
  'v9wttpbfk9.skadnetwork',
  'n38lu8286q.skadnetwork',
  '47vhws6wlr.skadnetwork',
  'kbd757ywx3.skadnetwork',
  '9t245vhmpl.skadnetwork',
  'a2p9lx4jpn.skadnetwork',
  '22mmun2rn5.skadnetwork',
  '44jx6755aq.skadnetwork',
  'k674qkevps.skadnetwork',
  '4468km3ulz.skadnetwork',
  '2u9pt9hc89.skadnetwork',
  '8s468mfl3y.skadnetwork',
  'klf5c3l5u5.skadnetwork',
  'ppxm28t8ap.skadnetwork',
  'kbmxgpxpgc.skadnetwork',
  'uw77j35x4d.skadnetwork',
  '578prtvx9j.skadnetwork',
  '4dzt52r2t5.skadnetwork',
  'tl55sbb4fm.skadnetwork',
  'c3frkrj4fj.skadnetwork',
  'e5fvkxwrpn.skadnetwork',
  '8c4e2ghe7u.skadnetwork',
  '3rd42ekr43.skadnetwork',
  '97r2b46745.skadnetwork',
  '3qcr597p9d.skadnetwork',
];

const ATT_USAGE =
  'Divi Mood uses this identifier to show you more relevant ads. You can decline and still use the app; ads may be less personalized.';

/**
 * Dynamic Expo config so Firebase google-services paths are only attached when
 * Samay has supplied the real downloads. Never invent keys or stub plists.
 * AdMob app IDs come from admob.config.js (TEST IDs until replaced).
 */
module.exports = ({ config }) => {
  const iosPlist = path.join(__dirname, 'GoogleService-Info.plist');
  const androidJson = path.join(__dirname, 'google-services.json');
  const ios = { ...config.ios };
  const android = { ...config.android };

  if (fs.existsSync(iosPlist)) ios.googleServicesFile = './GoogleService-Info.plist';
  else delete ios.googleServicesFile;

  if (fs.existsSync(androidJson)) android.googleServicesFile = './google-services.json';
  else delete android.googleServicesFile;

  const plugins = [...(config.plugins || [])];

  const hasAdsPlugin = plugins.some(
    (p) => p === 'react-native-google-mobile-ads' || (Array.isArray(p) && p[0] === 'react-native-google-mobile-ads'),
  );
  if (!hasAdsPlugin) {
    plugins.push([
      'react-native-google-mobile-ads',
      {
        // App IDs: drop real values into admob.config.js (publisher pub-1744216572388334).
        androidAppId: admob.androidAppId,
        iosAppId: admob.iosAppId,
        delayAppMeasurementInit: true,
        userTrackingUsageDescription: ATT_USAGE,
        skAdNetworkItems: SK_AD_NETWORK_ITEMS,
      },
    ]);
  }

  const hasTrackingPlugin = plugins.some(
    (p) => p === 'expo-tracking-transparency' || (Array.isArray(p) && p[0] === 'expo-tracking-transparency'),
  );
  if (!hasTrackingPlugin) {
    plugins.push([
      'expo-tracking-transparency',
      { userTrackingPermission: ATT_USAGE },
    ]);
  }

  // Android-only version bump; iOS keeps the version from app.json.
  const androidBuild = process.env.EAS_BUILD_PLATFORM !== 'ios';
  return {
    ...config,
    ...(androidBuild ? { version: '1.3.0' } : {}),
    ios,
    android,
    plugins,
    extra: {
      ...(config.extra || {}),
      // Mirror unit IDs for inspection; runtime reads admob.config.js via src/ads/config.ts.
      admob: {
        publisherId: admob.publisherId,
        iosAppId: admob.iosAppId,
        androidAppId: admob.androidAppId,
        iosBannerUnitId: admob.iosBannerUnitId,
        androidBannerUnitId: admob.androidBannerUnitId,
        iosInterstitialUnitId: admob.iosInterstitialUnitId,
        androidInterstitialUnitId: admob.androidInterstitialUnitId,
      },
    },
  };
};
