import { shouldShowPastelOnboarding } from './onboardingFlow';
import type { FreeState } from './freeWindow';

export type AppRoute = 'loading' | 'onboarding' | 'paywall' | 'setup' | 'app';

/**
 * Post-onboarding route.
 * The pastel intro (version 2) always comes first.
 * Without Divi Plus the paywall shows next. Closing it (after 3 seconds) starts 3 days of
 * free mode (one person, daily mood, cycle calendar). After those 3 days the paywall stays.
 * A new install still sets up a profile after the paywall, without clearing logs.
 */
export function appRoute(input: {
  ready: boolean;
  entitlementReady: boolean;
  onboardingVersion?: number;
  onboarded: boolean;
  hasProfile: boolean;
  entitled: boolean;
  /** Free-mode window. Older callers without it are treated as never started. */
  free?: FreeState;
}): AppRoute {
  if (!input.ready) return 'loading';
  if (shouldShowPastelOnboarding(input)) return 'onboarding';
  if (!input.entitlementReady) return 'loading';
  if (!input.entitled) {
    const free = input.free ?? 'none';
    if (free === 'loading') return 'loading';
    if (free !== 'active') return 'paywall';
  }
  if (!input.onboarded || !input.hasProfile) return 'setup';
  return 'app';
}

/** The gate paywall can be closed only before free mode has been used. */
export const gatePaywallClosable = (free: FreeState) => free === 'none';
