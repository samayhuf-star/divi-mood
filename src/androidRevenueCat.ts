/**
 * Android-only RevenueCat SDK adapter (Google Play + Amazon Appstore; Samsung/Huawei stay AdMob-only).
 * iOS never loads or invokes this module — iOS keeps its existing expo-iap path 100% untouched.
 */
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import {
  PRODUCT_ANNUAL,
  PRODUCT_LIFETIME,
  PRODUCT_MONTHLY,
  PRODUCT_WEEKLY,
  sortProProducts,
} from './engine/entitlement';
import { mapRawStoreProduct, type PaywallPlan } from './engine/paywallProducts';

export type AndroidStore = 'play' | 'amazon' | 'samsung' | 'huawei';

export const RC_ENTITLEMENT_ID = 'premium';
const RC_ANDROID_KEY = process.env.EXPO_PUBLIC_RC_ANDROID_KEY || 'goog_BhrFjKPnlrshlVArCpOXwEZuScd';
const RC_AMAZON_KEY = process.env.EXPO_PUBLIC_RC_AMAZON_KEY || 'amzn_gyYxaqBxLtCadXEjplJBbRHdZEC';

export function getAndroidStore(): AndroidStore {
  const raw = (process.env.EXPO_PUBLIC_STORE ?? '').trim().toLowerCase();
  if (raw === 'amazon' || process.env.EXPO_PUBLIC_USE_AMAZON === 'true') return 'amazon';
  if (raw === 'samsung') return 'samsung';
  if (raw === 'huawei') return 'huawei';
  return 'play';
}

export function isAndroidStoreBillingSupported(): boolean {
  const store = getAndroidStore();
  return store === 'play' || store === 'amazon';
}

export function getAndroidManageSubscriptionsUrl(): string {
  if (getAndroidStore() === 'amazon') {
    return 'https://www.amazon.com/gp/mas/your-account/myapps';
  }
  return 'https://play.google.com/store/account/subscriptions?package=com.samay.wifeymood';
}

let configured = false;
let packagesById: Record<string, PurchasesPackage> = {};

function productIdForRcPackage(pkg: PurchasesPackage): string | null {
  const id = (pkg.identifier || '').toLowerCase();
  const pt = String(pkg.packageType || '').toUpperCase();
  const baseProd = (pkg.product?.identifier || '').split(':')[0].toLowerCase();
  if (id === '$rc_weekly' || pt === 'WEEKLY' || baseProd === PRODUCT_WEEKLY) return PRODUCT_WEEKLY;
  if (id === '$rc_monthly' || pt === 'MONTHLY' || baseProd === PRODUCT_MONTHLY) return PRODUCT_MONTHLY;
  if (id === '$rc_annual' || pt === 'ANNUAL' || baseProd === PRODUCT_ANNUAL) return PRODUCT_ANNUAL;
  if (id === '$rc_lifetime' || pt === 'LIFETIME' || baseProd === PRODUCT_LIFETIME) return PRODUCT_LIFETIME;
  return null;
}

function hasEntitlement(info: CustomerInfo | null | undefined): boolean {
  return Boolean(info?.entitlements?.active?.[RC_ENTITLEMENT_ID]);
}

async function loadPurchases() {
  return import('react-native-purchases');
}

export async function configureAndroidRevenueCat(onPremium: (premium: boolean) => void): Promise<boolean> {
  if (!isAndroidStoreBillingSupported()) {
    onPremium(false);
    return false;
  }
  if (configured) return true;
  const store = getAndroidStore();
  const apiKey = store === 'amazon' ? RC_AMAZON_KEY : RC_ANDROID_KEY;
  if (!apiKey) return false;
  const { default: Purchases, LOG_LEVEL } = await loadPurchases();
  if (__DEV__) {
    try { void Purchases.setLogLevel(LOG_LEVEL.DEBUG); } catch { /* ignore */ }
  }
  Purchases.configure(store === 'amazon' ? { apiKey, useAmazon: true } : { apiKey });
  configured = true;
  Purchases.addCustomerInfoUpdateListener((info: CustomerInfo) => {
    onPremium(hasEntitlement(info));
  });
  return true;
}

export async function isAndroidPremium(): Promise<boolean> {
  if (!isAndroidStoreBillingSupported() || !configured) return false;
  const { default: Purchases } = await loadPurchases();
  const info = await Purchases.getCustomerInfo();
  return hasEntitlement(info);
}

export async function loadAndroidPackages(): Promise<{ packages: PaywallPlan[]; unavailable: boolean }> {
  if (!isAndroidStoreBillingSupported() || !configured) {
    return { packages: [], unavailable: true };
  }
  try {
    const { default: Purchases } = await loadPurchases();
    const offerings = await Purchases.getOfferings();
    const avail = offerings.current?.availablePackages ?? [];
    const nextMap: Record<string, PurchasesPackage> = {};
    const plans: PaywallPlan[] = [];
    for (const pkg of avail) {
      const pid = productIdForRcPackage(pkg);
      if (!pid) continue;
      nextMap[pid] = pkg;
      plans.push(
        mapRawStoreProduct({
          id: pid,
          title: pkg.product?.title || pid,
          description: pkg.product?.description || '',
          displayPrice: pkg.product?.priceString || '',
          currency: pkg.product?.currencyCode || 'USD',
        }),
      );
    }
    packagesById = nextMap;
    const sorted = sortProProducts(plans);
    return { packages: sorted, unavailable: sorted.length === 0 };
  } catch {
    return { packages: [], unavailable: true };
  }
}

export async function buyAndroidProduct(productId: string): Promise<boolean> {
  if (!isAndroidStoreBillingSupported() || !configured) return false;
  if (!packagesById[productId]) {
    await loadAndroidPackages();
  }
  const pkg = packagesById[productId];
  if (!pkg) return false;
  const { default: Purchases } = await loadPurchases();
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return hasEntitlement(customerInfo);
  } catch {
    return false;
  }
}

export async function restoreAndroidPurchases(): Promise<boolean> {
  if (!isAndroidStoreBillingSupported() || !configured) return false;
  const { default: Purchases } = await loadPurchases();
  const info = await Purchases.restorePurchases();
  return hasEntitlement(info);
}
