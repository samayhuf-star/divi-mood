/**
 * StoreKit product IDs and Pro entitlement rules.
 * Create these auto-renewable subscriptions in App Store Connect:
 * - com.samay.wifeymood.pro.annual  (~$29.99/yr, 7-day free trial)
 * - com.samay.wifeymood.pro.monthly (~$4.99/mo, 7-day free trial)
 */

export const PRODUCT_ANNUAL = 'com.samay.wifeymood.pro.annual';
export const PRODUCT_MONTHLY = 'com.samay.wifeymood.pro.monthly';

export const PRO_PRODUCT_IDS = [PRODUCT_ANNUAL, PRODUCT_MONTHLY] as const;
export type ProProductId = (typeof PRO_PRODUCT_IDS)[number];

/** Suggested App Store prices for a period / mood tracker (set in ASC). */
export const SUGGESTED_PRICES = {
  [PRODUCT_ANNUAL]: { display: '$29.99/year', trialDays: 7 },
  [PRODUCT_MONTHLY]: { display: '$4.99/month', trialDays: 7 },
} as const;

export const FREE_PERSON_SLOTS = 1;
export const PRO_PERSON_SLOTS = 5;

/** Cycles logged before we gently offer Divi Plus once. */
export const PAYWALL_AFTER_CYCLES = 3;

export type ProFeature =
  | 'insights'
  | 'predictionsHistory'
  | 'customReminders'
  | 'themes'
  | 'csvExport'
  | 'extraPeople';

/** Features that require an active Pro subscription. Core period logging stays free. */
export const PRO_FEATURES: readonly ProFeature[] = [
  'insights',
  'predictionsHistory',
  'customReminders',
  'themes',
  'csvExport',
  'extraPeople',
];

export function isProProductId(id: string): id is ProProductId {
  return (PRO_PRODUCT_IDS as readonly string[]).includes(id);
}

/** True when any active StoreKit purchase maps to a Pro product. */
export function hasProEntitlement(productIds: readonly string[]): boolean {
  return productIds.some((id) => isProProductId(id));
}

export function personSlots(entitled: boolean): number {
  return entitled ? PRO_PERSON_SLOTS : FREE_PERSON_SLOTS;
}

export function canUseProFeature(entitled: boolean, feature: ProFeature): boolean {
  if (!PRO_FEATURES.includes(feature)) return true;
  return entitled;
}

/** Prefer annual as the highlighted plan. */
export function sortProProducts<T extends { id: string }>(products: T[]): T[] {
  return [...products].sort((a, b) => {
    const rank = (id: string) => (id === PRODUCT_ANNUAL ? 0 : id === PRODUCT_MONTHLY ? 1 : 2);
    return rank(a.id) - rank(b.id);
  });
}

export function isAnnualProduct(id: string): boolean {
  return id === PRODUCT_ANNUAL;
}

/**
 * After pastel onboarding, show a soft paywall once until dismissed or purchased.
 * Entitlement is never required to reach setup or the main app.
 */
export function shouldShowPostOnboardingPaywall(input: {
  entitled: boolean;
  paywallSeenAfterOnboarding: boolean;
}): boolean {
  if (input.entitled) return false;
  return !input.paywallSeenAfterOnboarding;
}

/** Soft paywall after a few logged cycles (once per install). */
export function shouldShowCycleMilestonePaywall(input: {
  entitled: boolean;
  cycleCount: number;
  cyclePaywallShown: boolean;
  threshold?: number;
}): boolean {
  if (input.entitled || input.cyclePaywallShown) return false;
  return input.cycleCount >= (input.threshold ?? PAYWALL_AFTER_CYCLES);
}
