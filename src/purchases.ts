import { Platform } from 'react-native';
import Purchases, { PURCHASES_ERROR_CODE, type PurchasesPackage } from 'react-native-purchases';
import { resolvePlans, type PlanView } from './pricing';

// RevenueCat. Set EXPO_PUBLIC_RC_IOS_KEY (public SDK key) and an entitlement named "premium".
// Plans: $2.99/week, $5.99/month, $29.99/year (7-day free trial on each), $39.99 lifetime. See PRICING.md.
export const ENTITLEMENT = 'premium';
const IOS_KEY = process.env.EXPO_PUBLIC_RC_IOS_KEY ?? '';

let configured = false;
export function initPurchases(): boolean {
  if (Platform.OS === 'web' || configured || !IOS_KEY) return configured;
  try {
    if (__DEV__) Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
    Purchases.configure({ apiKey: IOS_KEY });
    Purchases.enableAdServicesAttributionTokenCollection().catch(() => {}); // Apple Search Ads attribution (no ATT prompt needed)
    configured = true;
  } catch {
    configured = false;
  }
  return configured;
}

export async function isPremium(): Promise<boolean> {
  if (!initPurchases()) return false;
  try {
    const info = await Purchases.getCustomerInfo();
    return !!info.entitlements.active[ENTITLEMENT];
  } catch {
    return false;
  }
}

export interface PaywallCatalog {
  rows: { plan: PlanView; pkg: PurchasesPackage | null }[];
  /** ready = offerings loaded (a plan may still lack a package). unavailable = store/SDK not usable. */
  store: 'ready' | 'unavailable';
}

/** USD fallbacks used before the store answers, and when it cannot. */
export function fallbackPaywallPlans(): PaywallCatalog {
  return { rows: resolvePlans([]), store: 'unavailable' };
}

/** Live Divi Plus packages from the current offering, with USD fallbacks when a package is missing. */
export async function loadPaywallPlans(): Promise<PaywallCatalog> {
  if (!initPurchases()) return fallbackPaywallPlans();
  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings.current?.availablePackages ?? [];
    const rest = Object.values(offerings.all ?? {})
      .filter((offering) => offering && offering.identifier !== offerings.current?.identifier)
      .flatMap((offering) => offering.availablePackages);
    return { rows: resolvePlans(current, rest), store: 'ready' };
  } catch {
    return fallbackPaywallPlans();
  }
}

export type PurchaseResult = 'purchased' | 'cancelled' | 'failed';

function cancelled(e: unknown): boolean {
  if (!e || typeof e !== 'object') return false;
  const err = e as { userCancelled?: boolean | null; code?: string };
  return err.userCancelled === true || err.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;
}

/** Purchase one offering package. Returns whether the premium entitlement is now active. */
export async function purchaseOffer(pkg: PurchasesPackage): Promise<PurchaseResult> {
  if (!initPurchases()) return 'failed';
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return customerInfo.entitlements.active[ENTITLEMENT] ? 'purchased' : 'failed';
  } catch (e) {
    return cancelled(e) ? 'cancelled' : 'failed';
  }
}

export async function restorePurchases(): Promise<boolean> {
  if (!initPurchases()) return false;
  try {
    const info = await Purchases.restorePurchases();
    return !!info.entitlements.active[ENTITLEMENT];
  } catch {
    return false;
  }
}

/**
 * How many people the user may track. Apple has no per-quantity subscriptions, so extra people are
 * sold as tiers: create RevenueCat entitlements people_2, people_3, ... and attach one subscription
 * product to each. Slots = 1 (free) or the highest active tier.
 */
export async function getSlots(): Promise<number> {
  if (Platform.OS === 'web') return 99; // web preview: unlimited
  if (!initPurchases()) return 1;
  try {
    const info = await Purchases.getCustomerInfo();
    let slots = 1;
    for (const id of Object.keys(info.entitlements.active)) {
      const m = /^people_(\d+)$/.exec(id);
      if (m) slots = Math.max(slots, Number(m[1]));
    }
    return slots;
  } catch {
    return 1;
  }
}

/** Live entitlement updates (renewal, expiry, refund, purchase on another device). Returns an unsubscribe. */
export function onEntitlementChange(cb: (premium: boolean, slots: number) => void): () => void {
  if (Platform.OS === 'web' || !initPurchases()) return () => {};
  const fn = (info: any) => {
    let slots = 1;
    for (const id of Object.keys(info.entitlements.active)) {
      const m = /^people_(\d+)$/.exec(id);
      if (m) slots = Math.max(slots, Number(m[1]));
    }
    cb(!!info.entitlements.active[ENTITLEMENT], slots);
  };
  Purchases.addCustomerInfoUpdateListener(fn);
  return () => { Purchases.removeCustomerInfoUpdateListener(fn); };
}

/** Non-personal attributes for RevenueCat charts and targeting. Never names or cycle data. */
export function setPurchaseAttributes(a: { people: number; mode: string; alerts: boolean }): void {
  if (Platform.OS === 'web' || !initPurchases()) return;
  Purchases.setAttributes({ people_tracked: String(a.people), first_mode: a.mode, mood_alerts: a.alerts ? 'on' : 'off' }).catch(() => {});
}

/** RevenueCat Customer Center: manage or cancel, restore, refund help. */
export async function openCustomerCenter(): Promise<void> {
  if (!initPurchases()) return;
  try {
    const RevenueCatUI = (await import('react-native-purchases-ui')).default;
    await RevenueCatUI.presentCustomerCenter();
  } catch { /* ignore */ }
}
