import { PASTEL_ONBOARDING_VERSION } from './onboardingFlow';
import { appRoute } from './gate';

const ready = { ready: true, entitlementReady: true, hasProfile: true };

describe('post-onboarding routing', () => {
  it('sends someone who has not finished the pastel intro to onboarding', () => {
    expect(appRoute({ ...ready, onboardingVersion: 0, onboarded: false, entitled: false })).toBe('onboarding');
    expect(appRoute({ ...ready, onboardingVersion: 0, onboarded: true, entitled: false, hasProfile: true })).toBe('onboarding');
    expect(appRoute({ ...ready, onboardingVersion: 0, onboarded: false, entitled: true })).toBe('onboarding');
  });

  it('locks an onboarded person without Divi Plus on the hard paywall', () => {
    expect(appRoute({
      ...ready,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      onboarded: true,
      entitled: false,
    })).toBe('paywall');
  });

  it('opens the main app when onboarding is done and Divi Plus is active', () => {
    expect(appRoute({
      ...ready,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      onboarded: true,
      entitled: true,
    })).toBe('app');
  });

  it('asks for a profile only after the intro and an active entitlement', () => {
    expect(appRoute({
      ready: true,
      entitlementReady: true,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      onboarded: false,
      hasProfile: false,
      entitled: true,
    })).toBe('setup');
    expect(appRoute({
      ready: true,
      entitlementReady: true,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      onboarded: false,
      hasProfile: false,
      entitled: false,
    })).toBe('paywall');
  });
});
