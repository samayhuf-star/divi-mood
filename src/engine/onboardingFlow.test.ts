import { freshData, migrate } from './persist';
import {
  PASTEL_ONBOARDING_VERSION,
  PASTEL_SLIDES,
  RETIRED_ONBOARDING_TITLES,
  markPastelOnboarding,
  onboardingView,
  shouldShowPastelOnboarding,
} from './onboardingFlow';

describe('pastel onboarding', () => {
  it('renders Meet Divi, the mood intro, and the cycle intro', () => {
    expect(PASTEL_SLIDES.map((s) => s.title)).toEqual(['Meet Divi', 'How are you feeling?', 'Your cycle, softly']);
    expect(PASTEL_SLIDES[0].body).toBe('Your gentle companion for moods and cycles');
    expect(PASTEL_SLIDES[0].cta).toBe('Get started');
    expect(onboardingView(0, false)).toMatchObject({ kind: 'slide', title: 'Meet Divi', cta: 'Get started' });
    expect(onboardingView(1, false).title).toBe('How are you feeling?');
    expect(onboardingView(2, false).body.toLowerCase()).toContain('not medical advice');
    for (const retired of RETIRED_ONBOARDING_TITLES) {
      expect(PASTEL_SLIDES.some((s) => s.title === retired || s.body.includes(retired))).toBe(false);
    }
  });

  it('shows the new intro to fresh installs and to people who only finished the old one', () => {
    expect(shouldShowPastelOnboarding(freshData())).toBe(true);
    const legacy = migrate({
      onboarded: true,
      disclaimerAccepted: true,
      mode: 'self',
      flows: { '2026-04-02': 'medium' },
      moods: { '2026-04-04': 6 },
      settings: { cycleLength: 28, periodLength: 5, lutealLength: 14 },
    });
    expect(legacy.onboarded).toBe(true);
    expect(legacy.profiles[0].moods['2026-04-04']).toBe(6);
    expect(legacy.profiles[0].flows['2026-04-02']).toBe('medium');
    expect(shouldShowPastelOnboarding(legacy)).toBe(true);
  });

  it('keeps saved moods and cycles when the new intro is completed', () => {
    const saved = migrate({
      onboarded: true,
      profiles: [{
        id: 'a', name: 'Me', mode: 'self', irregular: false,
        flows: { '2026-01-01': 'light' },
        moods: { '2026-01-02': 4 },
        notes: { '2026-01-02': 'Quiet' },
        settings: { cycleLength: 28, periodLength: 5, lutealLength: 14 },
      }],
      activeId: 'a',
    });
    const done = markPastelOnboarding(saved);
    expect(done.onboardingVersion).toBe(PASTEL_ONBOARDING_VERSION);
    expect(done.profiles).toEqual(saved.profiles);
    expect(done.profiles[0].moods['2026-01-02']).toBe(4);
    expect(done.profiles[0].flows['2026-01-01']).toBe('light');
    expect(done.profiles[0].notes['2026-01-02']).toBe('Quiet');
    expect(shouldShowPastelOnboarding(done)).toBe(false);
    expect(onboardingView(0, true).kind).toBe('slide');
    expect(onboardingView(5, true).kind).toBe('slide');
  });

  it('remembers a finished intro after the save is read again', () => {
    const saved = migrate({
      onboarded: true,
      onboardingVersion: PASTEL_ONBOARDING_VERSION,
      activeId: 'a',
      profiles: [{
        id: 'a', name: 'Me', mode: 'self', irregular: false,
        flows: { '2026-01-01': 'light' },
        moods: { '2026-01-02': 4 },
        settings: { cycleLength: 28, periodLength: 5, lutealLength: 14 },
      }],
    });
    expect(saved.onboardingVersion).toBe(PASTEL_ONBOARDING_VERSION);
    expect(saved.profiles[0].moods['2026-01-02']).toBe(4);
    expect(shouldShowPastelOnboarding(saved)).toBe(false);
  });

  it('does not use retired titles or medical or AI claims on any intro slide', () => {
    const banned = /artificial intelligence|\bAI\b|diagnos|cure|prescription|pregnant/i;
    for (let step = 0; step < PASTEL_SLIDES.length; step++) {
      const view = onboardingView(step, true);
      expect(RETIRED_ONBOARDING_TITLES).not.toContain(view.title);
      expect(`${view.title} ${view.body}`).not.toMatch(banned);
    }
  });
});
