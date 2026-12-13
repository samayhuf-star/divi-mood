import { getPaywallPlansSync } from './purchasesCache';
import { PRODUCT_ANNUAL } from './engine/entitlement';

describe('purchasesCache sync read', () => {
  it('exposes plans on first read without awaiting StoreKit', () => {
    const { plans, source } = getPaywallPlansSync();
    expect(plans.length).toBeGreaterThanOrEqual(4);
    expect(plans[0].id).toBe(PRODUCT_ANNUAL);
    expect(source === 'fallback' || source === 'cache').toBe(true);
  });
});