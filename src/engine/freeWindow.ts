/** The paywall close button appears after this delay. */
export const PAYWALL_CLOSE_DELAY_MS = 3000;

/**
 * Free mode, as approved on 2 Dec 2026: once the first paywall is closed, free mode stays on
 * with no time limit. Mood log, period calendar, journal and sharing stay open. The estimate
 * meter, the 7-day notes and tips, and Partner open the paywall.
 */
export type FreeState = 'loading' | 'none' | 'active';

/** startedAt: when the first paywall was closed (ms), null if never. undefined while storage loads. */
export function freeState(startedAt: number | null | undefined): FreeState {
  if (startedAt === undefined) return 'loading';
  if (startedAt === null || !Number.isFinite(startedAt)) return 'none';
  return 'active';
}

/** Tabs open in free mode. Partner opens the paywall. */
export const FREE_TABS = ['home', 'calendar', 'journal', 'settings'] as const;
export const isFreeTab = (tab: string) => (FREE_TABS as readonly string[]).includes(tab);
