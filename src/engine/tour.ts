/** The first-run walkthrough. Each step points at one tab in the bottom bar. */
export type TourStep = { id: string; tab: 'home' | 'calendar' | 'journal' | 'partner' | 'settings'; title: string; body: string };

export const TOUR_VERSION = 1;

export const TOUR_STEPS: TourStep[] = [
  { id: 'home', tab: 'home', title: 'Today with Divi', body: 'Divi shows a likely mood for today. Tap "How are you feeling?" to log the real one, and tap Divi to hear a little sound.' },
  { id: 'calendar', tab: 'calendar', title: 'Your cycle calendar', body: 'Log period days here. Divi learns your rhythm and sketches the month ahead.' },
  { id: 'journal', tab: 'journal', title: 'A private journal', body: 'Jot a quick note on any day. Notes stay on this phone.' },
  { id: 'partner', tab: 'partner', title: 'Partner mode', body: 'With Divi Plus, add someone you care about and see their penguin too.' },
  { id: 'settings', tab: 'settings', title: 'Make it yours', body: 'Reminders, sounds, sharing, rating, and this tour again are all in Settings.' },
];

export function nextTourStep(index: number): number | 'done' {
  return index + 1 >= TOUR_STEPS.length ? 'done' : index + 1;
}
