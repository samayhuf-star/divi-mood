import { Platform } from 'react-native';

export type PaywallPlacement =
  | 'post_onboarding'
  | 'pro_feature'
  | 'cycle_milestone'
  | 'settings'
  | 'remove_ads'
  | 'unknown';

type AnalyticsParams = Record<string, string | number | boolean | null | undefined>;

let started = false;

/**
 * Firebase Analytics via @react-native-firebase/analytics.
 * No-ops on web, when the native module is missing, or when GoogleService-Info.plist
 * / google-services.json have not been supplied yet.
 */
export function initAnalytics(): void {
  if (started || Platform.OS === 'web') return;
  started = true;
  void import('@react-native-firebase/analytics').catch(() => {});
}

async function log(name: string, params?: AnalyticsParams): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const mod = await import('@react-native-firebase/analytics');
    const analytics = mod.getAnalytics();
    const clean: Record<string, string | number> = {};
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v === undefined || v === null) continue;
        clean[k] = typeof v === 'boolean' ? (v ? 1 : 0) : v;
      }
    }
    mod.logEvent(analytics, name, Object.keys(clean).length ? clean : undefined);
  } catch {
    /* analytics is best-effort */
  }
}

export function trackOnboardingStart(): void {
  void log('onboarding_start');
}

/** Firebase event name `onboarding_step_N` where N is 1-based. */
export function trackOnboardingStep(stepIndex: number): void {
  const n = Math.max(1, Math.min(99, Math.round(stepIndex)));
  void log(`onboarding_step_${n}`);
}

export function trackOnboardingComplete(): void {
  void log('onboarding_complete');
}

export function trackPaywallShown(placement: PaywallPlacement, loadMs?: number): void {
  void log('paywall_shown', {
    placement,
    ...(loadMs !== undefined ? { load_ms: Math.round(loadMs) } : {}),
  });
}

export function trackPaywallDismissed(placement: PaywallPlacement): void {
  void log('paywall_dismissed', { placement });
}

export function trackPurchaseStarted(productId: string): void {
  void log('purchase_started', { product_id: productId });
}

export function trackPurchaseCompleted(productId: string): void {
  void log('purchase_completed', { product_id: productId });
}

export function trackPurchaseRestored(): void {
  void log('purchase_restored');
}

export function trackAdImpressionBanner(): void {
  void log('ad_impression_banner');
}

export function trackAdShownInterstitial(): void {
  void log('ad_shown_interstitial');
}

export function trackAdEvent(name: string): void {
  void log(name);
}
