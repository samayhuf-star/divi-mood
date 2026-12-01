// Divi Plus plans. Live store prices replace the fallbacks when RevenueCat returns a package.
// Weekly, monthly, and yearly include a 7-day free trial. Lifetime is a one-time purchase.

export type PlanId = 'weekly' | 'monthly' | 'yearly' | 'lifetime';

export interface IntroOffer {
  price: number;
  periodUnit: string;
  periodNumberOfUnits: number;
}

export interface OfferPackage {
  identifier: string;
  packageType: string;
  product: {
    identifier: string;
    priceString: string;
    introPrice: IntroOffer | null;
  };
}

export interface PlanView {
  id: PlanId;
  title: string;
  priceString: string;
  /** Store-style suffix, e.g. "/week". Empty for lifetime. */
  per: string;
  /** "week", "month", or "year". Empty for lifetime. */
  billingUnit: string;
  /** "1 week", "1 month", or "1 year". Empty for lifetime. */
  subscriptionLength: string;
  /** "7-day free trial", or null when this plan has no free trial. */
  trialText: string | null;
  /** Short line under the plan name. */
  detail: string;
  renews: boolean;
  usingFallback: boolean;
}

interface PlanDefinition {
  id: PlanId;
  title: string;
  fallbackPrice: string;
  per: string;
  billingUnit: string;
  subscriptionLength: string;
  trialDays: number;
  packageTypes: string[];
  identifiers: string[];
}

export const PLANS: PlanDefinition[] = [
  {
    id: 'weekly',
    title: 'Weekly',
    fallbackPrice: '$2.99',
    per: '/week',
    billingUnit: 'week',
    subscriptionLength: '1 week',
    trialDays: 7,
    packageTypes: ['WEEKLY'],
    identifiers: ['$rc_weekly', 'weekly', 'divi_plus_weekly'],
  },
  {
    id: 'monthly',
    title: 'Monthly',
    fallbackPrice: '$5.99',
    per: '/month',
    billingUnit: 'month',
    subscriptionLength: '1 month',
    trialDays: 7,
    packageTypes: ['MONTHLY'],
    identifiers: ['$rc_monthly', 'monthly', 'divi_plus_monthly'],
  },
  {
    id: 'yearly',
    title: 'Yearly',
    fallbackPrice: '$29.99',
    per: '/year',
    billingUnit: 'year',
    subscriptionLength: '1 year',
    trialDays: 7,
    packageTypes: ['ANNUAL'],
    identifiers: ['$rc_annual', 'annual', 'yearly', 'divi_plus_yearly', 'divi_plus_annual'],
  },
  {
    id: 'lifetime',
    title: 'Lifetime',
    fallbackPrice: '$39.99',
    per: '',
    billingUnit: '',
    subscriptionLength: '',
    trialDays: 0,
    packageTypes: ['LIFETIME'],
    identifiers: ['$rc_lifetime', 'lifetime', 'divi_plus_lifetime'],
  },
];

/** Free-trial label from a store intro offer, e.g. "7-day free trial". Paid intros are not trials. */
export function freeTrialLabel(intro: IntroOffer | null | undefined): string | null {
  if (!intro || intro.price !== 0 || intro.periodNumberOfUnits <= 0) return null;
  const n = intro.periodNumberOfUnits;
  switch (intro.periodUnit.toUpperCase()) {
    case 'DAY':
      return `${n}-day free trial`;
    case 'WEEK':
      return `${n}-week free trial`;
    case 'MONTH':
      return `${n}-month free trial`;
    case 'YEAR':
      return `${n}-year free trial`;
    default:
      return null;
  }
}

function idsMatch(pkg: OfferPackage, identifiers: string[]): boolean {
  const have = new Set([pkg.identifier, pkg.product.identifier].map((id) => id.toLowerCase()));
  return identifiers.some((id) => have.has(id.toLowerCase()));
}

function matchesPlan(pkg: OfferPackage, def: PlanDefinition): boolean {
  return def.packageTypes.includes(pkg.packageType) || idsMatch(pkg, def.identifiers);
}

function viewFor(def: PlanDefinition, pkg: OfferPackage | null): PlanView {
  const renews = def.id !== 'lifetime';
  const trialText = pkg
    ? freeTrialLabel(pkg.product.introPrice)
    : def.trialDays > 0
      ? `${def.trialDays}-day free trial`
      : null;
  const detail = !renews
    ? 'One-time purchase. Does not auto-renew.'
    : trialText
      ? `${trialText}, then auto-renews`
      : 'Auto-renews until you cancel';
  return {
    id: def.id,
    title: def.title,
    priceString: pkg?.product.priceString || def.fallbackPrice,
    per: def.per,
    billingUnit: def.billingUnit,
    subscriptionLength: def.subscriptionLength,
    trialText,
    detail,
    renews,
    usingFallback: !pkg,
  };
}

/**
 * Map store packages onto the four Divi Plus plans.
 * `current` is the active RevenueCat offering (package type or known id).
 * `rest` is every other offering, matched by known product id only so add-on
 * subscriptions are not treated as Divi Plus.
 */
export function resolvePlans<T extends OfferPackage>(current: T[], rest: T[] = []): { plan: PlanView; pkg: T | null }[] {
  return PLANS.map((def) => {
    const pkg = current.find((p) => matchesPlan(p, def)) ?? rest.find((p) => idsMatch(p, def.identifiers)) ?? null;
    return { plan: viewFor(def, pkg), pkg };
  });
}

export function purchaseLabel(plan: PlanView): string {
  if (!plan.renews) return `Buy lifetime — ${plan.priceString}`;
  if (plan.trialText) return `Start ${plan.trialText}`;
  return `Subscribe — ${plan.priceString}${plan.per}`;
}

/** Subscription terms shown next to the purchase button. Lifetime has no trial and does not renew. */
export function renewalDisclosure(plan: PlanView): string {
  if (!plan.renews) {
    return `Divi Plus Lifetime is a one-time purchase of ${plan.priceString}. It is not a subscription, it does not auto-renew, and it does not include a free trial. Payment is charged to your Apple ID account at confirmation of purchase.`;
  }
  const price = `${plan.priceString} per ${plan.billingUnit}`;
  const length = `Subscription length: ${plan.subscriptionLength}.`;
  const renew = 'The subscription renews automatically unless you cancel at least 24 hours before the end of the current period. Your Apple ID account is charged for renewal within 24 hours before the period ends. You can manage or cancel in your App Store account settings.';
  if (plan.trialText) {
    return `Divi Plus ${plan.title} includes a ${plan.trialText}, then ${price}. ${length} After the free trial, payment is charged to your Apple ID account and the subscription renews automatically unless you cancel at least 24 hours before the trial or the current period ends. Your account is charged for renewal within 24 hours before the period ends. You can manage or cancel in your App Store account settings. Any unused portion of a free trial is forfeited when you purchase a subscription.`;
  }
  return `Divi Plus ${plan.title} is ${price}. ${length} Payment is charged to your Apple ID account at confirmation of purchase. ${renew}`;
}
