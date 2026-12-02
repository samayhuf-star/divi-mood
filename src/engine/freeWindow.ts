/** Free mode lasts this many days after the first paywall is closed. Then Divi Plus is required. */
export const FREE_DAYS = 3;
/** The paywall close button appears after this delay. */
export const PAYWALL_CLOSE_DELAY_MS = 3000;

const DAY_MS = 24 * 60 * 60 * 1000;

export type FreeState = 'loading' | 'none' | 'active' | 'over';

/** startedAt: when the first paywall was closed (ms), null if never. undefined while storage loads. */
export function freeState(startedAt: number | null | undefined, now: number): FreeState {
  if (startedAt === undefined) return 'loading';
  if (startedAt === null || !Number.isFinite(startedAt)) return 'none';
  return now - startedAt < FREE_DAYS * DAY_MS ? 'active' : 'over';
}

export function freeDaysLeft(startedAt: number | null | undefined, now: number): number {
  if (startedAt == null) return FREE_DAYS;
  return Math.max(0, Math.ceil((startedAt + FREE_DAYS * DAY_MS - now) / DAY_MS));
}

/** Tabs and actions open in free mode: one person, the daily mood and the cycle calendar. */
export const FREE_TABS = ['home', 'calendar', 'settings'] as const;
export const isFreeTab = (tab: string) => (FREE_TABS as readonly string[]).includes(tab);
