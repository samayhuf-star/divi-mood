import type { PaywallPlacement } from '../analytics';

/** Firebase event when the user taps the paywall close control. */
export const PAYWALL_DISMISSED_EVENT = 'paywall_dismissed';

/** Accessibility label for the top-corner close control (full-page paywalls). */
export const PAYWALL_CLOSE_LABEL = 'Close';

/** Apple HIG minimum touch target for the close control. */
export const PAYWALL_CLOSE_MIN_TOUCH_PT = 44;

/** Every surface that presents a full-page paywall must expose the close control. */
export const PAYWALL_ENTRY_PLACEMENTS: readonly PaywallPlacement[] = [
  'post_onboarding',
  'pro_feature',
  'cycle_milestone',
  'settings',
  'unknown',
] as const;

export function paywallDismissEventParams(placement: PaywallPlacement): { placement: PaywallPlacement } {
  return { placement };
}