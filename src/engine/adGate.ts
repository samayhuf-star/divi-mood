/**
 * Pure ad gating rules: Pro subscribers see zero ads; interstitials are
 * frequency-capped and skipped on the first session.
 */

/** Minimum gap between interstitial shows (3 minutes). */
export const INTERSTITIAL_MIN_INTERVAL_MS = 3 * 60 * 1000;

export interface InterstitialGateInput {
  /** Active Pro entitlement — subscribers never see ads. */
  entitled: boolean;
  /** True while the user is still in their first app session. */
  isFirstSession: boolean;
  /** Epoch ms of the last interstitial shown, or null if never. */
  lastInterstitialAt: number | null;
  /** Current time in epoch ms (injectable for tests). */
  now: number;
  /** Override for tests; defaults to INTERSTITIAL_MIN_INTERVAL_MS. */
  minIntervalMs?: number;
}

/** Free-tier users may see ads; Pro entitlement removes them immediately. */
export function shouldShowAds(entitled: boolean): boolean {
  return !entitled;
}

/**
 * Whether an interstitial may be shown at a natural break.
 * Caps at one per minInterval and never during the first session.
 */
export function canShowInterstitial(input: InterstitialGateInput): boolean {
  if (!shouldShowAds(input.entitled)) return false;
  if (input.isFirstSession) return false;
  const gap = input.minIntervalMs ?? INTERSTITIAL_MIN_INTERVAL_MS;
  if (input.lastInterstitialAt != null && input.now - input.lastInterstitialAt < gap) {
    return false;
  }
  return true;
}

/** True when a bottom banner should render on a main tab (Home / Calendar). */
export function shouldShowBanner(input: {
  entitled: boolean;
  tab: string;
  bannerTabs?: readonly string[];
}): boolean {
  if (!shouldShowAds(input.entitled)) return false;
  const tabs = input.bannerTabs ?? ['home', 'calendar'];
  return tabs.includes(input.tab);
}
