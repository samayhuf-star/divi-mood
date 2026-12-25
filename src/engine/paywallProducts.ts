import {
  PRODUCT_ANNUAL,
  isLifetimeProduct,
  isProProductId,
  sortProProducts,
} from './entitlement';

export interface PaywallPlan {
  id: string;
  title: string;
  description: string;
  displayPrice: string;
  currencyCode?: string;
  /** StoreKit introductory offer label when available. */
  introductoryOffer?: string;
  annual: boolean;
  lifetime: boolean;
}

export type PaywallPriceSource = 'loading' | 'live' | 'unavailable';

export type PaywallCatalogStatus = 'loading' | 'ready' | 'unavailable';

/** A plan may be shown as purchasable only when StoreKit returned a live price. */
export function hasLiveStorePrice(plan: Pick<PaywallPlan, 'id' | 'displayPrice'>): boolean {
  return isProProductId(plan.id) && typeof plan.displayPrice === 'string' && plan.displayPrice.trim().length > 0;
}

/** Keep only known Pro products that arrived from StoreKit with a display price. */
export function livePaywallPlans(products: PaywallPlan[]): PaywallPlan[] {
  return sortProProducts(products.filter(hasLiveStorePrice));
}

export function catalogStatusFromLoad(input: {
  loading: boolean;
  packages: PaywallPlan[];
  unavailable: boolean;
}): PaywallCatalogStatus {
  if (input.loading) return 'loading';
  if (input.unavailable || livePaywallPlans(input.packages).length === 0) return 'unavailable';
  return 'ready';
}

export function shouldShowPurchasablePlans(status: PaywallCatalogStatus): boolean {
  return status === 'ready';
}

/** Merge live StoreKit prices into existing rows without reordering or resizing. */
export function mergePaywallPlans(current: PaywallPlan[], live: PaywallPlan[]): PaywallPlan[] {
  const byId = new Map(live.map((p) => [p.id, p]));
  return current.map((row) => {
    const next = byId.get(row.id);
    if (!next) return row;
    return {
      ...row,
      title: next.title || row.title,
      description: next.description || row.description,
      displayPrice: next.displayPrice || row.displayPrice,
      currencyCode: next.currencyCode ?? row.currencyCode,
      introductoryOffer: next.introductoryOffer ?? row.introductoryOffer,
    };
  });
}

export function mapRawStoreProduct(p: {
  id: string;
  title: string;
  description: string;
  displayPrice: string;
  currency?: string;
  currencyCode?: string;
}): PaywallPlan {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    displayPrice: p.displayPrice,
    currencyCode: p.currencyCode ?? p.currency,
    annual: p.id === PRODUCT_ANNUAL,
    lifetime: isLifetimeProduct(p.id),
  };
}
