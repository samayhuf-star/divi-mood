// Local wellness reminders. Pure planning so it can be unit tested.
// Copy is general wellness guidance only: no medical claims and no AI claims.

import { addDays, diffDays, type DateStr } from './cycle';

export interface WellnessTip {
  title: string;
  body: string;
}

export const WELLNESS_TIPS: WellnessTip[] = [
  {
    title: 'A gentle check-in',
    body: 'How are you feeling today? A quick note in Divi helps you notice your own patterns. Wellness tip, not medical advice.',
  },
  {
    title: 'A softer afternoon',
    body: 'A glass of water and a short pause can make the afternoon kinder. General wellness tip, not medical advice.',
  },
  {
    title: 'Cycle dates are estimates',
    body: 'Period and phase dates in Divi are general estimates from what you log. They are wellness context, not medical advice.',
  },
  {
    title: 'Rest is allowed',
    body: 'If today feels heavy, rest is a fine plan. This reminder is a wellness tip, not medical advice.',
  },
  {
    title: 'A small kindness',
    body: 'A warm drink or a kind message can shift a day. General wellness tip, not medical advice.',
  },
  {
    title: 'Keep it on this phone',
    body: 'Mood and cycle logs stay on this phone. Logging takes a moment. Wellness tip, not medical advice.',
  },
  {
    title: 'Energy rises and falls',
    body: 'Many people notice energy change across a cycle. Divi shows general estimates, not medical advice.',
  },
  {
    title: 'Be extra gentle',
    body: 'The days before a period can feel tender for some people. A general wellness tip, not medical advice.',
  },
  {
    title: 'Fresh-start days',
    body: 'After a period, some people feel ready for new plans. This is a general wellness tip, not medical advice.',
  },
  {
    title: 'Steady and simple',
    body: 'Simple meals, a walk, or an early night are easy wellness habits. Not medical advice.',
  },
  {
    title: 'Log the day you had',
    body: 'There is no wrong mood to log. Divi just keeps the record for you. Wellness tip, not medical advice.',
  },
  {
    title: 'A quiet reminder',
    body: 'Check in with yourself every few days. These notes are general wellness tips, not medical advice.',
  },
];

export interface PlannedTip {
  date: DateStr;
  hour: number;
  minute: number;
  title: string;
  body: string;
  /** Index into WELLNESS_TIPS, stable for this occurrence from the anchor. */
  index: number;
}

/**
 * Rotating tips on an alternating 2-day then 3-day cadence, from `anchor`.
 * Only dates strictly after `from` and within `horizonDays` are returned.
 * Occurrence order stays tied to the anchor, so later top-ups continue the queue.
 */
export function planWellnessTips(anchor: DateStr, from: DateStr, horizonDays = 28): PlannedTip[] {
  const end = addDays(from, horizonDays);
  const out: PlannedTip[] = [];
  let cursor = anchor;
  let i = 0;
  while (i < 48) {
    const gap = i % 2 === 0 ? 2 : 3;
    cursor = addDays(cursor, gap);
    if (cursor > end) break;
    if (diffDays(cursor, from) > 0) {
      const index = i % WELLNESS_TIPS.length;
      const tip = WELLNESS_TIPS[index];
      out.push({ date: cursor, hour: 10, minute: 30, title: tip.title, body: tip.body, index });
    }
    i++;
  }
  return out;
}

/** Gaps between neighboring planned dates follow 2, then 3, repeating. */
export function tipGaps(tips: PlannedTip[]): number[] {
  const gaps: number[] = [];
  for (let i = 1; i < tips.length; i++) gaps.push(diffDays(tips[i].date, tips[i - 1].date));
  return gaps;
}
