import { fmt, parse, todayStr, type DateStr } from './cycle';
import { bleedDaysFromFlows } from './periodDays';
import type { Flow } from '../theme';

/** Inclusive month keys YYYY-MM from first logged bleed through current month. */
export function monthsForPeriodEditor(flows: Record<DateStr, Flow>, today: DateStr = todayStr()): DateStr[] {
  const bleed = [...bleedDaysFromFlows(flows)].sort();
  const start = bleed[0] ?? today;
  const end = today;
  const out: DateStr[] = [];
  let cur = parse(start);
  cur = new Date(cur.getFullYear(), cur.getMonth(), 1, 12);
  const endM = parse(end);
  const stop = new Date(endM.getFullYear(), endM.getMonth(), 1, 12);
  while (cur <= stop) {
    out.push(fmt(cur));
    cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1, 12);
  }
  if (out.length === 0) out.push(fmt(new Date(parse(today).getFullYear(), parse(today).getMonth(), 1, 12)));
  return out;
}

export function scrollMonthForFocus(focusDay: DateStr | null, today: DateStr): DateStr {
  const d = focusDay && focusDay <= today ? focusDay : today;
  const p = parse(d);
  return fmt(new Date(p.getFullYear(), p.getMonth(), 1, 12));
}

export function createPeriodEditDraft(flows: Record<DateStr, Flow>): Set<DateStr> {
  return bleedDaysFromFlows(flows);
}