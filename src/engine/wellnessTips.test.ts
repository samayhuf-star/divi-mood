import { addDays } from './cycle';
import { planWellnessTips, tipGaps, WELLNESS_TIPS } from './wellnessTips';

const banned = /artificial intelligence|\bAI\b|diagnos|cure|prescription|pregnant|birth control/i;

describe('planWellnessTips', () => {
  it('alternates 2-day and 3-day gaps and rotates the queue', () => {
    const tips = planWellnessTips('2026-01-01', '2026-01-01', 28);
    expect(tips.length).toBeGreaterThanOrEqual(8);
    expect(tips[0].date).toBe('2026-01-03');
    expect(tips[1].date).toBe('2026-01-06');
    expect(tips[2].date).toBe('2026-01-08');
    const gaps = tipGaps(tips);
    gaps.forEach((gap, i) => expect(gap).toBe(i % 2 === 0 ? 3 : 2));
    expect(tips[0].index).toBe(0);
    expect(tips[1].index).toBe(1);
    expect(tips[0].title).toBe(WELLNESS_TIPS[0].title);
  });

  it('tops up from the same anchor without restarting the rotation', () => {
    const later = planWellnessTips('2026-01-01', '2026-01-07', 21);
    expect(later[0].date).toBe('2026-01-08');
    expect(later[0].index).toBe(2);
    expect(later.every((t) => t.date > '2026-01-07')).toBe(true);
  });

  it('covers several weeks and stays inside the horizon', () => {
    const tips = planWellnessTips('2026-05-01', '2026-05-01', 28);
    expect(tips[tips.length - 1].date <= addDays('2026-05-01', 28)).toBe(true);
    expect(tips[tips.length - 1].date > addDays('2026-05-01', 14)).toBe(true);
  });

  it('labels every tip as a wellness estimate and makes no medical or AI claim', () => {
    for (const tip of WELLNESS_TIPS) {
      expect(tip.body.toLowerCase()).toContain('not medical advice');
      expect(`${tip.title} ${tip.body}`).not.toMatch(banned);
    }
    const planned = planWellnessTips('2026-03-01', '2026-03-01', 28);
    for (const tip of planned) {
      expect(tip.body.toLowerCase()).toContain('not medical advice');
      expect(tip.hour).toBe(10);
      expect(tip.minute).toBe(30);
    }
  });
});
