import { MOODS, moodName } from './cycle';
import { PASTEL_SLIDES } from './onboardingFlow';
import { migrate } from './persist';

const OBJECTIONABLE = /spicy|sexy|horny|nsfw|porn|nude|kink|lust/i;

describe('mood copy and backward-compatible ids', () => {
  it('uses wholesome public mood names while keeping numeric level ids', () => {
    expect(MOODS.map((m) => m.level)).toEqual([6, 5, 4, 3, 2, 1]);
    expect(moodName(6)).toBe('Feeling Playful');
    expect(MOODS.find((m) => m.level === 6)?.short).toBe('Playful');
    for (const mood of MOODS) {
      expect(`${mood.name} ${mood.short}`).not.toMatch(OBJECTIONABLE);
    }
  });

  it('keeps saved mood level 6 after the display name change', () => {
    const saved = migrate({
      onboarded: true,
      profiles: [{
        id: 'a',
        name: 'Me',
        mode: 'self',
        irregular: false,
        flows: {},
        moods: { '2026-04-04': 6 },
        settings: { cycleLength: 28, periodLength: 5, lutealLength: 14 },
      }],
      activeId: 'a',
    });
    expect(saved.profiles[0].moods['2026-04-04']).toBe(6);
    expect(moodName(saved.profiles[0].moods['2026-04-04'] as 6)).toBe('Feeling Playful');
  });

  it('does not keep objectionable mood phrasing in legacy onboarding copy', () => {
    const moodsSlide = PASTEL_SLIDES.find((s) => s.id === 'moods');
    expect(moodsSlide?.body).toContain('Feeling Playful');
    expect(moodsSlide?.body).not.toMatch(OBJECTIONABLE);
  });
});
