import { cycleInfoFor, type CycleSettings, type DateStr } from '../engine/cycle';
import { isBleedDay } from '../engine/periodDays';
import type { Flow } from '../theme';

export interface CalendarDayVisual {
  loggedPeriod: boolean;
  predictedPeriod: boolean;
  fertile: boolean;
  ovulation: boolean;
  today: boolean;
  hasMood: boolean;
}

export function calendarDayVisual(
  d: DateStr,
  starts: DateStr[],
  flows: Record<DateStr, Flow>,
  settings: CycleSettings,
  today: DateStr,
  moods?: Record<string, number>,
): CalendarDayVisual {
  const logged = isBleedDay(flows, d);
  const info = cycleInfoFor(d, starts, settings);
  let predictedPeriod = false;
  let fertile = false;
  let ovulation = false;
  if (info && !logged) {
    if (info.phase === 'period' && d >= today) predictedPeriod = true;
    else if (d < today && info.phase === 'period') {
      // predicted window in the past without logs — light predicted only if in period phase window
      predictedPeriod = false;
    }
    if (info.phase === 'fertile') fertile = true;
    if (info.phase === 'ovulation') ovulation = true;
  }
  if (info && !logged && d < today) {
    if (info.phase === 'fertile') fertile = true;
    if (info.phase === 'ovulation') ovulation = true;
  }
  return {
    loggedPeriod: logged,
    predictedPeriod: predictedPeriod && !logged,
    fertile: fertile && !logged,
    ovulation: ovulation && !logged,
    today: d === today,
    hasMood: !!moods?.[d],
  };
}

export const CALENDAR_LEGEND = [
  { key: 'logged', label: 'Logged period', loggedPeriod: true },
  { key: 'predicted', label: 'Predicted period', predictedPeriod: true },
  { key: 'fertile', label: 'Fertile window', fertile: true },
  { key: 'ovulation', label: 'Ovulation', ovulation: true },
  { key: 'today', label: 'Today', today: true },
] as const;