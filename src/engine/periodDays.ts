// Flo-style period days: logged bleed days grouped into spans; no auto-stretch to today.
import { addDays, diffDays, todayStr, type CycleSettings, type DateStr } from './cycle';
import type { Flow } from '../theme';
import { averagePeriodLength, periodsFromFlows, type PeriodSpan } from './periods';

export const MAX_PERIOD_SPAN_FOR_MIGRATION = 10;

function isBleed(f: Flow | undefined): boolean {
  return !!f && f !== 'spotting';
}

/** Typical bleed length: recent average or setting (clamped 1–10). */
export function effectiveTypicalLength(flows: Record<DateStr, Flow>, settings: CycleSettings): number {
  const raw = averagePeriodLength(flows, settings.periodLength);
  return Math.max(1, Math.min(10, raw || settings.periodLength || 5));
}

/** Caps spans longer than 10 days to typical length from each span start. */
export function migrateOverlongPeriodFlows(
  flows: Record<DateStr, Flow>,
  settings: CycleSettings,
): Record<DateStr, Flow> {
  const good = periodsFromFlows(flows).filter((s) => s.length <= MAX_PERIOD_SPAN_FOR_MIGRATION);
  const typical = good.length > 0
    ? Math.max(1, Math.min(10, Math.round(good.reduce((a, s) => a + s.length, 0) / good.length)))
    : Math.max(1, Math.min(10, settings.periodLength || 5));
  let next = { ...flows };
  for (const span of periodsFromFlows(next)) {
    if (span.length <= MAX_PERIOD_SPAN_FOR_MIGRATION) continue;
    const capEnd = addDays(span.start, typical - 1);
    for (let i = typical; i < span.length; i++) {
      const d = addDays(span.start, i);
      if (isBleed(next[d])) delete next[d];
    }
    // ensure capped run still bleeds through capEnd
    for (let i = 0; i < typical; i++) {
      const d = addDays(span.start, i);
      if (!isBleed(next[d])) next[d] = i === 0 || i === typical - 1 ? 'light' : 'medium';
    }
    if (capEnd < span.end && diffDays(span.end, capEnd) > 0) {
      // clear was handled above
    }
  }
  return next;
}

/** Mark period start: pre-fill typical length but never past today. */
export function logPeriodStartDays(
  flows: Record<DateStr, Flow>,
  date: DateStr,
  settings: CycleSettings,
  today: DateStr = todayStr(),
): Record<DateStr, Flow> {
  const typical = effectiveTypicalLength(flows, settings);
  const next = { ...flows };
  for (let i = 0; i < typical; i++) {
    const d = addDays(date, i);
    if (d > today) break;
    if (!isBleed(next[d])) next[d] = i === 0 || i === typical - 1 ? 'light' : 'medium';
  }
  return next;
}

/** Clear bleed from date through end of its span (period ends today). */
export function logPeriodEndOnDay(flows: Record<DateStr, Flow>, date: DateStr): Record<DateStr, Flow> {
  const spans = periodsFromFlows(flows);
  const span = spans.find((p) => date >= p.start && date <= p.end);
  if (!span) return flows;
  const next = { ...flows };
  for (let i = 0; diffDays(addDays(span.start, i), span.end) <= 0; i++) {
    const d = addDays(span.start, i);
    if (d > date && isBleed(next[d])) delete next[d];
  }
  return next;
}

export function bleedDaysFromFlows(flows: Record<DateStr, Flow>): Set<DateStr> {
  return new Set(Object.keys(flows).filter((d) => isBleed(flows[d])));
}

/** Replace all logged bleed days with exactly `days` (sorted). Spotting untouched. */
export function applyGlobalPeriodDays(
  flows: Record<DateStr, Flow>,
  days: Iterable<DateStr>,
): Record<DateStr, Flow> {
  const want = new Set(days);
  const next = { ...flows };
  for (const d of Object.keys(next)) {
    if (isBleed(next[d]) && !want.has(d)) delete next[d];
  }
  for (const d of want) {
    if (!isBleed(next[d])) next[d] = 'medium';
  }
  return next;
}

function hasAdjacentBleedInSet(set: Set<DateStr>, day: DateStr): boolean {
  return set.has(addDays(day, -1)) || set.has(addDays(day, 1));
}

/** Toggle a period day in the edit draft. First isolated tap pre-fills typical run. */
export function togglePeriodEditDay(
  draft: Set<DateStr>,
  day: DateStr,
  typical: number,
  today: DateStr,
): Set<DateStr> {
  if (day > today) return draft;
  const next = new Set(draft);
  if (next.has(day)) {
    next.delete(day);
    return next;
  }
  const prefill = next.size === 0 || !hasAdjacentBleedInSet(next, day);
  if (prefill) {
    for (let i = 0; i < typical; i++) {
      const d = addDays(day, i);
      if (d > today) break;
      next.add(d);
    }
  } else {
    next.add(day);
  }
  return next;
}

export function draftChanged(original: Set<DateStr>, draft: Set<DateStr>): boolean {
  if (original.size !== draft.size) return true;
  for (const d of original) if (!draft.has(d)) return true;
  return false;
}

/** Display label for a period span: Nov 6 – Nov 10 · 5 days */
export function formatPeriodRow(span: PeriodSpan): string {
  const fmt = (d: DateStr) => {
    const p = d.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[Number(p[1]) - 1]} ${Number(p[2])}`;
  };
  return `${fmt(span.start)} – ${fmt(span.end)} · ${span.length} days`;
}

export function isBleedDay(flows: Record<DateStr, Flow>, d: DateStr): boolean {
  return isBleed(flows[d]);
}