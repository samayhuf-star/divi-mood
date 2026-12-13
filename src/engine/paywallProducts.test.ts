import { PRODUCT_ANNUAL, PRODUCT_MONTHLY, PRODUCT_WEEKLY } from './entitlement';
import { fallbackPaywallPlans, mergePaywallPlans } from './paywallProducts';

describe('paywallProducts', () => {
  it('returns four fallback plans synchronously with USD strings', () => {
    const plans = fallbackPaywallPlans();
    expect(plans).toHaveLength(4);
    expect(plans[0].id).toBe(PRODUCT_ANNUAL);
    expect(plans.find((p) => p.id === PRODUCT_WEEKLY)?.displayPrice).toMatch(/\$2\.99/);
    expect(plans.find((p) => p.id === PRODUCT_MONTHLY)?.displayPrice).toMatch(/\$4\.99/);
    expect(plans[0].displayPrice).toMatch(/\$29\.99/);
  });

  it('merges live prices in place without changing plan count', () => {
    const base = fallbackPaywallPlans();
    const live = base.map((p) => (
      p.id === PRODUCT_ANNUAL
        ? { ...p, displayPrice: '€32,99/year', currencyCode: 'EUR' }
        : p
    ));
    const merged = mergePaywallPlans(base, live);
    expect(merged).toHaveLength(4);
    expect(merged[0].displayPrice).toBe('€32,99/year');
    expect(merged[1].displayPrice).toBe(base[1].displayPrice);
  });
});