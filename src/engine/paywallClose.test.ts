import type { PaywallPlacement } from '../analytics';
import {
  PAYWALL_CLOSE_LABEL,
  PAYWALL_CLOSE_MIN_TOUCH_PT,
  PAYWALL_DISMISSED_EVENT,
  PAYWALL_ENTRY_PLACEMENTS,
  paywallDismissEventParams,
} from './paywallClose';

describe('full-page paywall close control', () => {
  it('uses a Close label and at least a 44pt tap target', () => {
    expect(PAYWALL_CLOSE_LABEL).toBe('Close');
    expect(PAYWALL_CLOSE_MIN_TOUCH_PT).toBeGreaterThanOrEqual(44);
  });

  it('fires paywall_dismissed with placement for each entry point', () => {
    expect(PAYWALL_DISMISSED_EVENT).toBe('paywall_dismissed');
    const expected: PaywallPlacement[] = ['post_onboarding', 'pro_feature', 'cycle_milestone', 'settings', 'unknown'];
    expect([...PAYWALL_ENTRY_PLACEMENTS]).toEqual(expected);
    for (const placement of PAYWALL_ENTRY_PLACEMENTS) {
      expect(paywallDismissEventParams(placement)).toEqual({ placement });
    }
  });
});