import { addDays, diffDays, type DateStr } from './cycle';
import type { PeriodSpan } from './periods';

export type PeriodEditPickStep = 'start' | 'end';

export interface PeriodEditDraft {
  /** Span being edited (stable key for store editPeriod). */
  originalStart: DateStr;
  draftStart: DateStr | null;
  draftEnd: DateStr | null;
  step: PeriodEditPickStep;
}

export function createPeriodEditDraft(span: PeriodSpan): PeriodEditDraft {
  return {
    originalStart: span.start,
    draftStart: span.start,
    draftEnd: span.end,
    step: 'start',
  };
}

/** Apply a calendar tap while editing a period range. Rejects future dates. */
export function applyPeriodEditDayTap(
  draft: PeriodEditDraft,
  day: DateStr,
  today: DateStr,
): PeriodEditDraft | null {
  if (day > today) return null;
  if (draft.step === 'start') {
    return { ...draft, draftStart: day, draftEnd: null, step: 'end' };
  }
  const start = draft.draftStart ?? day;
  if (day < start) {
    return { ...draft, draftStart: day, draftEnd: start, step: 'end' };
  }
  return { ...draft, draftStart: start, draftEnd: day, step: 'end' };
}

export function periodEndFromTypical(start: DateStr, periodLength: number): DateStr {
  return addDays(start, Math.max(0, periodLength - 1));
}

export function spansOverlap(aStart: DateStr, aEnd: DateStr, bStart: DateStr, bEnd: DateStr): boolean {
  return !(aEnd < bStart || bEnd < aStart);
}

/** Returns an error message, or null when the range is valid. */
export function validatePeriodRange(
  start: DateStr,
  end: DateStr,
  today: DateStr,
  spans: PeriodSpan[],
  editingOriginalStart: DateStr,
): string | null {
  if (!start || !end) return 'Tap a start date, then an end date on the calendar.';
  if (end < start) return 'The end date must be on or after the start date.';
  if (start > today || end > today) return 'Period dates cannot be in the future.';
  for (const p of spans) {
    if (p.start === editingOriginalStart) continue;
    if (spansOverlap(start, end, p.start, p.end)) {
      return 'This range overlaps another logged period. Adjust the dates.';
    }
  }
  return null;
}

export function isInInclusiveRange(day: DateStr, start: DateStr | null, end: DateStr | null): boolean {
  if (!start) return false;
  const endDay = end ?? start;
  if (endDay < start) return day === start || day === endDay;
  return day >= start && day <= endDay;
}

export function draftRangeDays(draft: PeriodEditDraft): number | null {
  if (!draft.draftStart || !draft.draftEnd) return null;
  return diffDays(draft.draftEnd, draft.draftStart) + 1;
}