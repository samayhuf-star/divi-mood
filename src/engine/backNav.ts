/** What the Android back button does in the main app. */
export type BackAction = 'closeSheet' | 'goHome' | 'confirmExit' | 'exit';

export function backAction(input: { tab: string; sheetOpen: boolean; confirmExit: boolean }): BackAction {
  if (input.sheetOpen) return 'closeSheet';
  if (input.tab !== 'home') return 'goHome';
  return input.confirmExit ? 'confirmExit' : 'exit';
}
