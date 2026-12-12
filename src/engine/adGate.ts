/**
 * Pure ad gating rules: Pro subscribers see zero ads. Full-screen ads the user
 * did not opt into (interstitial, app-open) share one frequency cap and are
 * never shown during onboarding or right after a paywall / purchase prompt.
 * Rewarded ads are opt-in only and are not counted against the cap.
 */

/** Minimum gap between full-screen ad shows (3 minutes). */
export const FULLSCREEN_MIN_INTERVAL_MS = 3 * 60 * 1000;
/** Legacy alias kept for older imports/tests. */
export const INTERSTITIAL_MIN_INTERVAL_MS = FULLSCREEN_MIN_INTERVAL_MS;
/** Maximum full-screen ads per app session. */
export const FULLSCREEN_MAX_PER_SESSION = 3;
/** Quiet period after a paywall or purchase prompt closes. */
export const POST_PAYWALL_QUIET_MS = 60 * 1000;
/** How long a rewarded unlock lasts (24 hours). */
export const REWARD_UNLOCK_MS = 24 * 60 * 60 * 1000;

export interface AdCaps {
  fullscreenMinIntervalMs: number;
  fullscreenMaxPerSession: number;
  postPaywallQuietMs: number;
  rewardUnlockMs: number;
}

export const DEFAULT_AD_CAPS: AdCaps = {
  fullscreenMinIntervalMs: FULLSCREEN_MIN_INTERVAL_MS,
  fullscreenMaxPerSession: FULLSCREEN_MAX_PER_SESSION,
  postPaywallQuietMs: POST_PAYWALL_QUIET_MS,
  rewardUnlockMs: REWARD_UNLOCK_MS,
};

/** Free-tier users may see ads; Pro entitlement removes them immediately. */
export function shouldShowAds(entitled: boolean): boolean {
  return !entitled;
}

export interface FullscreenGateInput {
  /** Active Pro entitlement — subscribers never see ads. */
  entitled: boolean;
  /** True while onboarding, setup or the post-onboarding paywall is showing. */
  onboarding: boolean;
  /** True while a paywall / purchase prompt is on screen. */
  paywallVisible: boolean;
  /** Epoch ms when a paywall / purchase prompt was last closed, or null. */
  lastPaywallClosedAt: number | null;
  /** Epoch ms of the last full-screen ad shown this session, or null. */
  lastFullscreenAt: number | null;
  /** Full-screen ads already shown this session. */
  shownThisSession: number;
  /** Current time in epoch ms. */
  now: number;
  caps?: Partial<AdCaps>;
}

/** Shared cap for interstitial and app-open ads. */
export function canShowFullscreenAd(input: FullscreenGateInput): boolean {
  if (!shouldShowAds(input.entitled)) return false;
  if (input.onboarding) return false;
  if (input.paywallVisible) return false;
  const caps = { ...DEFAULT_AD_CAPS, ...(input.caps ?? {}) };
  if (input.lastPaywallClosedAt != null && input.now - input.lastPaywallClosedAt < caps.postPaywallQuietMs) {
    return false;
  }
  if (input.shownThisSession >= caps.fullscreenMaxPerSession) return false;
  if (input.lastFullscreenAt != null && input.now - input.lastFullscreenAt < caps.fullscreenMinIntervalMs) {
    return false;
  }
  return true;
}

export interface InterstitialGateInput {
  entitled: boolean;
  /** True while the user is still in their first app session. */
  isFirstSession: boolean;
  lastInterstitialAt: number | null;
  now: number;
  minIntervalMs?: number;
  onboarding?: boolean;
  paywallVisible?: boolean;
  lastPaywallClosedAt?: number | null;
  shownThisSession?: number;
  caps?: Partial<AdCaps>;
}

/**
 * Whether an interstitial may be shown at a natural break (e.g. after saving a
 * mood). Never during the first session; otherwise the shared full-screen cap.
 */
export function canShowInterstitial(input: InterstitialGateInput): boolean {
  if (input.isFirstSession) return false;
  return canShowFullscreenAd({
    entitled: input.entitled,
    onboarding: input.onboarding ?? false,
    paywallVisible: input.paywallVisible ?? false,
    lastPaywallClosedAt: input.lastPaywallClosedAt ?? null,
    lastFullscreenAt: input.lastInterstitialAt,
    shownThisSession: input.shownThisSession ?? 0,
    now: input.now,
    caps: { ...(input.caps ?? {}), ...(input.minIntervalMs != null ? { fullscreenMinIntervalMs: input.minIntervalMs } : {}) },
  });
}

export interface AppOpenGateInput extends Omit<FullscreenGateInput, 'onboarding'> {
  onboarding: boolean;
  /** True on the very first launch after install. */
  isFirstLaunch: boolean;
  /** True while the app lock screen is showing. */
  locked?: boolean;
}

/** App-open ads: never on the first launch, never over the lock screen, shared cap otherwise. */
export function canShowAppOpen(input: AppOpenGateInput): boolean {
  if (input.isFirstLaunch) return false;
  if (input.locked) return false;
  return canShowFullscreenAd(input);
}

/** Rewarded ads are opt-in: allowed for free users outside onboarding and paywalls. */
export function canOfferRewarded(input: { entitled: boolean; onboarding: boolean; paywallVisible: boolean }): boolean {
  return shouldShowAds(input.entitled) && !input.onboarding && !input.paywallVisible;
}

/** True while a rewarded unlock is still valid. */
export function isRewardUnlockActive(unlockedUntil: number | null, now: number): boolean {
  return unlockedUntil != null && now < unlockedUntil;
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

/** True when the native ad card may render in the Journal "Earlier days" list. */
export function shouldShowNative(input: { entitled: boolean; historyCount: number }): boolean {
  return shouldShowAds(input.entitled) && input.historyCount > 0;
}
