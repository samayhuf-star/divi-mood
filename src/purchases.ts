import { Linking, Platform } from 'react-native';
import { ANDROID_FREE_WITH_ADS } from './androidFree';
import { pickOfferToken } from './androidBilling';
import {
  buyAndroidProduct,
  configureAndroidRevenueCat,
  getAndroidManageSubscriptionsUrl,
  isAndroidPremium,
  isAndroidStoreBillingSupported,
  loadAndroidPackages,
  restoreAndroidPurchases,
} from './androidRevenueCat';
import {
  PRODUCT_ANNUAL,
  PRODUCT_LIFETIME,
  PRO_PERSON_SLOTS,
  PRO_SUBSCRIPTION_IDS,
  hasProEntitlement,
  isSubscriptionProductId,
  personSlots,
  sortProProducts,
} from './engine/entitlement';
import { fallbackPaywallPlans, mapRawStoreProduct, mergePaywallPlans } from './engine/paywallProducts';
import {
  getPaywallPlansSync,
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
export { isAndroidStoreBillingSupported };

export type StoreProduct = import('./engine/paywallProducts').PaywallPlan;

type PurchaseLike = { productId?: string | null; id?: string | null };
type EntitlementListener = (premium: boolean, slots: number) => void;

const IS_ANDROID = Platform.OS === 'android';

let configured = false;
let connecting: Promise<boolean> | null = null;
const listeners = new Set<EntitlementListener>();
let purchaseSub: { remove: () => void } | null = null;
let errorSub: { remove: () => void } | null = null;
let pendingBuy: {
  resolve: (ok: boolean) => void;
  productId: string;
} | null = null;

/** Google Play subscription offer tokens by product id (kept for iOS/legacy compatibility). */
const offerTokens: Record<string, string> = {};

/** Android is free with ads: every feature (incl. 5 people) is unlocked; `premium` only controls ads. */
function slotsFor(premium: boolean): number {
  return ANDROID_FREE_WITH_ADS ? PRO_PERSON_SLOTS : personSlots(premium);
}

function notify(premium: boolean): void {
  const slots = slotsFor(premium);
  listeners.forEach((l) => l(premium, slots));
}

async function loadIap() {
  return import('expo-iap');
}

async function ensureConnected(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (configured) return true;
  if (connecting) return connecting;
  if (IS_ANDROID) {
    if (!isAndroidStoreBillingSupported()) {
      notify(false);
      return false;
    }
    connecting = (async () => {
      try {
        const ok = await configureAndroidRevenueCat((premium) => {
          notify(premium);
        });
        configured = ok;
        return ok;
      } catch {
        return false;
      } finally {
        connecting = null;
      }
    })();
    return connecting;
  }
  connecting = (async () => {
    try {
      const iap = await loadIap();
      const ok = await iap.initConnection();
      if (!ok) return false;
      if (!purchaseSub) {
        purchaseSub = iap.purchaseUpdatedListener((purchase) => {
          void (async () => {
            // Play "pending" purchases (delayed payment methods) are not entitled yet.
            if (purchase.purchaseState === 'pending') return;
            try {
              await iap.finishTransaction({ purchase, isConsumable: false });
            } catch { /* best-effort finish */ }
            const premium = await isPremium();
            notify(premium);
            if (pendingBuy) {
              const id = purchase.productId ?? '';
              const match = !pendingBuy.productId || id === pendingBuy.productId || hasProEntitlement([id]);
              pendingBuy.resolve(match && premium);
              pendingBuy = null;
            }
          })();
        });
      }
      if (!errorSub) {
        errorSub = iap.purchaseErrorListener(() => {
          if (pendingBuy) {
            pendingBuy.resolve(false);
            pendingBuy = null;
          }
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
  void ensureConnected().then((ok) => {
    if (ok && IS_ANDROID) {
      void isPremium().then(notify).catch(() => {});
    }
  });
  void prefetchProducts();
  return true;
}

export { getPaywallPlansSync, subscribePaywallPlans };

let prefetchInflight: Promise<void> | null = null;

/** Background product fetch; updates cache when done. */
export function prefetchProducts(): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  if (prefetchInflight) return prefetchInflight;
  prefetchInflight = (async () => {
    try {
      const { packages } = await loadPackages();
      if (packages.length) {
        const base = getPaywallPlansSync().plans;
        const merged = mergePaywallPlans(base, packages);
        await persistPaywallPlans(merged);
      }
    } catch { /* keep fallback/cache */ }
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
  if (IS_ANDROID) {
    try {
      return await isAndroidPremium();
    } catch {
      return false;
    }
  }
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
  return slotsFor(await isPremium());
}

export function onEntitlementChange(cb: EntitlementListener): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** No-op kept for call-site compatibility; attributes are not sent to a third party. */
export function setPurchaseAttributes(_a: { people: number; mode: string; alerts: boolean }): void {}

export async function openManageSubscriptions(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (IS_ANDROID) {
    Linking.openURL(getAndroidManageSubscriptionsUrl()).catch(() => {});
    return;
  }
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

export async function loadPackages(): Promise<{ packages: StoreProduct[]; unavailable: boolean }> {
  if (Platform.OS === 'web') return { packages: [], unavailable: true };
  if (!(await ensureConnected())) return { packages: [], unavailable: true };
  if (IS_ANDROID) {
    return loadAndroidPackages();
  }
  try {
    const iap = await loadIap();
    const [subs, inApp] = await Promise.all([
      iap.fetchProducts({ skus: [...PRO_SUBSCRIPTION_IDS], type: 'subs' }),
      iap.fetchProducts({ skus: [PRODUCT_LIFETIME], type: 'in-app' }),
    ]);
    for (const sub of subs ?? []) {
      const id = (sub as { id?: string }).id;
      const token = pickOfferToken((sub as { subscriptionOffers?: Parameters<typeof pickOfferToken>[0] }).subscriptionOffers);
      if (id && token) offerTokens[id] = token;
    }
    const combined = [...(subs ?? []), ...(inApp ?? [])].map((p) =>
      mapRawStoreProduct(p as { id: string; title: string; description: string; displayPrice: string; currency?: string }),
    );
    const list = sortProProducts(combined);
    return { packages: list, unavailable: list.length === 0 };
  } catch {
    return { packages: [], unavailable: true };
  }
}

export async function buyProduct(productId: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!(await ensureConnected())) {
    await prefetchProducts();
    if (!(await ensureConnected())) return false;
  }
  if (IS_ANDROID) {
    const ok = await buyAndroidProduct(productId);
    if (ok) notify(true);
    return ok;
  }
  const purchaseType = isSubscriptionProductId(productId) ? 'subs' : 'in-app';
  const google: { skus: string[]; subscriptionOffers?: { sku: string; offerToken: string }[] } = { skus: [productId] };
  try {
    const iap = await loadIap();
    const result = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        if (pendingBuy) {
          pendingBuy = null;
          resolve(false);
        }
      }, 120_000);
      pendingBuy = {
        productId,
        resolve: (ok) => {
          clearTimeout(timer);
          resolve(ok);
        },
      };
      void iap.requestPurchase({
        type: purchaseType,
        request: {
          apple: { sku: productId },
          google,
        },
      }).catch(() => {
        if (pendingBuy) {
          pendingBuy.resolve(false);
          pendingBuy = null;
        }
      });
    });
    return result;
  } catch {
    if (pendingBuy) {
      pendingBuy.resolve(false);
      pendingBuy = null;
    }
    return false;
  }
}

export async function restorePurchases(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!(await ensureConnected())) return false;
  if (IS_ANDROID) {
    try {
      const premium = await restoreAndroidPurchases();
      notify(premium);
      return premium;
    } catch {
      return false;
    }
  }
  try {
    const iap = await loadIap();
    await iap.restorePurchases();
    const premium = await isPremium();
    notify(premium);
    return premium;
  } catch {
    return false;
  }
}
