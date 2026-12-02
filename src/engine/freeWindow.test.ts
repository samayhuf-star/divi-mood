import { FREE_DAYS, freeDaysLeft, freeState, isFreeTab } from './freeWindow';
import { appRoute, gatePaywallClosable } from './gate';
import { PASTEL_ONBOARDING_VERSION } from './onboardingFlow';

const DAY = 24 * 60 * 60 * 1000;
const base = { ready: true, entitlementReady: true, onboardingVersion: PASTEL_ONBOARDING_VERSION, onboarded: true, hasProfile: true, entitled: false };

describe('3-day free mode', () => {
  it('tracks the window', () => {
    expect(FREE_DAYS).toBe(3);
    expect(freeState(undefined, 0)).toBe('loading');
    expect(freeState(null, 0)).toBe('none');
    expect(freeState(0, 2 * DAY)).toBe('active');
    expect(freeState(0, 3 * DAY)).toBe('over');
    expect(freeDaysLeft(0, DAY / 2)).toBe(3);
    expect(freeDaysLeft(0, 2.5 * DAY)).toBe(1);
    expect(freeDaysLeft(0, 4 * DAY)).toBe(0);
  });

  it('routes free users', () => {
    expect(appRoute({ ...base, free: 'none' })).toBe('paywall');
    expect(appRoute({ ...base, free: 'active' })).toBe('app');
    expect(appRoute({ ...base, free: 'over' })).toBe('paywall');
    expect(appRoute({ ...base, free: 'loading' })).toBe('loading');
    expect(appRoute({ ...base, entitled: true, free: 'over' })).toBe('app');
    expect(appRoute({ ...base, onboarded: false, hasProfile: false, free: 'active' })).toBe('setup');
  });

  it('only the first paywall can be closed, and only the free tabs open', () => {
    expect(gatePaywallClosable('none')).toBe(true);
    expect(gatePaywallClosable('over')).toBe(false);
    expect(['home', 'calendar', 'journal', 'partner', 'settings'].filter(isFreeTab)).toEqual(['home', 'calendar', 'settings']);
  });
});
