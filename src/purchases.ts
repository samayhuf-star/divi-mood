import { Linking, Platform } from 'react-native';
import {
  PRODUCT_LIFETIME,
  PRO_SUBSCRIPTION_IDS,
  hasProEntitlement,
  isProProductId,
  isSubscriptionProductId,
  personSlots,
  sortProProducts,
} from './engine/entitlement';
import { livePaywallPlans, mapRawStoreProduct, withTrialEligibility, type PaywallPlan } from './engine/paywallProducts';
import { withTimeout } from './engine/withTimeout';
import {
  cancelledOutcome,
  failedOutcome,
  isUserCancelledPurchase,
  successOutcome,
  type PurchaseOutcome,
  type RestoreOutcome,
} from './engine/purchaseOutcome';
import {
  getPaywallPlansSync,
  markPaywallPlansUnavailable,
  persistPaywallPlans,
  startProductCacheHydrate,
  subscribePaywallPlans,
} from './purchasesCache';

export {
  PRODUCT_ANNUAL,
  PRODUCT_LIFETIME,
  PRODUCT_MONTHLY,
  PRODUCT_WEEKLY,
  PRO_PRODUCT_IDS,
  PRO_SUBSCRIPTION_IDS,
  SUGGESTED_PRICES,
} from './engine/entitlement';

export type StoreProduct = import('./engine/paywallProducts').PaywallPlan;
export type { PurchaseOutcome };

type PurchaseLike = { productId?: string | null; id?: string | null };
type EntitlementListener = (premium: boolean, slots: number) => void;

/** The store can hang with no network. Give up so the paywall offers Try again. */
const STORE_TIMEOUT_MS = 15_000;

let configured = false;
let connecting: Promise<boolean> | null = null;
const listeners = new Set<EntitlementListener>();
let purchaseSub: { remove: () => void } | null = null;
let errorSub: { remove: () => void } | null = null;
let pendingBuy: {
  resolve: (outcome: PurchaseOutcome) => void;
  productId: string;
} | null = null;

function notify(premium: boolean): void {
  const slots = personSlots(premium);
  listeners.forEach((l) => l(premium, slots));
}

async function loadIap() {
  return import('expo-iap');
}

function settlePending(outcome: PurchaseOutcome): void {
  if (!pendingBuy) return;
  pendingBuy.resolve(outcome);
  pendingBuy = null;
}

async function ensureConnected(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (configured) return true;
  if (connecting) return connecting;
  connecting = (async () => {
    try {
      const iap = await loadIap();
      const ok = await withTimeout(iap.initConnection(), STORE_TIMEOUT_MS, false);
      if (!ok) return false;
      if (!purchaseSub) {
        purchaseSub = iap.purchaseUpdatedListener((purchase) => {
          void (async () => {
            try {
              await iap.finishTransaction({ purchase, isConsumable: false });
            } catch { /* best-effort finish */ }
            const id = purchase.productId ?? '';
            // StoreKit just confirmed the plan being bought, so do not depend on a second
            // lookup that can lag and report a paid purchase as failed.
            const bought = pendingBuy?.productId === id && purchase.purchaseState === 'purchased';
            const premium = bought || await isPremium();
            notify(premium);
            if (pendingBuy) {
              const match = !pendingBuy.productId || id === pendingBuy.productId || hasProEntitlement([id]);
              settlePending(match && premium ? successOutcome() : failedOutcome({ code: 'purchase-error' }));
            }
          })();
        });
      }
      if (!errorSub) {
        errorSub = iap.purchaseErrorListener((error) => {
          if (!pendingBuy) return;
          settlePending(isUserCancelledPurchase(error) ? cancelledOutcome() : failedOutcome(error));
        });
      }
      configured = true;
      return true;
    } catch {
      return false;
    } finally {
      connecting = null;
    }
  })();
  return connecting;
}

export function initPurchases(): boolean {
  if (Platform.OS === 'web') return false;
  startProductCacheHydrate();
  void ensureConnected();
  void prefetchProducts();
  return true;
}

export { getPaywallPlansSync, subscribePaywallPlans };

let prefetchInflight: Promise<void> | null = null;

/** Background StoreKit product fetch; updates cache when live products arrive. */
export function prefetchProducts(): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  if (prefetchInflight) return prefetchInflight;
  prefetchInflight = (async () => {
    try {
      const { packages } = await loadPackages();
      if (packages.length) {
        await persistPaywallPlans(packages);
      } else {
        markPaywallPlansUnavailable();
      }
    } catch {
      markPaywallPlansUnavailable();
    }
  })().finally(() => { prefetchInflight = null; });
  return prefetchInflight;
}

function productIdsFromPurchases(purchases: PurchaseLike[]): string[] {
  return purchases
    .map((p) => p.productId || p.id || '')
    .filter(Boolean);
}

