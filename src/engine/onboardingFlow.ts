// Onboarding screens and version gate. Pure helpers so tests lock the live flow.

/** Bump when the intro / setup flow changes — returning users below this see it again. */
export const ONBOARDING_VERSION = 3;

/** @deprecated Use ONBOARDING_VERSION */
export const PASTEL_ONBOARDING_VERSION = ONBOARDING_VERSION;

export const ONBOARDING_STEP_COUNT = 10;

export type OnboardingStepKind =
  | 'welcome'
  | 'who'
  | 'lastPeriod'
  | 'cycleLength'
  | 'periodLength'
  | 'moodGoals'
  | 'partnerTips'
  | 'valueProps'
  | 'notifications'
  | 'finish';

export interface OnboardingStepMeta {
  /** 1-based step index for analytics (`onboarding_step_N`). */
  index: number;
  kind: OnboardingStepKind;
  title: string;
  body: string;
  cta: string;
}

export interface OnboardingSlide {
  id: 'meet' | 'moods' | 'cycle';
  title: string;
  body: string;
  cta: string;
}

/** Legacy three-slide copy kept for regression tests only. */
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
    body: 'Pick a mood and Divi remembers it on this phone. Feeling Playful, calm days, and Bring Chocolate Now all belong here.',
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

export const MOOD_GOAL_OPTIONS = [
  { id: 'daily', label: 'Log mood daily', body: 'Quick check-ins with Divi the penguin.' },
  { id: 'patterns', label: 'Spot cycle patterns', body: 'See how mood and flow line up over time.' },
  { id: 'partner', label: 'Support someone I love', body: 'Gentle heads-ups and message ideas.' },
  { id: 'calm', label: 'Fewer surprises', body: 'Soft period and fertile-window reminders.' },
] as const;

export type MoodGoalId = (typeof MOOD_GOAL_OPTIONS)[number]['id'];

const STEPS: Omit<OnboardingStepMeta, 'index'>[] = [
  {
    kind: 'welcome',
    title: 'Meet Divi',
    body: 'A warm period and mood tracker that stays on your phone. General estimates — not medical advice.',
    cta: 'Get started',
  },
  {
    kind: 'who',
    title: 'Who is this for?',
    body: 'Start with one person. You can add more later — each gets their own penguin.',
    cta: 'Continue',
  },
  {
    kind: 'lastPeriod',
    title: 'Last period start',
    body: 'Pick the most recent day bleeding started. Rough guesses are fine.',
    cta: 'Continue',
  },
  {
    kind: 'cycleLength',
    title: 'Cycle length',
    body: 'How many days from one period start to the next? Most cycles are about 28 days.',
    cta: 'Continue',
  },
  {
    kind: 'periodLength',
    title: 'Period length',
    body: 'How many days do you usually bleed? Divi uses this for gentle estimates.',
    cta: 'Continue',
  },
  {
    kind: 'moodGoals',
    title: 'What do you want from Divi?',
    body: 'Pick one or more — you can change this anytime.',
    cta: 'Continue',
  },
  {
    kind: 'partnerTips',
    title: 'Partner tips, when you want them',
    body: 'Divi suggests kind messages for today’s cycle phase. Tap to send or copy — nothing is posted for you.',
    cta: 'Continue',
  },
  {
    kind: 'valueProps',
    title: 'Free stays useful',
    body: 'Log periods, moods, and journal notes for free. Divi Mood Pro adds deeper insights, themes, export, and more people.',
    cta: 'Continue',
  },
  {
    kind: 'notifications',
    title: 'Helpful nudges',
    body: 'Allow notifications for up to three gentle reminders a day — period heads-up, fertile window, and a mood check-in. You control each toggle in Settings.',
    cta: 'Turn on notifications',
  },
  {
    kind: 'finish',
    title: 'You are all set',
    body: 'Next, choose Divi Mood Pro if you want the extras — or continue with the free app.',
    cta: 'See plans',
  },
];

const SETUP_KINDS: readonly OnboardingStepKind[] = ['who', 'lastPeriod', 'cycleLength', 'periodLength'];

/** Next step index. People with saved logs skip the setup questions, because their data is kept. */
export function nextOnboardingStep(step: number, dir: 1 | -1, hasSavedData: boolean): number {
  let next = step + dir;
  while (hasSavedData && next > 0 && next < STEPS.length - 1 && SETUP_KINDS.includes(STEPS[next].kind)) next += dir;
  return Math.min(Math.max(next, 0), STEPS.length - 1);
}

export function shouldShowPastelOnboarding(data: { onboardingVersion?: number }): boolean {
  return (data.onboardingVersion ?? 0) < ONBOARDING_VERSION;
}

/** @deprecated alias */
export function shouldShowOnboarding(data: { onboardingVersion?: number }): boolean {
  return shouldShowPastelOnboarding(data);
}

export function markPastelOnboarding<T extends { onboardingVersion?: number; profiles?: unknown; moods?: unknown; flows?: unknown }>(data: T): T {
  return { ...data, onboardingVersion: ONBOARDING_VERSION };
}

export function onboardingStepMeta(step: number): OnboardingStepMeta {
  const clamped = Math.min(Math.max(step, 0), STEPS.length - 1);
  return { index: clamped + 1, ...STEPS[clamped] };
}

/** @deprecated Legacy helper — maps step to kind for older tests. */
export type OnboardingKind = OnboardingStepKind | 'slide' | 'setup' | 'plus';

export function onboardingView(step: number, introOnly: boolean): {
  kind: OnboardingKind;
  title: string;
  body: string;
  cta: string;
} {
  if (introOnly) {
    const slide = PASTEL_SLIDES[Math.min(Math.max(step, 0), PASTEL_SLIDES.length - 1)];
    const current = PASTEL_SLIDES[step] ?? slide;
    return { kind: 'slide', title: current.title, body: current.body, cta: current.cta };
  }
  const meta = onboardingStepMeta(step);
  return { kind: meta.kind, title: meta.title, body: meta.body, cta: meta.cta };
}