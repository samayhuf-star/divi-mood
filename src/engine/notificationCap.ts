/**
 * Cap helpful cycle notifications to a few per calendar day so local scheduling
 * and any OneSignal push campaigns do not stack into spam.
 */

/** Up to three helpful cycle/mood nudges per day (typically two–three). */
export const MAX_HELPFUL_NOTIFICATIONS_PER_DAY = 3;
export const TARGET_HELPFUL_NOTIFICATIONS_PER_DAY = 2;

/** Kinds that count toward the daily helpful cap (period / fertile / mood check-in). */
export const HELPFUL_KINDS = ['periodExpected', 'periodStart', 'fertile', 'dailyLog', 'mood'] as const;
export type HelpfulKind = (typeof HELPFUL_KINDS)[number];

const PRIORITY: Record<string, number> = {
  periodExpected: 0,
  fertile: 1,
  dailyLog: 2,
  mood: 2,
  periodStart: 3,
  late: 4,
  pill: 5,
  tip: 6,
  headsUp: 7,
};

export interface DatedNote {
  date: string;
  kind: string;
}

/**
 * Keep at most `maxPerDay` helpful notifications per date.
 * Higher-priority kinds win; non-helpful kinds pass through unchanged.
 */
export function capNotificationsPerDay<T extends DatedNote>(
  items: T[],
  maxPerDay = MAX_HELPFUL_NOTIFICATIONS_PER_DAY,
): T[] {
  const helpful = new Set<string>(HELPFUL_KINDS);
  const byDate = new Map<string, T[]>();
  const passthrough: T[] = [];

  for (const item of items) {
    if (!helpful.has(item.kind)) {
      passthrough.push(item);
      continue;
    }
    const list = byDate.get(item.date) ?? [];
    list.push(item);
    byDate.set(item.date, list);
  }

  const capped: T[] = [];
  for (const [, list] of byDate) {
    list.sort((a, b) => (PRIORITY[a.kind] ?? 99) - (PRIORITY[b.kind] ?? 99));
    capped.push(...list.slice(0, maxPerDay));
  }

  return [...capped, ...passthrough].sort((a, b) => a.date.localeCompare(b.date));
}
