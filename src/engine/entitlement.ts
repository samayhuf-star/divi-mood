/**
 * StoreKit product IDs and Pro entitlement rules.
 * Subscription group in App Store Connect: **Divi Mood Pro**
 * Create these in App Store Connect (bundle `com.samay.wifeymood`):
 * - com.samay.wifeymood.pro.weekly   (~$2.99/wk, auto-renewable, optional 7-day trial)
 * - com.samay.wifeymood.pro.monthly  (~$4.99/mo, auto-renewable, 7-day trial) — ASC 6846344988
 * - com.samay.wifeymood.pro.annual   (~$29.99/yr, auto-renewable, 7-day trial) — ASC 6846344886
 * - com.samay.wifeymood.pro.lifetime (~$39.99, non-consumable in-app purchase)
 */
import { IS_ANDROID } from '../isAndroid';

/**
 * Android uses the Google Play product IDs that already exist in Play Console / RevenueCat for this app
 * (divi_plus_weekly / divi_plus_monthly / divi_plus_yearly, base plans weekly / monthly / yearly).
 * The lifetime one-time product divi_plus_lifetime must be created in Play Console (it does not exist yet).
 * iOS keeps the App Store Connect IDs unchanged.
 */
export const PRODUCT_WEEKLY = IS_ANDROID ? 'divi_plus_weekly' : 'com.samay.wifeymood.pro.weekly';
export const PRODUCT_MONTHLY = IS_ANDROID ? 'divi_plus_monthly' : 'com.samay.wifeymood.pro.monthly';
export const PRODUCT_ANNUAL = IS_ANDROID ? 'divi_plus_yearly' : 'com.samay.wifeymood.pro.annual';
export const PRODUCT_LIFETIME = IS_ANDROID ? 'divi_plus_lifetime' : 'com.samay.wifeymood.pro.lifetime';

export const PRO_SUBSCRIPTION_IDS = [PRODUCT_WEEKLY, PRODUCT_MONTHLY, PRODUCT_ANNUAL] as const;
export const PRO_PRODUCT_IDS = [...PRO_SUBSCRIPTION_IDS, PRODUCT_LIFETIME] as const;
export type ProProductId = (typeof PRO_PRODUCT_IDS)[number];

/** Suggested App Store prices (set in ASC). */
export const SUGGESTED_PRICES = {
  [PRODUCT_WEEKLY]: { display: '$2.99/week', trialDays: 7 },
  [PRODUCT_MONTHLY]: { display: IS_ANDROID ? '$5.99/month' : '$4.99/month', trialDays: 7 },
  [PRODUCT_ANNUAL]: { display: '$29.99/year', trialDays: 7 },
  [PRODUCT_LIFETIME]: { display: '$39.99 once', trialDays: 0 },
} as const;

export const FREE_PERSON_SLOTS = 1;
export const PRO_PERSON_SLOTS = 5;

/** Cycles logged before we gently offer Divi Mood Pro once. */
export const PAYWALL_AFTER_CYCLES = 3;

export type ProFeature =
  | 'insights'
  | 'predictionsHistory'
  | 'customReminders'
  | 'themes'
  | 'csvExport'
  | 'extraPeople';

/** Features that require an active Pro subscription or lifetime unlock. */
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

export function isSubscriptionProductId(id: string): boolean {
  return (PRO_SUBSCRIPTION_IDS as readonly string[]).includes(id);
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

/** Prefer annual as the highlighted plan; lifetime last. */
export function sortProProducts<T extends { id: string }>(products: T[]): T[] {
  return [...products].sort((a, b) => rankProduct(a.id) - rankProduct(b.id));
}

function rankProduct(id: string): number {
  if (id === PRODUCT_ANNUAL) return 0;
  if (id === PRODUCT_MONTHLY) return 1;
  if (id === PRODUCT_WEEKLY) return 2;
  if (id === PRODUCT_LIFETIME) return 3;
  return 4;
}

export function isAnnualProduct(id: string): boolean {
  return id === PRODUCT_ANNUAL;
}

export function isLifetimeProduct(id: string): boolean {
  return id === PRODUCT_LIFETIME;
}

/**
 * After onboarding, show a soft paywall once until dismissed or purchased.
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