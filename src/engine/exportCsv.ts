import { moodName, type DateStr, type MoodLevel } from './cycle';
import { SYMPTOM_IDS, type DaySymptoms } from './symptoms';
import type { Flow } from '../theme';

export interface ExportRowInput {
  flows: Record<DateStr, Flow>;
  moods: Record<DateStr, MoodLevel>;
  notes: Record<DateStr, string>;
  symptoms: Record<DateStr, DaySymptoms>;
}

function csvEscape(v: string): string {
  if (/[",\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

/** Build a privacy-friendly CSV of local day logs. */
export function buildDayLogCsv(input: ExportRowInput): string {
  const dates = new Set([
    ...Object.keys(input.flows),
    ...Object.keys(input.moods),
    ...Object.keys(input.notes),
    ...Object.keys(input.symptoms),
  ]);
  const sorted = [...dates].sort();
  const header = ['date', 'flow', 'mood', 'mood_name', 'energy', ...SYMPTOM_IDS, 'notes'].join(',');
  const lines = sorted.map((d) => {
    const mood = input.moods[d];
    const sym = input.symptoms[d];
    const flags = SYMPTOM_IDS.map((id) => (sym?.flags?.[id] ? '1' : ''));
    return [
      d,
      input.flows[d] ?? '',
      mood ?? '',
      mood ? moodName(mood) : '',
      sym?.energy ?? '',
      ...flags,
      csvEscape(input.notes[d] ?? ''),
    ].join(',');
  });
  return [header, ...lines].join('\n');
}
