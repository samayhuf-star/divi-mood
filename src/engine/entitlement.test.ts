import {
  FREE_PERSON_SLOTS,
  PAYWALL_AFTER_CYCLES,
  PRODUCT_ANNUAL,
  PRODUCT_LIFETIME,
  PRODUCT_MONTHLY,
  PRODUCT_WEEKLY,
  PRO_PERSON_SLOTS,
  canUseProFeature,
  hasProEntitlement,
  isAnnualProduct,
  isLifetimeProduct,
  isProProductId,
  personSlots,
  shouldShowCycleMilestonePaywall,
  shouldShowPostOnboardingPaywall,
  sortProProducts,
} from './entitlement';

describe('pro product ids', () => {
  it('recognizes all Divi Mood Pro StoreKit product ids', () => {
    expect(isProProductId(PRODUCT_ANNUAL)).toBe(true);
    expect(isProProductId(PRODUCT_MONTHLY)).toBe(true);
    expect(isProProductId(PRODUCT_WEEKLY)).toBe(true);
    expect(isProProductId(PRODUCT_LIFETIME)).toBe(true);
    expect(isProProductId('com.other.product')).toBe(false);
    expect(isAnnualProduct(PRODUCT_ANNUAL)).toBe(true);
    expect(isAnnualProduct(PRODUCT_MONTHLY)).toBe(false);
    expect(isLifetimeProduct(PRODUCT_LIFETIME)).toBe(true);
  });
});

describe('hasProEntitlement', () => {
  it('is false with no purchases', () => {
    expect(hasProEntitlement([])).toBe(false);
  });

  it('is true when any Pro sku is active', () => {
    expect(hasProEntitlement([PRODUCT_ANNUAL])).toBe(true);
    expect(hasProEntitlement([PRODUCT_MONTHLY])).toBe(true);
    expect(hasProEntitlement([PRODUCT_WEEKLY])).toBe(true);
    expect(hasProEntitlement([PRODUCT_LIFETIME])).toBe(true);
    expect(hasProEntitlement(['noise', PRODUCT_MONTHLY])).toBe(true);
  });

  it('ignores unrelated product ids', () => {
    expect(hasProEntitlement(['com.samay.wifeymood.people_2', 'other_app_yearly'])).toBe(false);
  });

  it('keeps Pro for people who bought Divi Plus in an older version, without selling it', () => {
    expect(hasProEntitlement(['divi_plus_yearly'])).toBe(true);
    expect(hasProEntitlement(['divi_plus_lifetime'])).toBe(true);
    expect(isProProductId('divi_plus_yearly')).toBe(false);
  });
});

describe('personSlots', () => {
  it('gives one free slot and more with Pro', () => {
    expect(personSlots(false)).toBe(FREE_PERSON_SLOTS);
    expect(personSlots(true)).toBe(PRO_PERSON_SLOTS);
  });
});

describe('canUseProFeature', () => {
  it('locks insights, history, custom reminders, themes, export, and extra people', () => {
    for (const feature of [
      'insights',
      'predictionsHistory',
      'customReminders',
      'themes',
      'csvExport',
      'extraPeople',
    ] as const) {
      expect(canUseProFeature(false, feature)).toBe(false);
      expect(canUseProFeature(true, feature)).toBe(true);
    }
  });
});

describe('sortProProducts', () => {
  it('puts annual ahead of monthly, weekly, then lifetime', () => {
    const sorted = sortProProducts([
      { id: PRODUCT_LIFETIME },
      { id: PRODUCT_WEEKLY },
      { id: PRODUCT_MONTHLY },
      { id: PRODUCT_ANNUAL },
    ]);
    expect(sorted.map((p) => p.id)).toEqual([
      PRODUCT_ANNUAL,
      PRODUCT_MONTHLY,
      PRODUCT_WEEKLY,
      PRODUCT_LIFETIME,
    ]);
  });
});

describe('paywall timing', () => {
  it('shows a dismissible paywall after onboarding until seen or entitled', () => {
    expect(shouldShowPostOnboardingPaywall({ entitled: false, paywallSeenAfterOnboarding: false })).toBe(true);
    expect(shouldShowPostOnboardingPaywall({ entitled: false, paywallSeenAfterOnboarding: true })).toBe(false);
    expect(shouldShowPostOnboardingPaywall({ entitled: true, paywallSeenAfterOnboarding: false })).toBe(false);
  });

  it('offers Pro after a few logged cycles once', () => {
    expect(shouldShowCycleMilestonePaywall({
      entitled: false,
      cycleCount: PAYWALL_AFTER_CYCLES,
      cyclePaywallShown: false,
    })).toBe(true);
    expect(shouldShowCycleMilestonePaywall({
      entitled: false,
      cycleCount: PAYWALL_AFTER_CYCLES - 1,
      cyclePaywallShown: false,
    })).toBe(false);
    expect(shouldShowCycleMilestonePaywall({
      entitled: false,
      cycleCount: PAYWALL_AFTER_CYCLES,
      cyclePaywallShown: true,
    })).toBe(false);
    expect(shouldShowCycleMilestonePaywall({
      entitled: true,
      cycleCount: 10,
      cyclePaywallShown: false,
    })).toBe(false);
  });
});