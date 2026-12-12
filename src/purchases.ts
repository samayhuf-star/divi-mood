import { Linking, Platform } from 'react-native';
import {
  PRODUCT_ANNUAL,
  PRODUCT_LIFETIME,
  PRO_SUBSCRIPTION_IDS,
  hasProEntitlement,
  isLifetimeProduct,
  isSubscriptionProductId,
  personSlots,
  sortProProducts,
} from './engine/entitlement';

export {
  PRODUCT_ANNUAL,
  PRODUCT_LIFETIME,
  PRODUCT_MONTHLY,
  PRODUCT_WEEKLY,
  PRO_PRODUCT_IDS,
  PRO_SUBSCRIPTION_IDS,
  SUGGESTED_PRICES,
} from './engine/entitlement';

export interface StoreProduct {
  id: string;
  title: string;
  description: string;
  displayPrice: string;
  annual: boolean;
  lifetime: boolean;
}

type PurchaseLike = { productId?: string | null; id?: string | null };
type EntitlementListener = (premium: boolean, slots: number) => void;

let configured = false;
let connecting: Promise<boolean> | null = null;
const listeners = new Set<EntitlementListener>();
let purchaseSub: { remove: () => void } | null = null;
let errorSub: { remove: () => void } | null = null;
let pendingBuy: {
  resolve: (ok: boolean) => void;
  productId: string;
} | null = null;

function notify(premium: boolean): void {
  const slots = personSlots(premium);
  listeners.forEach((l) => l(premium, slots));
}

async function loadIap() {
  return import('expo-iap');
}

async function ensureConnected(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (configured) return true;
  if (connecting) return connecting;
  connecting = (async () => {
    try {
      const iap = await loadIap();
      const ok = await iap.initConnection();
      if (!ok) return false;
      if (!purchaseSub) {
        purchaseSub = iap.purchaseUpdatedListener((purchase) => {
          void (async () => {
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
  void ensureConnected();
  return true;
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

function mapProduct(p: { id: string; title: string; description: string; displayPrice: string }): StoreProduct {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    displayPrice: p.displayPrice,
    annual: p.id === PRODUCT_ANNUAL,
    lifetime: isLifetimeProduct(p.id),
  };
}

export async function loadPackages(): Promise<{ packages: StoreProduct[]; unavailable: boolean }> {
  if (Platform.OS === 'web') return { packages: [], unavailable: true };
  if (!(await ensureConnected())) return { packages: [], unavailable: true };
  try {
    const iap = await loadIap();
    const [subs, inApp] = await Promise.all([
      iap.fetchProducts({ skus: [...PRO_SUBSCRIPTION_IDS], type: 'subs' }),
      iap.fetchProducts({ skus: [PRODUCT_LIFETIME], type: 'in-app' }),
    ]);
    const combined = [...(subs ?? []), ...(inApp ?? [])].map((p) =>
      mapProduct(p as { id: string; title: string; description: string; displayPrice: string }),
    );
    const list = sortProProducts(combined);
    return { packages: list, unavailable: list.length === 0 };
  } catch {
    return { packages: [], unavailable: true };
  }
}

export async function buyProduct(productId: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!(await ensureConnected())) return false;
  const purchaseType = isSubscriptionProductId(productId) ? 'subs' : 'in-app';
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
          google: { skus: [productId] },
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