// What the onboarding screen is allowed to show. Pure, so tests can lock the redesigned flow.

export const PASTEL_ONBOARDING_VERSION = 2;

export interface OnboardingSlide {
  id: 'meet' | 'moods' | 'cycle';
  title: string;
  body: string;
  cta: string;
}

/** The only intro screens. Legacy slide titles must not come back. */
export const PASTEL_SLIDES: OnboardingSlide[] = [
  {
    id: 'meet',
    title: 'Meet Divi',
    body: 'Your gentle companion for moods and cycles',
    cta: 'Get started',
  },
  {
    id: 'moods',
    title: 'How are you feeling?',
    body: 'Pick a mood and Divi remembers it on this phone. Feeling Spicy, calm days, and Bring Chocolate Now all belong here.',
    cta: 'Continue',
  },
  {
    id: 'cycle',
    title: 'Your cycle, softly',
    body: 'See mood, energy and flow in one calm place. Dates are general estimates, not medical advice.',
    cta: 'Continue',
  },
];

/** Copy from the pre-1.1 onboarding. The live flow must not render these. */
export const RETIRED_ONBOARDING_TITLES = [
  'Six moods, one penguin',
  'Never get caught off guard',
  'Share it, privately',
];

export function shouldShowPastelOnboarding(data: { onboardingVersion?: number }): boolean {
  return (data.onboardingVersion ?? 0) < PASTEL_ONBOARDING_VERSION;
}

/** Marks the new intro done. Profiles, moods, and cycle logs stay as they are. */
export function markPastelOnboarding<T extends { onboardingVersion?: number; profiles?: unknown; moods?: unknown; flows?: unknown }>(data: T): T {
  return { ...data, onboardingVersion: PASTEL_ONBOARDING_VERSION };
}

export type OnboardingKind = 'slide' | 'who' | 'setup' | 'plus';

/** The screen for a step. Existing people only see the three pastel slides. */
export function onboardingView(step: number, introOnly: boolean): { kind: OnboardingKind; title: string; body: string; cta: string } {
  const slide = PASTEL_SLIDES[Math.min(Math.max(step, 0), PASTEL_SLIDES.length - 1)];
  if (introOnly || step < PASTEL_SLIDES.length) {
    const current = PASTEL_SLIDES[step] ?? slide;
    return { kind: 'slide', title: current.title, body: current.body, cta: current.cta };
  }
  if (step === PASTEL_SLIDES.length) {
    return { kind: 'who', title: 'Who is this for?', body: 'Start with one person. You can add more later, each with their own penguin.', cta: 'Continue' };
  }
  if (step === PASTEL_SLIDES.length + 1) {
    return { kind: 'setup', title: 'Set up your cycle', body: 'Rough answers are fine. Divi settles in as you log real days.', cta: 'Continue' };
  }
  return {
    kind: 'plus',
    title: 'What you get',
    body: 'The basics stay free. Divi Plus is an optional trial. General estimates, not medical advice.',
    cta: 'Continue with free version',
  };
}
