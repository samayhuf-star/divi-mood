import { addDays, averageCycle, cycleInfoFor, DEFAULT_SETTINGS } from './cycle';
import {
  averagePeriodLength,
  cycleHistory,
  deletePeriod,
  markPeriodEnded,
  markPeriodStarted,
  periodsFromFlows,
  predictedCycleLength,
  setPeriodRange,
  toggleFlowDay,
} from './periods';
import type { Flow } from '../theme';

describe('periodsFromFlows', () => {
  it('groups contiguous bleed days and ignores spotting gaps', () => {
    const flows: Record<string, Flow> = {
      '2026-12-01': 'light',
      '2026-12-02': 'medium',
      '2026-12-03': 'heavy',
      '2026-12-05': 'spotting',
      '2026-12-29': 'medium',
      '2026-12-30': 'light',
    };
    expect(periodsFromFlows(flows)).toEqual([
      { start: '2026-12-01', end: '2026-12-03', length: 3 },
      { start: '2026-12-29', end: '2026-12-30', length: 2 },
    ]);
  });
});

describe('manual period edits', () => {
  it('marks a period started with seeded length across month boundary', () => {
    const next = markPeriodStarted({}, '2026-01-30', 5);
    expect(next['2026-01-30']).toBe('light');
    expect(next['2026-02-01']).toBe('medium');
    expect(next['2026-02-03']).toBe('light');
    expect(periodsFromFlows(next)[0]).toEqual({ start: '2026-01-30', end: '2026-02-03', length: 5 });
  });

  it('ends a period early and clears later bleed days', () => {
    let flows = markPeriodStarted({}, '2026-03-01', 6);
    flows = markPeriodEnded(flows, '2026-03-03');
    expect(periodsFromFlows(flows)).toEqual([{ start: '2026-03-01', end: '2026-03-03', length: 3 }]);
    expect(flows['2026-03-04']).toBeUndefined();
    expect(flows['2026-03-06']).toBeUndefined();
  });

  it('edits a past period range and deletes it', () => {
    let flows = setPeriodRange({}, '2026-04-01', '2026-04-04');
    flows = setPeriodRange(flows, '2026-04-02', '2026-04-05', '2026-04-01');
    expect(periodsFromFlows(flows)).toEqual([{ start: '2026-04-02', end: '2026-04-05', length: 4 }]);
    flows = deletePeriod(flows, '2026-04-02');
    expect(periodsFromFlows(flows)).toEqual([]);
  });

  it('toggles individual flow days', () => {
    let flows = toggleFlowDay({}, '2026-05-01', 'medium');
    expect(flows['2026-05-01']).toBe('medium');
    flows = toggleFlowDay(flows, '2026-05-01', null);
    expect(flows['2026-05-01']).toBeUndefined();
  });
});

describe('predictions after edits', () => {
  it('falls back to entered cycle length with fewer than 2 real cycles', () => {
    expect(predictedCycleLength(['2026-12-05'], 30)).toBe(30);
    expect(averageCycle(['2026-12-05'], 30)).toBe(30);
  });

  it('uses average of recent real cycles once there are 2+', () => {
    const starts = ['2026-09-01', '2026-09-29', '2026-10-30']; // 28 then 31
    expect(predictedCycleLength(starts, 28)).toBe(30);
  });

  it('recalculates next period immediately after logging a new start', () => {
    const starts = ['2026-10-01', '2026-10-29'];
    const before = cycleInfoFor('2026-11-20', starts, DEFAULT_SETTINGS)!;
    expect(before.nextPeriod).toBe('2026-11-26');

    const afterStarts = [...starts, '2026-11-24'];
    const after = cycleInfoFor('2026-11-25', afterStarts, DEFAULT_SETTINGS)!;
    expect(after.cycleStart).toBe('2026-11-24');
    expect(after.nextPeriod).toBe(addDays('2026-11-24', predictedCycleLength(afterStarts, 28)));
  });

  it('handles irregular cycles and timezone-safe month edges', () => {
    const irregular = ['2026-06-01', '2026-06-25', '2026-07-28', '2026-08-20'];
    const info = cycleInfoFor('2026-09-01', irregular, { ...DEFAULT_SETTINGS, cycleLength: 28 })!;
    expect(info.uncertain).toBe(true);
    expect(info.cycleLength).toBe(predictedCycleLength(irregular, 28));
    // Feb leap-year adjacent
    const leap = markPeriodStarted({}, '2024-02-27', 4);
    expect(periodsFromFlows(leap)[0].end).toBe('2024-03-01');
  });

  it('reports cycle history stats', () => {
    const flows = {
      ...markPeriodStarted({}, '2026-09-01', 4),
      ...markPeriodStarted({}, '2026-09-29', 5),
    };
    // merge carefully — second call overwrites keys only for its days
    const merged = { ...markPeriodStarted({}, '2026-09-01', 4), ...Object.fromEntries(
      Object.entries(markPeriodStarted({}, '2026-09-29', 5)),
    ) };
    const hist = cycleHistory(['2026-09-01', '2026-09-29'], merged, DEFAULT_SETTINGS);
    expect(hist.avgCycle).toBe(28);
    expect(hist.avgPeriod).toBe(averagePeriodLength(merged, 5));
    expect(hist.cycles.length).toBe(2);
    expect(flows).toBeTruthy();
  });
});
