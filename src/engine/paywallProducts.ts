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
  /** Free-trial label from StoreKit. Missing when the store offers none or this Apple ID is not eligible. */
  introductoryOffer?: string;
  /** Billing period from StoreKit, e.g. "per month". */
  billingPeriod?: string;
  /** Used to ask StoreKit whether this Apple ID may use the trial. */
  subscriptionGroupId?: string;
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

type RawOffer = {
  type?: string | null;
  paymentMode?: string | null;
  period?: { unit?: string | null; value?: number | null } | null;
  periodCount?: number | null;
};

const UNITS = ['day', 'week', 'month', 'year'];

/** "7-day free trial", or undefined unless the store returned a real free-trial offer. */
export function freeTrialLabel(offers: readonly RawOffer[] | null | undefined): string | undefined {
  const offer = offers?.find((o) => o.type === 'introductory' && o.paymentMode === 'free-trial');
  const unit = offer?.period?.unit ?? '';
  const count = (offer?.period?.value ?? 0) * (offer?.periodCount || 1);
  if (!UNITS.includes(unit) || count < 1) return undefined;
  return unit === 'week' ? `${count * 7}-day free trial` : `${count}-${unit} free trial`;
}

/** "per week" or "per 3 months", from the store's own period. */
export function billingPeriodLabel(unit?: string | null, count?: string | number | null): string | undefined {
  if (!unit || !UNITS.includes(unit)) return undefined;
  const n = Number(count ?? 1) || 1;
  if (unit === 'day' && n === 7) return 'per week';
  return n === 1 ? `per ${unit}` : `per ${n} ${unit}s`;
}

/** Drop trial labels for subscription groups where this Apple ID already used its trial. */
export function withTrialEligibility(plans: PaywallPlan[], eligible: Readonly<Record<string, boolean>>): PaywallPlan[] {
  return plans.map((p) =>
    p.introductoryOffer && !(p.subscriptionGroupId && eligible[p.subscriptionGroupId])
      ? { ...p, introductoryOffer: undefined }
      : p,
  );
}

export function mapRawStoreProduct(p: {
  id: string;
  title: string;
  description: string;
  displayPrice: string;
  currency?: string;
  currencyCode?: string;
  subscriptionOffers?: readonly RawOffer[] | null;
  subscriptionPeriodUnitIOS?: string | null;
  subscriptionPeriodNumberIOS?: string | number | null;
  subscriptionGroupIdIOS?: string | null;
}): PaywallPlan {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    displayPrice: p.displayPrice,
    currencyCode: p.currencyCode ?? p.currency,
    introductoryOffer: freeTrialLabel(p.subscriptionOffers),
    billingPeriod: billingPeriodLabel(p.subscriptionPeriodUnitIOS, p.subscriptionPeriodNumberIOS),
    subscriptionGroupId: p.subscriptionGroupIdIOS ?? undefined,
    annual: p.id === PRODUCT_ANNUAL,
    lifetime: isLifetimeProduct(p.id),
  };
}
