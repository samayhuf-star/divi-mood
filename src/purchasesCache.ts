import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  livePaywallPlans,
  type PaywallPlan,
  type PaywallPriceSource,
} from './engine/paywallProducts';

const CACHE_KEY = 'wifeymood.iap.products.v2';

let memoryPlans: PaywallPlan[] | null = null;
let hydrateStarted = false;
const listeners = new Set<(plans: PaywallPlan[], source: PaywallPriceSource) => void>();

function notify(plans: PaywallPlan[], source: PaywallPriceSource): void {
  listeners.forEach((l) => l(plans, source));
}

/** Load persisted live StoreKit prices into memory (non-blocking). Never seeds USD fallbacks. */
export function startProductCacheHydrate(): void {
  if (hydrateStarted) return;
  hydrateStarted = true;
  void (async () => {
    try {
      const raw = await AsyncStorage.getItem(CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PaywallPlan[];
      const live = Array.isArray(parsed) ? livePaywallPlans(parsed) : [];
      if (live.length > 0) {
        memoryPlans = live;
        notify(memoryPlans, 'live');
      }
    } catch { /* corrupt cache */ }
  })();
}

export function subscribePaywallPlans(cb: (plans: PaywallPlan[], source: PaywallPriceSource) => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/**
 * Synchronous read for the paywall. Returns an empty list until live StoreKit
 * products (or a previous live cache) are available — never hardcoded prices.
 */
export function getPaywallPlansSync(): { plans: PaywallPlan[]; source: PaywallPriceSource } {
  if (memoryPlans?.length) return { plans: memoryPlans, source: 'live' };
  return { plans: [], source: 'loading' };
}

export async function persistPaywallPlans(plans: PaywallPlan[]): Promise<void> {
  const live = livePaywallPlans(plans);
  memoryPlans = live;
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(live));
  } catch { /* best-effort */ }
  notify(live, live.length ? 'live' : 'unavailable');
}

export function markPaywallPlansUnavailable(): void {
  notify(memoryPlans ?? [], memoryPlans?.length ? 'live' : 'unavailable');
}
