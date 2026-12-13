import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  fallbackPaywallPlans,
  mergePaywallPlans,
  type PaywallPlan,
  type PaywallPriceSource,
} from './engine/paywallProducts';

const CACHE_KEY = 'wifeymood.iap.products.v1';

let memoryPlans: PaywallPlan[] | null = null;
let hydrateStarted = false;
const listeners = new Set<(plans: PaywallPlan[], source: PaywallPriceSource) => void>();

function notify(plans: PaywallPlan[], source: PaywallPriceSource): void {
  listeners.forEach((l) => l(plans, source));
}

/** Load persisted prices into memory (non-blocking). */
export function startProductCacheHydrate(): void {
  if (hydrateStarted) return;
  hydrateStarted = true;
  void (async () => {
    try {
      const raw = await AsyncStorage.getItem(CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PaywallPlan[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryPlans = mergePaywallPlans(fallbackPaywallPlans(), parsed);
        notify(memoryPlans, 'cache');
      }
    } catch { /* corrupt cache */ }
  })();
}

export function subscribePaywallPlans(cb: (plans: PaywallPlan[], source: PaywallPriceSource) => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** Synchronous read for first paywall frame. */
export function getPaywallPlansSync(): { plans: PaywallPlan[]; source: PaywallPriceSource } {
  if (memoryPlans?.length) return { plans: memoryPlans, source: 'cache' };
  return { plans: fallbackPaywallPlans(), source: 'fallback' };
}

export async function persistPaywallPlans(plans: PaywallPlan[]): Promise<void> {
  memoryPlans = plans;
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(plans));
  } catch { /* best-effort */ }
  notify(plans, 'live');
}