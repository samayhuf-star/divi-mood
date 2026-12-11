// Pure period-span helpers for manual logging. Dates are local YYYY-MM-DD strings.
import { addDays, averageCycle, cleanStarts, diffDays, type CycleSettings, type DateStr } from './cycle';
import type { Flow } from '../theme';

export interface PeriodSpan {
  start: DateStr;
  end: DateStr;
  length: number;
}

function isBleed(f: Flow | undefined): boolean {
  return !!f && f !== 'spotting';
}

/** Contiguous bleeding runs (spotting does not extend a period). */
export function periodsFromFlows(flows: Record<DateStr, Flow>): PeriodSpan[] {
  const days = Object.keys(flows).filter((d) => isBleed(flows[d])).sort();
  if (days.length === 0) return [];
  const out: PeriodSpan[] = [];
  let start = days[0];
  let end = days[0];
  for (let i = 1; i < days.length; i++) {
    if (diffDays(days[i], end) === 1) {
      end = days[i];
    } else {
      out.push({ start, end, length: diffDays(end, start) + 1 });
      start = days[i];
      end = days[i];
    }
  }
  out.push({ start, end, length: diffDays(end, start) + 1 });
  return out;
}

/** Average period length from logged spans; falls back to settings. */
export function averagePeriodLength(flows: Record<DateStr, Flow>, fallback: number): number {
  const spans = periodsFromFlows(flows).slice(-6);
  if (spans.length === 0) return fallback;
  return Math.round(spans.reduce((a, s) => a + s.length, 0) / spans.length);
}

/** Cycle lengths between consecutive period starts, with averages. */
export function cycleHistory(
  starts: DateStr[],
  flows: Record<DateStr, Flow>,
  settings: CycleSettings,
): {
  cycles: { start: DateStr; end: DateStr; cycleLength: number | null; periodLength: number }[];
  avgCycle: number;
  avgPeriod: number;
} {
  const s = cleanStarts(starts);
  const spans = periodsFromFlows(flows);
  const byStart = new Map(spans.map((p) => [p.start, p]));
  const cycles = s.map((start, i) => {
    const span = byStart.get(start) ?? spans.find((p) => Math.abs(diffDays(p.start, start)) < 10);
    const next = s[i + 1];
    const cycleLength = next ? diffDays(next, start) : null;
    return {
      start,
      end: span?.end ?? addDays(start, Math.max(0, settings.periodLength - 1)),
      cycleLength: cycleLength !== null && cycleLength >= 15 && cycleLength <= 60 ? cycleLength : null,
      periodLength: span?.length ?? settings.periodLength,
    };
  }).reverse();
  return {
    cycles,
    avgCycle: averageCycle(s, settings.cycleLength),
    avgPeriod: averagePeriodLength(flows, settings.periodLength),
  };
}

/** Mark `date` as a period start and seed typical bleeding days. */
export function markPeriodStarted(
  flows: Record<DateStr, Flow>,
  date: DateStr,
  periodLength: number,
): Record<DateStr, Flow> {
  const next = { ...flows };
  const len = Math.max(1, Math.min(14, periodLength));
  for (let i = 0; i < len; i++) {
    const d = addDays(date, i);
    if (!isBleed(next[d])) next[d] = i === 0 || i === len - 1 ? 'light' : 'medium';
  }
  return next;
}

/** End the open period on `date` (keep bleed through date, clear later days in that run). */
export function markPeriodEnded(flows: Record<DateStr, Flow>, date: DateStr): Record<DateStr, Flow> {
  const spans = periodsFromFlows(flows);
  const hit = spans.find((p) => diffDays(date, p.start) >= 0 && diffDays(date, p.end) <= 0)
    ?? spans.find((p) => !p.end || diffDays(date, p.start) >= 0 && diffDays(date, p.start) < 20);
  if (!hit) {
    // No open span containing date: treat as ending a run that started recently
    const open = [...spans].reverse().find((p) => diffDays(date, p.start) >= 0 && diffDays(date, p.start) < 20);
    if (!open) return markPeriodStarted(flows, date, 1);
    return trimPeriod(flows, open.start, date);
  }
  return trimPeriod(flows, hit.start, date);
}

function trimPeriod(flows: Record<DateStr, Flow>, start: DateStr, end: DateStr): Record<DateStr, Flow> {
  const next = { ...flows };
  // Ensure bleed on every day from start..end
  for (let i = 0; i <= diffDays(end, start); i++) {
    const d = addDays(start, i);
    if (!isBleed(next[d])) next[d] = 'medium';
  }
  // Clear bleed after end until a gap (next period)
  for (let i = 1; i <= 20; i++) {
    const d = addDays(end, i);
    if (!isBleed(next[d])) break;
    delete next[d];
  }
  return next;
}

/** Replace a period's range. Clears the old span when `prevStart` is set. */
export function setPeriodRange(
  flows: Record<DateStr, Flow>,
  start: DateStr,
  end: DateStr,
  prevStart?: DateStr,
): Record<DateStr, Flow> {
  let next = { ...flows };
  if (prevStart) next = deletePeriod(next, prevStart);
  if (diffDays(end, start) < 0) return next;
  const len = diffDays(end, start) + 1;
  for (let i = 0; i < len; i++) {
    const d = addDays(start, i);
    next[d] = i === 0 || i === len - 1 ? 'light' : 'medium';
  }
  return next;
}

/** Remove every bleeding day in the span that contains `start`. */
export function deletePeriod(flows: Record<DateStr, Flow>, start: DateStr): Record<DateStr, Flow> {
  const spans = periodsFromFlows(flows);
  const hit = spans.find((p) => p.start === start)
    ?? spans.find((p) => Math.abs(diffDays(p.start, start)) < 10);
  if (!hit) return flows;
  const next = { ...flows };
  for (let i = 0; i < hit.length; i++) {
    const d = addDays(hit.start, i);
    if (isBleed(next[d])) delete next[d];
  }
  return next;
}

/** Toggle a single flow day. Passing null clears it. */
export function toggleFlowDay(
  flows: Record<DateStr, Flow>,
  date: DateStr,
  flow: Flow | null,
): Record<DateStr, Flow> {
  const next = { ...flows };
  if (flow) next[date] = flow;
  else delete next[date];
  return next;
}

/**
 * Effective cycle length used for predictions:
 * average of recent real cycles once there are 2+, else the entered setting.
 */
export function predictedCycleLength(starts: DateStr[], fallback: number): number {
  return averageCycle(cleanStarts(starts), fallback);
}
