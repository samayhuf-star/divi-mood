import { PRODUCT_ANNUAL, PRODUCT_LIFETIME, PRODUCT_MONTHLY, PRODUCT_WEEKLY } from './entitlement';
import {
  billingPeriodLabel,
  catalogStatusFromLoad,
  freeTrialLabel,
  hasLiveStorePrice,
  livePaywallPlans,
  mapRawStoreProduct,
  mergePaywallPlans,
  shouldShowPurchasablePlans,
  withTrialEligibility,
  type PaywallPlan,
} from './paywallProducts';

function livePlan(id: string, displayPrice: string, extra: Partial<PaywallPlan> = {}): PaywallPlan {
  return {
    id,
    title: extra.title ?? id,
    description: extra.description ?? '',
    displayPrice,
    annual: id === PRODUCT_ANNUAL,
    lifetime: id === PRODUCT_LIFETIME,
    ...extra,
  };
}

describe('paywall catalog loading', () => {
  it('stays in loading until StoreKit returns', () => {
    expect(catalogStatusFromLoad({ loading: true, packages: [], unavailable: false })).toBe('loading');
    expect(shouldShowPurchasablePlans('loading')).toBe(false);
  });

  it('is unavailable when StoreKit returns nothing or an error', () => {
    expect(catalogStatusFromLoad({ loading: false, packages: [], unavailable: true })).toBe('unavailable');
    expect(catalogStatusFromLoad({ loading: false, packages: [], unavailable: false })).toBe('unavailable');
    expect(shouldShowPurchasablePlans('unavailable')).toBe(false);
  });

  it('is ready only when live priced Pro products arrive', () => {
    const packages = livePaywallPlans([
      livePlan(PRODUCT_ANNUAL, '€32,99'),
      livePlan(PRODUCT_MONTHLY, '€5,49'),
      livePlan(PRODUCT_WEEKLY, '€3,49'),
      livePlan(PRODUCT_LIFETIME, '€44,99'),
    ]);
    expect(packages).toHaveLength(4);
    expect(packages.map((p) => p.id)).toEqual([
      PRODUCT_ANNUAL,
      PRODUCT_MONTHLY,
      PRODUCT_WEEKLY,
      PRODUCT_LIFETIME,
    ]);
    expect(catalogStatusFromLoad({ loading: false, packages, unavailable: false })).toBe('ready');
    expect(shouldShowPurchasablePlans('ready')).toBe(true);
  });

  it('retry can move from unavailable back to ready after a successful reload', () => {
    expect(catalogStatusFromLoad({ loading: false, packages: [], unavailable: true })).toBe('unavailable');
    expect(catalogStatusFromLoad({ loading: true, packages: [], unavailable: true })).toBe('loading');
    const packages = [livePlan(PRODUCT_LIFETIME, '$39.99')];
    expect(catalogStatusFromLoad({ loading: false, packages, unavailable: false })).toBe('ready');
  });

  it('drops products that have no live StoreKit price so hardcoded USD cannot appear', () => {
    expect(hasLiveStorePrice({ id: PRODUCT_LIFETIME, displayPrice: '' })).toBe(false);
    expect(hasLiveStorePrice({ id: PRODUCT_LIFETIME, displayPrice: '   ' })).toBe(false);
    expect(hasLiveStorePrice({ id: 'com.other.sku', displayPrice: '$1.00' })).toBe(false);
    expect(livePaywallPlans([
      livePlan(PRODUCT_LIFETIME, ''),
      livePlan(PRODUCT_ANNUAL, '$29.99'),
    ]).map((p) => p.id)).toEqual([PRODUCT_ANNUAL]);
  });

  it('maps StoreKit products and merges live prices in place', () => {
    const mapped = mapRawStoreProduct({
      id: PRODUCT_LIFETIME,
      title: 'Divi Mood Pro Lifetime',
      description: 'Pay once',
      displayPrice: '£39.99',
      currency: 'GBP',
    });
    expect(mapped.lifetime).toBe(true);
    expect(mapped.displayPrice).toBe('£39.99');
    const merged = mergePaywallPlans(
      [livePlan(PRODUCT_ANNUAL, '…'), livePlan(PRODUCT_MONTHLY, '…')],
      [livePlan(PRODUCT_ANNUAL, '€32,99', { currencyCode: 'EUR' })],
    );
    expect(merged[0].displayPrice).toBe('€32,99');
    expect(merged[1].displayPrice).toBe('…');
  });
});

describe('offers come from the store', () => {
  const trial = { type: 'introductory', paymentMode: 'free-trial', period: { unit: 'week', value: 1 }, periodCount: 1 };

  it('shows a trial only when StoreKit returns a free-trial offer', () => {
    expect(freeTrialLabel([trial])).toBe('7-day free trial');
    expect(freeTrialLabel([{ ...trial, period: { unit: 'day', value: 3 } }])).toBe('3-day free trial');
    expect(freeTrialLabel([{ ...trial, paymentMode: 'pay-up-front' }])).toBeUndefined();
    expect(freeTrialLabel([{ ...trial, type: 'promotional' }])).toBeUndefined();
    expect(freeTrialLabel([])).toBeUndefined();
    expect(freeTrialLabel(null)).toBeUndefined();
  });

  it('shows how often each plan bills', () => {
    expect(billingPeriodLabel('week', '1')).toBe('per week');
    expect(billingPeriodLabel('day', '7')).toBe('per week');
    expect(billingPeriodLabel('month', '3')).toBe('per 3 months');
    expect(billingPeriodLabel('empty', '0')).toBeUndefined();
  });

  it('hides the trial from an Apple ID that already used it', () => {
    const plan = livePlan(PRODUCT_ANNUAL, '$29.99', { introductoryOffer: '7-day free trial', subscriptionGroupId: 'g' });
    expect(withTrialEligibility([plan], { g: true })[0].introductoryOffer).toBe('7-day free trial');
    expect(withTrialEligibility([plan], { g: false })[0].introductoryOffer).toBeUndefined();
    expect(withTrialEligibility([plan], {})[0].introductoryOffer).toBeUndefined();
  });
});
