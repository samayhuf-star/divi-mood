import {
  PRODUCT_ANNUAL,
  PRODUCT_LIFETIME,
  PRODUCT_MONTHLY,
  PRODUCT_WEEKLY,
  SUGGESTED_PRICES,
  isLifetimeProduct,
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

export type PaywallPriceSource = 'live' | 'cache' | 'fallback';

/** Hard-coded USD plans for first paint before StoreKit responds. */
export function fallbackPaywallPlans(): PaywallPlan[] {
  const plans: PaywallPlan[] = [
    {
      id: PRODUCT_ANNUAL,
      title: 'Divi Mood Pro Annual',
      description: 'Best value · 7-day free trial',
      displayPrice: SUGGESTED_PRICES[PRODUCT_ANNUAL].display,
      annual: true,
      lifetime: false,
      introductoryOffer: '7-day free trial',
    },
    {
      id: PRODUCT_MONTHLY,
      title: 'Divi Mood Pro Monthly',
      description: '7-day free trial, then monthly',
      displayPrice: SUGGESTED_PRICES[PRODUCT_MONTHLY].display,
      annual: false,
      lifetime: false,
      introductoryOffer: '7-day free trial',
    },
    {
      id: PRODUCT_WEEKLY,
      title: 'Divi Mood Pro Weekly',
      description: '7-day free trial, then weekly',
      displayPrice: SUGGESTED_PRICES[PRODUCT_WEEKLY].display,
      annual: false,
      lifetime: false,
      introductoryOffer: '7-day free trial',
    },
    {
      id: PRODUCT_LIFETIME,
      title: 'Divi Mood Pro Lifetime',
      description: 'Pay once, keep Pro forever',
      displayPrice: SUGGESTED_PRICES[PRODUCT_LIFETIME].display,
      annual: false,
      lifetime: true,
    },
  ];
  return sortProProducts(plans);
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