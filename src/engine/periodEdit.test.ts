import { createPeriodEditDraft, monthsForPeriodEditor, scrollMonthForFocus } from './periodEditDays';
import type { Flow } from '../theme';

describe('period edit months', () => {
  it('lists months from first bleed through current month', () => {
    const flows: Record<string, Flow> = { '2026-03-15': 'medium', '2026-05-01': 'light' };
    const months = monthsForPeriodEditor(flows, '2026-06-10');
    expect(months[0]).toMatch(/2026-03/);
    expect(months[months.length - 1]).toMatch(/2026-06/);
  });

  it('creates draft from bleed days', () => {
    const flows: Record<string, Flow> = { '2026-01-01': 'medium', '2026-01-02': 'light' };
    const draft = createPeriodEditDraft(flows);
    expect([...draft].sort()).toEqual(['2026-01-01', '2026-01-02']);
  });

  it('scrollMonthForFocus picks month of focus day', () => {
    expect(scrollMonthForFocus('2026-04-22', '2026-06-01')).toMatch(/^2026-04-/);
    expect(scrollMonthForFocus(null, '2026-06-01')).toMatch(/^2026-06-/);
  });
});