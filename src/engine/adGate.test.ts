import {
  INTERSTITIAL_MIN_INTERVAL_MS,
  canShowInterstitial,
  shouldShowAds,
  shouldShowBanner,
} from './adGate';

describe('shouldShowAds', () => {
  it('shows ads only when the user is not entitled', () => {
    expect(shouldShowAds(false)).toBe(true);
    expect(shouldShowAds(true)).toBe(false);
  });
});

describe('shouldShowBanner', () => {
  it('hides banners for Pro users on every tab', () => {
    expect(shouldShowBanner({ entitled: true, tab: 'home' })).toBe(false);
    expect(shouldShowBanner({ entitled: true, tab: 'calendar' })).toBe(false);
  });

  it('shows banners on Home and Calendar for free users', () => {
    expect(shouldShowBanner({ entitled: false, tab: 'home' })).toBe(true);
    expect(shouldShowBanner({ entitled: false, tab: 'calendar' })).toBe(true);
    expect(shouldShowBanner({ entitled: false, tab: 'journal' })).toBe(false);
    expect(shouldShowBanner({ entitled: false, tab: 'settings' })).toBe(false);
  });
});

describe('canShowInterstitial', () => {
  const base = {
    entitled: false,
    isFirstSession: false,
    lastInterstitialAt: null as number | null,
    now: 1_000_000,
  };

  it('never shows when entitled (Pro)', () => {
    expect(canShowInterstitial({ ...base, entitled: true })).toBe(false);
  });

  it('never shows during the first session', () => {
    expect(canShowInterstitial({ ...base, isFirstSession: true })).toBe(false);
  });

  it('shows when free, not first session, and never shown before', () => {
    expect(canShowInterstitial(base)).toBe(true);
  });

  it('enforces the 3-minute frequency cap', () => {
    const last = base.now - INTERSTITIAL_MIN_INTERVAL_MS + 1;
    expect(canShowInterstitial({ ...base, lastInterstitialAt: last })).toBe(false);
    expect(
      canShowInterstitial({
        ...base,
        lastInterstitialAt: base.now - INTERSTITIAL_MIN_INTERVAL_MS,
      }),
    ).toBe(true);
  });
});
