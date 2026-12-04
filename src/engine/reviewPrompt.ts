/**
 * When to show the system review prompt (Play In-App Review / Apple's StoreKit prompt).
 * Only after a real moment of use: the user has logged their own mood on at least
 * MIN_MOOD_DAYS different days. Asked at most once from the app; the stores also rate-limit it.
 * No question or reward comes before it, as both stores require.
 */
export const MIN_MOOD_DAYS = 3;

export function shouldAskForReview(input: { moodDays: number; alreadyAsked: boolean; entitledOrFree: boolean }): boolean {
  if (input.alreadyAsked) return false;
  if (!input.entitledOrFree) return false;
  return input.moodDays >= MIN_MOOD_DAYS;
}
