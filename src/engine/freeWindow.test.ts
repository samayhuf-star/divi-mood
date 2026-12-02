import { freeState, isFreeTab } from './freeWindow';
import { appRoute } from './gate';
import { PASTEL_ONBOARDING_VERSION } from './onboardingFlow';

const base = { ready: true, entitlementReady: true, onboardingVersion: PASTEL_ONBOARDING_VERSION, onboarded: true, hasProfile: true, entitled: false };

describe('free mode (approved 2 Dec 2026)', () => {
  it('has no time limit once the paywall is closed', () => {
    expect(freeState(undefined)).toBe('loading');
    expect(freeState(null)).toBe('none');
    expect(freeState(0)).toBe('active');
    expect(freeState(Date.now() - 365 * 24 * 60 * 60 * 1000)).toBe('active');
  });

  it('routes free users', () => {
    expect(appRoute({ ...base, free: 'none' })).toBe('paywall');
    expect(appRoute({ ...base, free: 'active' })).toBe('app');
    expect(appRoute({ ...base, free: 'loading' })).toBe('loading');
    expect(appRoute({ ...base, entitled: true, free: 'none' })).toBe('app');
    expect(appRoute({ ...base, onboarded: false, hasProfile: false, free: 'active' })).toBe('setup');
  });

  it('keeps Home, Calendar, Journal and Settings open; Partner opens the paywall', () => {
    expect(['home', 'calendar', 'journal', 'partner', 'settings'].filter(isFreeTab)).toEqual(['home', 'calendar', 'journal', 'settings']);
  });
});
