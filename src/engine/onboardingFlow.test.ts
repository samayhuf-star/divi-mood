import { freshData, migrate } from './persist';
import {
  ONBOARDING_STEP_COUNT,
  ONBOARDING_VERSION,
  MOOD_GOAL_OPTIONS,
  PASTEL_SLIDES,
  RETIRED_ONBOARDING_TITLES,
  markPastelOnboarding,
  nextOnboardingStep,
  onboardingStepMeta,
  onboardingView,
  shouldShowPastelOnboarding,
} from './onboardingFlow';

describe('onboarding flow v3', () => {
  it('asks new users every question and skips setup questions for people with saved logs', () => {
    expect(nextOnboardingStep(0, 1, false)).toBe(1);
    const next = nextOnboardingStep(0, 1, true);
    expect(onboardingStepMeta(next).kind).toBe('moodGoals');
    expect(nextOnboardingStep(next, -1, true)).toBe(0);
    expect(nextOnboardingStep(9, 1, true)).toBe(9);
  });

  it('has ten guided steps ending at the paywall', () => {
    expect(ONBOARDING_STEP_COUNT).toBe(10);
    expect(onboardingStepMeta(0).kind).toBe('welcome');
    expect(onboardingStepMeta(9).kind).toBe('finish');
    expect(onboardingStepMeta(9).cta.toLowerCase()).toContain('plan');
  });

  it('exposes mood goal options for the goals step', () => {
    expect(MOOD_GOAL_OPTIONS.length).toBeGreaterThanOrEqual(4);
  });

  it('shows the full flow to fresh installs and legacy users below the version', () => {
    expect(shouldShowPastelOnboarding(freshData())).toBe(true);
    const legacy = migrate({
      onboarded: true,
      disclaimerAccepted: true,
      onboardingVersion: 2,
      mode: 'self',
      flows: { '2026-04-02': 'medium' },
      moods: { '2026-04-04': 6 },
      settings: { cycleLength: 28, periodLength: 5, lutealLength: 14 },
    });
    expect(legacy.onboarded).toBe(true);
    expect(shouldShowPastelOnboarding(legacy)).toBe(true);
  });

  it('keeps saved moods and cycles when onboarding is marked complete', () => {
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
    expect(done.onboardingVersion).toBe(ONBOARDING_VERSION);
    expect(done.profiles).toEqual(saved.profiles);
    expect(shouldShowPastelOnboarding(done)).toBe(false);
  });

  it('does not use retired titles or medical or AI claims on steps', () => {
    const banned = /artificial intelligence|\bAI\b|diagnos|cure|prescription|pregnant/i;
    for (let step = 0; step < ONBOARDING_STEP_COUNT; step++) {
      const view = onboardingStepMeta(step);
      expect(RETIRED_ONBOARDING_TITLES).not.toContain(view.title);
      expect(`${view.title} ${view.body}`).not.toMatch(banned);
    }
  });
});

describe('legacy pastel slides (regression)', () => {
  it('still documents the three intro slides for older tests', () => {
    expect(PASTEL_SLIDES.map((s) => s.title)).toEqual(['Meet Divi', 'How are you feeling?', 'Your cycle, softly']);
    expect(onboardingView(0, true)).toMatchObject({ kind: 'slide', title: 'Meet Divi' });
  });
});