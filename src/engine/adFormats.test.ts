
import {
  canOfferRewarded,
  canShowAppOpen,
  canShowFullscreenAd,
  isRewardUnlockActive,
  shouldShowNative,
} from './adGate';

const NOW = 10_000_000;
const fs = {
  entitled: false,
  onboarding: false,
  paywallVisible: false,
  lastPaywallClosedAt: null as number | null,
  lastFullscreenAt: null as number | null,
  shownThisSession: 0,
  now: NOW,
};

describe('canShowFullscreenAd (shared interstitial + app-open cap)', () => {
  it('allows a free user in the main app', () => {
    expect(canShowFullscreenAd(fs)).toBe(true);
  });
  it('blocks Pro users', () => {
    expect(canShowFullscreenAd({ ...fs, entitled: true })).toBe(false);
  });
  it('blocks during onboarding', () => {
    expect(canShowFullscreenAd({ ...fs, onboarding: true })).toBe(false);
  });
  it('blocks while a paywall is visible and for 60s after it closes', () => {
    expect(canShowFullscreenAd({ ...fs, paywallVisible: true })).toBe(false);
    expect(canShowFullscreenAd({ ...fs, lastPaywallClosedAt: NOW - 30_000 })).toBe(false);
    expect(canShowFullscreenAd({ ...fs, lastPaywallClosedAt: NOW - 60_000 })).toBe(true);
  });
  it('enforces one every 3 minutes', () => {
    expect(canShowFullscreenAd({ ...fs, lastFullscreenAt: NOW - 179_000, shownThisSession: 1 })).toBe(false);
    expect(canShowFullscreenAd({ ...fs, lastFullscreenAt: NOW - 180_000, shownThisSession: 1 })).toBe(true);
  });
  it('enforces 3 per session', () => {
    expect(canShowFullscreenAd({ ...fs, lastFullscreenAt: NOW - 600_000, shownThisSession: 3 })).toBe(false);
  });
  it('honours remote-config cap overrides', () => {
    expect(canShowFullscreenAd({ ...fs, shownThisSession: 3, lastFullscreenAt: NOW - 600_000, caps: { fullscreenMaxPerSession: 5 } })).toBe(true);
    expect(canShowFullscreenAd({ ...fs, lastFullscreenAt: NOW - 200_000, shownThisSession: 1, caps: { fullscreenMinIntervalMs: 300_000 } })).toBe(false);
  });
});

describe('canShowAppOpen', () => {
  const ao = { ...fs, isFirstLaunch: false };
  it('never shows on the first launch', () => {
    expect(canShowAppOpen({ ...ao, isFirstLaunch: true })).toBe(false);
  });
  it('does not show over the lock screen', () => {
    expect(canShowAppOpen({ ...ao, locked: true })).toBe(false);
  });
  it('shows on later launches when the shared cap allows', () => {
    expect(canShowAppOpen(ao)).toBe(true);
    expect(canShowAppOpen({ ...ao, shownThisSession: 3 })).toBe(false);
  });
});

describe('rewarded and native', () => {
  it('offers rewarded only to free users outside onboarding/paywall', () => {
    expect(canOfferRewarded({ entitled: false, onboarding: false, paywallVisible: false })).toBe(true);
    expect(canOfferRewarded({ entitled: true, onboarding: false, paywallVisible: false })).toBe(false);
    expect(canOfferRewarded({ entitled: false, onboarding: true, paywallVisible: false })).toBe(false);
    expect(canOfferRewarded({ entitled: false, onboarding: false, paywallVisible: true })).toBe(false);
  });
  it('reward unlock expires', () => {
    expect(isRewardUnlockActive(NOW + 1, NOW)).toBe(true);
    expect(isRewardUnlockActive(NOW, NOW)).toBe(false);
    expect(isRewardUnlockActive(null, NOW)).toBe(false);
  });
  it('native ad only for free users with history', () => {
    expect(shouldShowNative({ entitled: false, historyCount: 2 })).toBe(true);
    expect(shouldShowNative({ entitled: true, historyCount: 2 })).toBe(false);
    expect(shouldShowNative({ entitled: false, historyCount: 0 })).toBe(false);
  });
});