export async function isPremium(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  if (!(await ensureConnected())) return false;
  try {
    const iap = await loadIap();
    if (typeof iap.hasActiveSubscriptions === 'function') {
      const active = await iap.hasActiveSubscriptions([...PRO_SUBSCRIPTION_IDS]);
      if (active) return true;
    }
    const purchases = await iap.getAvailablePurchases();
    return hasProEntitlement(productIdsFromPurchases(purchases as PurchaseLike[]));
  } catch {
    return false;
  }
}

export async function getSlots(): Promise<number> {
  if (Platform.OS === 'web') return 99;
  return personSlots(await isPremium());
}

export function onEntitlementChange(cb: EntitlementListener): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** No-op kept for call-site compatibility; attributes are not sent to a third party. */
export function setPurchaseAttributes(_a: { people: number; mode: string; alerts: boolean }): void {}

export async function openManageSubscriptions(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const iap = await loadIap();
    if (Platform.OS === 'ios' && typeof iap.showManageSubscriptionsIOS === 'function') {
      await iap.showManageSubscriptionsIOS();
      return;
    }
    await iap.deepLinkToSubscriptions({});
  } catch {
    Linking.openURL('https://apps.apple.com/account/subscriptions').catch(() => {});
  }
}

/** @deprecated Use openManageSubscriptions */
export async function openCustomerCenter(): Promise<void> {
  return openManageSubscriptions();
}

/** Show a trial only when StoreKit says this Apple ID can still use it. */
async function checkTrials(plans: PaywallPlan[]): Promise<PaywallPlan[]> {
  if (Platform.OS !== 'ios') return plans;
  const groups = [...new Set(plans.filter((p) => p.introductoryOffer).map((p) => p.subscriptionGroupId))];
  const eligible: Record<string, boolean> = {};
  const iap = await loadIap();
  await Promise.all(groups.map(async (id) => {
    if (!id) return;
    eligible[id] = await withTimeout(iap.isEligibleForIntroOfferIOS(id).catch(() => false), STORE_TIMEOUT_MS, false);
  }));
  return withTrialEligibility(plans, eligible);
}

export async function loadPackages(): Promise<{ packages: StoreProduct[]; unavailable: boolean }> {
  if (Platform.OS === 'web') return { packages: [], unavailable: true };
  if (!(await ensureConnected())) return { packages: [], unavailable: true };
  try {
    const iap = await loadIap();
    // Loaded separately so one failed request cannot hide the plans that did load.
    const [subs, inApp] = await Promise.all([
      withTimeout(iap.fetchProducts({ skus: [...PRO_SUBSCRIPTION_IDS], type: 'subs' }).catch(() => null), STORE_TIMEOUT_MS, null),
      withTimeout(iap.fetchProducts({ skus: [PRODUCT_LIFETIME], type: 'in-app' }).catch(() => null), STORE_TIMEOUT_MS, null),
    ]);
    const combined = [...(subs ?? []), ...(inApp ?? [])].map((p) =>
      mapRawStoreProduct(p as { id: string; title: string; description: string; displayPrice: string; currency?: string }),
    );
    const list = await checkTrials(livePaywallPlans(sortProProducts(combined)));
    return { packages: list, unavailable: list.length === 0 };
  } catch {
    return { packages: [], unavailable: true };
  }
}

export async function buyProduct(productId: string): Promise<PurchaseOutcome> {
  if (Platform.OS === 'web') return failedOutcome({ code: 'iap-not-available' });
  if (!isProProductId(productId)) return failedOutcome({ code: 'sku-not-found' });
  if (!(await ensureConnected())) {
    await prefetchProducts();
    if (!(await ensureConnected())) return failedOutcome({ code: 'iap-not-available' });
  }
  const purchaseType = isSubscriptionProductId(productId) ? 'subs' : 'in-app';
  try {
    const iap = await loadIap();
    const result = await new Promise<PurchaseOutcome>((resolve) => {
      const timer = setTimeout(() => {
        if (pendingBuy) {
          pendingBuy = null;
          resolve(failedOutcome({ code: 'service-timeout' }));
        }
      }, 120_000);
      pendingBuy = {
        productId,
        resolve: (outcome) => {
          clearTimeout(timer);
          resolve(outcome);
        },
      };
      void iap.requestPurchase({
        type: purchaseType,
        request: {
          apple: { sku: productId },
          google: { skus: [productId] },
        },
      }).catch((error) => {
        settlePending(isUserCancelledPurchase(error) ? cancelledOutcome() : failedOutcome(error));
      });
    });
    return result;
  } catch (error) {
    settlePending(isUserCancelledPurchase(error) ? cancelledOutcome() : failedOutcome(error));
    return isUserCancelledPurchase(error) ? cancelledOutcome() : failedOutcome(error);
  }
}

export async function restorePurchases(): Promise<RestoreOutcome> {
  if (Platform.OS === 'web') return 'failed';
  if (!(await ensureConnected())) return 'failed';
  try {
    const iap = await loadIap();
    await iap.restorePurchases();
    const premium = await isPremium();
    notify(premium);
    return premium ? 'restored' : 'none';
  } catch {
    return 'failed';
  }
}
