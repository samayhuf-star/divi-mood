# Firebase config Samay must supply

The app is wired for `@react-native-firebase/app` + `@react-native-firebase/analytics` (Expo config plugins + `expo-build-properties` `ios.useFrameworks: dynamic`).

**Do not invent keys.** Add real Firebase console downloads at the project root:

| File | Path (referenced in `app.json`) | How to get it |
|---|---|---|
| iOS | `./GoogleService-Info.plist` | Firebase Console → Project settings → Your apps → Add iOS app with bundle ID `com.samay.wifeymood` → Download |
| Android | `./google-services.json` | Same → Add Android app with package `com.samay.wifeymood` → Download |

`app.config.js` only attaches `googleServicesFile` when those files are present on disk, so prebuild can proceed without invented keys. Analytics calls are best-effort no-ops when the native module or config is missing. Add the files before a production build that needs Analytics.

Also enable **Google Analytics** for the Firebase project so events appear:

- `onboarding_start`
- `onboarding_step_1` … `onboarding_step_10` (one event per onboarding screen)
- `onboarding_complete`
- `paywall_shown` (param `placement`)
- `paywall_dismissed` (param `placement`, close control on full-page paywall)
- `purchase_started` (param `product_id`)
- `purchase_completed` (param `product_id`)
- `purchase_restored`

Optional: add both config files to the repo privately, or inject them via EAS secrets / file credentials before build. Do not commit placeholder or fake keys.
