import { createPeriodEditDraft, applyPeriodEditDayTap, periodEndFromTypical, validatePeriodRange } from './periodEdit';
import type { PeriodSpan } from './periods';

const spans: PeriodSpan[] = [
  { start: '2026-03-01', end: '2026-03-04', length: 4 },
  { start: '2026-03-28', end: '2026-03-30', length: 3 },
];

describe('period calendar edit', () => {
  it('walks start then end taps', () => {
    let draft = createPeriodEditDraft(spans[0]);
    expect(draft.step).toBe('start');
    draft = applyPeriodEditDayTap(draft, '2026-03-02', '2026-04-01')!;
    expect(draft.draftStart).toBe('2026-03-02');
    expect(draft.draftEnd).toBeNull();
    expect(draft.step).toBe('end');
    draft = applyPeriodEditDayTap(draft, '2026-03-06', '2026-04-01')!;
    expect(draft.draftEnd).toBe('2026-03-06');
  });

  it('rejects future days', () => {
    const draft = createPeriodEditDraft(spans[0]);
    expect(applyPeriodEditDayTap(draft, '2026-05-01', '2026-04-01')).toBeNull();
  });

  it('validates order, future, and overlap', () => {
    expect(validatePeriodRange('2026-03-05', '2026-03-03', '2026-04-01', spans, '2026-03-01')).toMatch(/end/);
    expect(validatePeriodRange('2026-04-02', '2026-04-03', '2026-04-01', spans, '2026-03-01')).toMatch(/future/);
    expect(validatePeriodRange('2026-03-01', '2026-03-05', '2026-04-01', spans, '2026-03-28')).toMatch(/overlap/);
    expect(validatePeriodRange('2026-03-05', '2026-03-07', '2026-04-01', spans, '2026-03-01')).toBeNull();
  });

  it('computes typical period end from start', () => {
    expect(periodEndFromTypical('2026-03-01', 5)).toBe('2026-03-05');
  });
});