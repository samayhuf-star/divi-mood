import { shouldShowPastelOnboarding } from './onboardingFlow';

export type AppRoute = 'loading' | 'onboarding' | 'paywall' | 'setup' | 'app';

/**
 * Post-onboarding route.
 * The pastel intro (version 2) always comes first.
 * After that, Divi Plus is required before Home. There is no free bypass.
 * A new install still sets up a profile after the paywall, without clearing logs.
 */
export function appRoute(input: {
  ready: boolean;
  entitlementReady: boolean;
  onboardingVersion?: number;
  onboarded: boolean;
  hasProfile: boolean;
  entitled: boolean;
}): AppRoute {
  if (!input.ready) return 'loading';
  if (shouldShowPastelOnboarding(input)) return 'onboarding';
  if (!input.entitlementReady) return 'loading';
  if (!input.entitled) return 'paywall';
  if (!input.onboarded || !input.hasProfile) return 'setup';
  return 'app';
}
