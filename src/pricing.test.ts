import { freeTrialLabel, purchaseLabel, renewalDisclosure, resolvePlans, type OfferPackage } from './pricing';

const pkg = (identifier: string, packageType: string, priceString: string, productId = identifier, intro: OfferPackage['product']['introPrice'] = null): OfferPackage => ({
  identifier,
  packageType,
  product: { identifier: productId, priceString, introPrice: intro },
});

const trial = { price: 0, periodUnit: 'DAY', periodNumberOfUnits: 7 };

describe('freeTrialLabel', () => {
  it('describes a 7-day free intro as a 7-day free trial', () => {
    expect(freeTrialLabel(trial)).toBe('7-day free trial');
  });
  it('uses the store length when the free intro is not 7 days', () => {
    expect(freeTrialLabel({ price: 0, periodUnit: 'DAY', periodNumberOfUnits: 3 })).toBe('3-day free trial');
  });
  it('does not call a paid intro a free trial', () => {
    expect(freeTrialLabel({ price: 0.99, periodUnit: 'DAY', periodNumberOfUnits: 7 })).toBeNull();
    expect(freeTrialLabel(null)).toBeNull();
  });
});

describe('resolvePlans', () => {
  it('shows the four fallback prices and a 7-day trial on subscriptions when the store is empty', () => {
    const rows = resolvePlans([]);
    expect(rows.map((r) => r.plan.id)).toEqual(['weekly', 'monthly', 'yearly', 'lifetime']);
    expect(rows.map((r) => r.plan.priceString)).toEqual(['$2.99', '$5.99', '$29.99', '$39.99']);
    expect(rows.map((r) => r.plan.trialText)).toEqual(['7-day free trial', '7-day free trial', '7-day free trial', null]);
    expect(rows.every((r) => r.pkg === null && r.plan.usingFallback)).toBe(true);
    expect(rows[3].plan.detail).toBe('One-time purchase. Does not auto-renew.');
  });

  it('replaces fallbacks with localized store prices and the store trial', () => {
    const weekly = pkg('$rc_weekly', 'WEEKLY', '€2.99', 'divi_plus_weekly', trial);
    const monthly = pkg('$rc_monthly', 'MONTHLY', '€5.99', 'divi_plus_monthly', trial);
    const yearly = pkg('$rc_annual', 'ANNUAL', '€29.99', 'divi_plus_yearly', trial);
    const lifetime = pkg('$rc_lifetime', 'LIFETIME', '€39.99', 'divi_plus_lifetime');
    const rows = resolvePlans([weekly, monthly, yearly, lifetime]);
    expect(rows.map((r) => r.plan.priceString)).toEqual(['€2.99', '€5.99', '€29.99', '€39.99']);
    expect(rows.map((r) => r.plan.usingFallback)).toEqual([false, false, false, false]);
    expect(rows.map((r) => r.pkg)).toEqual([weekly, monthly, yearly, lifetime]);
    expect(rows[0].plan.detail).toBe('7-day free trial, then auto-renews');
  });

  it('does not claim a free trial when the store product has none', () => {
    const [weekly] = resolvePlans([pkg('$rc_weekly', 'WEEKLY', '$2.99', 'divi_plus_weekly')]);
    expect(weekly.plan.trialText).toBeNull();
    expect(weekly.plan.detail).toBe('Auto-renews until you cancel');
    expect(purchaseLabel(weekly.plan)).toBe('Subscribe — $2.99/week');
  });

  it('maps a lifetime product that lives on another offering by its id', () => {
    const lifetime = pkg('custom', 'CUSTOM', '£39.99', 'divi_plus_lifetime');
    const rows = resolvePlans([], [lifetime]);
    expect(rows[3].pkg).toBe(lifetime);
    expect(rows[3].plan.priceString).toBe('£39.99');
    expect(rows[0].pkg).toBeNull();
  });

  it('does not treat an add-on monthly package as Divi Plus', () => {
    const addon = pkg('people_2', 'MONTHLY', '$1.99', 'people_2_monthly');
    const rows = resolvePlans([], [addon]);
    expect(rows[1].pkg).toBeNull();
    expect(rows[1].plan.priceString).toBe('$5.99');
  });
});

describe('purchase copy', () => {
  const rows = resolvePlans([
    pkg('$rc_weekly', 'WEEKLY', '$2.99', 'divi_plus_weekly', trial),
    pkg('$rc_lifetime', 'LIFETIME', '$39.99', 'divi_plus_lifetime'),
  ]);
  const weekly = rows[0].plan;
  const lifetime = rows[3].plan;

  it('names the 7-day trial on the purchase button and in the auto-renewal disclosure', () => {
    expect(purchaseLabel(weekly)).toBe('Start 7-day free trial');
    const text = renewalDisclosure(weekly);
    expect(text).toContain('Divi Plus Weekly');
    expect(text).toContain('7-day free trial');
    expect(text).toContain('$2.99 per week');
    expect(text).toContain('Subscription length: 1 week.');
    expect(text).toContain('renews automatically');
    expect(text).toContain('at least 24 hours');
    expect(text).toContain('Apple ID');
  });

  it('describes lifetime as a one-time purchase with no trial and no renewal', () => {
    expect(purchaseLabel(lifetime)).toBe('Buy lifetime — $39.99');
    const text = renewalDisclosure(lifetime);
    expect(text).toContain('one-time purchase of $39.99');
    expect(text).toContain('does not auto-renew');
    expect(text).toContain('does not include a free trial');
    expect(text).not.toContain('7-day');
  });
});
