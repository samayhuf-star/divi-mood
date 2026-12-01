import { cycleInfoFor, type CycleSettings, type DateStr } from '../engine/cycle';
import type { Flow } from '../theme';

/** Every date gets one of these kinds, so every date has a colour and a legend entry. */
export type Kind = 'period' | 'expected' | 'periodLight' | 'follicular' | 'fertile' | 'ovulation' | 'luteal' | 'pms';

export const KIND_LABEL: Partial<Record<Kind, string>> = {
  period: 'Period', expected: 'Expected', follicular: 'Follicular', fertile: 'Fertile', ovulation: 'Ovulation', luteal: 'Luteal', pms: 'PMS',
};
export const LEGEND_ORDER: Kind[] = ['period', 'expected', 'follicular', 'fertile', 'ovulation', 'luteal', 'pms'];

export const KIND_STYLE: Record<Kind, { bg: string; border?: string; dashed?: boolean; white?: boolean }> = {
  period: { bg: '#F7C2D2' },
  expected: { bg: '#FFFFFF', border: '#F2A8BC', dashed: true },
  periodLight: { bg: '#FDE8EE' },
  follicular: { bg: '#FDECC8' },
  fertile: { bg: '#DDF3D8' },
  ovulation: { bg: '#CDECC4', border: '#8FCB8A' },
  luteal: { bg: '#E4EEF8' },
  pms: { bg: '#EDE4FA' },
};

export function dayKind(d: DateStr, starts: DateStr[], flows: Record<DateStr, Flow>, settings: CycleSettings, today: DateStr): Kind | null {
  if (flows[d] && flows[d] !== 'spotting') return 'period';
  const info = cycleInfoFor(d, starts, settings);
  if (!info) return null;
  switch (info.phase) {
    case 'period': return !flows[d] && d >= today ? 'expected' : 'periodLight';
    case 'ovulation': return 'ovulation';
    case 'fertile': return 'fertile';
    case 'pms': return 'pms';
    case 'luteal': return 'luteal';
    default: return 'follicular';
  }
}
