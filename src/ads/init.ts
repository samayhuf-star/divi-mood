import { AppState, Platform } from 'react-native';
import { withTimeout } from '../engine/withTimeout';

let started = false;
let ready = false;
let settled = false;
let nonPersonalized = true;
const waiters: ((ok: boolean) => void)[] = [];

function notifyReady(ok: boolean): void {
  ready = ok;
  settled = true;
  while (waiters.length) waiters.shift()?.(ok);
}

/** Whether Mobile Ads finished consent + initialize and may load creatives. */
export function areAdsReady(): boolean {
  return ready;
}

export function waitForAdsReady(): Promise<boolean> {
  if (settled) return Promise.resolve(ready);
  if (Platform.OS === 'web') return Promise.resolve(false);
  return new Promise((resolve) => waiters.push(resolve));
}

/** Prefer non-personalized inventory when ATT/UMP consent is denied. */
export function preferNonPersonalizedAds(): boolean {
  return nonPersonalized;
}

/** iOS drops the App Tracking prompt without showing it unless the app is active. */
function whenActive(): Promise<void> {
  if (AppState.currentState === 'active') return Promise.resolve();
  return new Promise((resolve) => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') { sub.remove(); resolve(); }
    });
  });
}

/** True where the law requires a way to change ad consent later. */
export async function adPrivacyOptionsRequired(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus: Status } = await import('react-native-google-mobile-ads');
    return (await AdsConsent.getConsentInfo()).privacyOptionsRequirementStatus === Status.REQUIRED;
  } catch {
    return false;
  }
}

export async function showAdPrivacyOptions(): Promise<void> {
  try {
    const { AdsConsent } = await import('react-native-google-mobile-ads');
    await AdsConsent.showPrivacyOptionsForm();
  } catch { /* form unavailable */ }
}

/**
 * Gather UMP consent, request App Tracking Transparency on iOS, then
 * initialize the Google Mobile Ads SDK. Safe to call once from app start.
 * No-ops on web / when the native module is missing.
 */
export function initAds(): void {
  if (started || Platform.OS === 'web') return;
  started = true;
  void (async () => {
    try {
      const ads = await import('react-native-google-mobile-ads');
      const { AdsConsent } = ads;
      const mobileAds = ads.default;

      try {
        // A slow consent server must not stop the App Tracking prompt from appearing.
        const info = await withTimeout(AdsConsent.requestInfoUpdate().catch(() => null), 8000, null);
        if (info) await AdsConsent.loadAndShowConsentFormIfRequired();
      } catch {
        /* the consent check below decides whether ads may load */
      }

      let attGranted = Platform.OS !== 'ios';
      if (Platform.OS === 'ios') {
        try {
          const tracking = await import('expo-tracking-transparency');
          await whenActive();
          const { status } = await tracking.requestTrackingPermissionsAsync();
          attGranted = status === 'granted';
        } catch {
          attGranted = false;
        }
      }

      let personalizedOk = attGranted;
      try {
        const choices = await AdsConsent.getUserChoices();
        if (choices.selectPersonalisedAds === false) personalizedOk = false;
      } catch {
        /* if UMP choices unavailable, fall back to ATT alone */
      }
      nonPersonalized = !personalizedOk;

      // Where consent is required and was not given, request no ads at all.
      const consent = await AdsConsent.getConsentInfo();
      if (!consent.canRequestAds && consent.status === ads.AdsConsentStatus.REQUIRED) {
        notifyReady(false);
        return;
      }

      await mobileAds().setRequestConfiguration({
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
      });
      await mobileAds().initialize();
      notifyReady(true);
    } catch {
      notifyReady(false);
    }
  })();
}
