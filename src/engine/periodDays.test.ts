import { cycleInfoFor, DEFAULT_SETTINGS } from './cycle';
import {
  applyGlobalPeriodDays,
  draftChanged,
  effectiveTypicalLength,
  logPeriodEndOnDay,
  logPeriodStartDays,
  migrateOverlongPeriodFlows,
  togglePeriodEditDay,
} from './periodDays';
import { markPeriodStarted, periodsFromFlows } from './periods';
describe('period grouping and auto-close', () => {
  it('prefills typical length but not beyond today', () => {
    const start = '2099-01-01';
    const today = '2099-01-03';
    const flows = logPeriodStartDays({}, start, { ...DEFAULT_SETTINGS, periodLength: 5 }, today);
    expect(periodsFromFlows(flows)).toEqual([{ start, end: today, length: 3 }]);
  });

  it('migration caps spans longer than 10 days', () => {
    const flows: Record<string, import('../theme').Flow> = {};
    for (let i = 0; i < 20; i++) flows[`2025-11-${String(6 + i).padStart(2, '0')}`] = 'medium';
    const next = migrateOverlongPeriodFlows(flows, DEFAULT_SETTINGS);
    const span = periodsFromFlows(next)[0];
    expect(span.length).toBe(5);
    expect(span.start).toBe('2025-11-06');
    expect(span.end).toBe('2025-11-10');
  });

  it('period ends today trims future bleed in span', () => {
    let flows = logPeriodStartDays({}, '2026-03-01', DEFAULT_SETTINGS, '2026-03-10');
    flows = logPeriodEndOnDay(flows, '2026-03-03');
    expect(periodsFromFlows(flows)).toEqual([{ start: '2026-03-01', end: '2026-03-03', length: 3 }]);
  });
});

describe('edit draft toggle and save', () => {
  it('first tap pre-fills typical days', () => {
    const today = '2026-06-20';
    let draft = new Set<string>();
    draft = togglePeriodEditDay(draft, '2026-06-05', 5, today);
    expect([...draft].sort()).toEqual([
      '2026-06-05', '2026-06-06', '2026-06-07', '2026-06-08', '2026-06-09',
    ]);
  });

  it('draftChanged detects edits', () => {
    const a = new Set(['2026-01-01']);
    const b = new Set(['2026-01-01', '2026-01-02']);
    expect(draftChanged(a, b)).toBe(true);
    expect(draftChanged(a, new Set(a))).toBe(false);
  });

  it('applyGlobalPeriodDays recalculates starts for predictions', () => {
    const flows = applyGlobalPeriodDays({}, ['2026-08-01', '2026-08-02', '2026-08-03']);
    const starts = periodsFromFlows(flows).map((s) => s.start);
    expect(starts).toEqual(['2026-08-01']);
    const info = cycleInfoFor('2026-08-15', starts, DEFAULT_SETTINGS)!;
    expect(info.cycleStart).toBe('2026-08-01');
  });
});

describe('markPeriodStarted integration', () => {
  it('uses typical cap via periodDays', () => {
    const next = markPeriodStarted({}, '2026-01-30', 5, '2026-02-03');
    expect(periodsFromFlows(next)[0].length).toBe(5);
  });

  it('effectiveTypicalLength defaults to settings', () => {
    expect(effectiveTypicalLength({}, DEFAULT_SETTINGS)).toBe(5);
  });
});