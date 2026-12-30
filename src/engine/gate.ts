import { shouldShowPastelOnboarding } from './onboardingFlow';
import { shouldShowPostOnboardingPaywall } from './entitlement';

export type AppRoute = 'loading' | 'onboarding' | 'paywall' | 'setup' | 'app';

/**
 * Post-onboarding route.
 * Pastel intro first, then an optional dismissible Divi Mood Pro paywall.
 * Core logging stays free — entitlement is never required to reach setup or Home.
 */
export function appRoute(input: {
  ready: boolean;
  entitlementReady: boolean;
  onboardingVersion?: number;
  onboarded: boolean;
  hasProfile: boolean;
  entitled: boolean;
  paywallSeenAfterOnboarding?: boolean;
}): AppRoute {
  if (!input.ready) return 'loading';
  if (shouldShowPastelOnboarding(input)) return 'onboarding';
  if (!input.entitlementReady) return 'loading';
  if (shouldShowPostOnboardingPaywall({
    entitled: input.entitled,
    paywallSeenAfterOnboarding: !!input.paywallSeenAfterOnboarding,
  })) return 'paywall';
  if (!input.onboarded || !input.hasProfile) return 'setup';
  return 'app';
}
