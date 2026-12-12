import { PASTEL_ONBOARDING_VERSION } from './onboardingFlow';
import { appRoute } from './gate';

const ready = { ready: true, entitlementReady: true, hasProfile: true };

describe('post-onboarding routing', () => {
  it('sends someone who has not finished the pastel intro to onboarding', () => {
    expect(appRoute({ ...ready, onboardingVersion: 0, onboarded: false, entitled: false })).toBe('onboarding');
    expect(appRoute({ ...ready, onboardingVersion: 0, onboarded: true, entitled: false, hasProfile: true })).toBe('onboarding');
    expect(appRoute({ ...ready, onboardingVersion: 0, onboarded: false, entitled: true })).toBe('onboarding');
  });

  it('shows a dismissible paywall after the intro when Divi Plus is not active yet', () => {
    expect(appRoute({
      ...ready,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      onboarded: true,
      entitled: false,
      paywallSeenAfterOnboarding: false,
    })).toBe('paywall');
  });

  it('lets free users into the app after dismissing the post-onboarding paywall', () => {
    expect(appRoute({
      ...ready,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      onboarded: true,
      entitled: false,
      paywallSeenAfterOnboarding: true,
    })).toBe('app');
  });

  it('opens the main app when onboarding is done and Divi Plus is active', () => {
    expect(appRoute({
      ...ready,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      onboarded: true,
      entitled: true,
    })).toBe('app');
  });

  it('asks for a profile after the intro without requiring Divi Plus', () => {
    expect(appRoute({
      ready: true,
      entitlementReady: true,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      onboarded: false,
      hasProfile: false,
      entitled: false,
      paywallSeenAfterOnboarding: true,
    })).toBe('setup');
    expect(appRoute({
      ready: true,
      entitlementReady: true,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      onboarded: false,
      hasProfile: false,
      entitled: true,
      paywallSeenAfterOnboarding: false,
    })).toBe('setup');
  });
});
