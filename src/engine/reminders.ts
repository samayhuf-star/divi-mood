// Pure planners for cycle reminders. The phone only schedules the result.
import { addDays, averageCycle, cleanStarts, cycleInfoFor, todayStr, type CycleSettings, type DateStr } from './cycle';
import { LATE_AFTER } from './late';

export interface ReminderPerson {
  name: string;
  mode: 'self' | 'partner';
  starts: DateStr[];
  settings: CycleSettings;
}

export interface ReminderPrefs {
  /** Period expected in N days (default 2). */
  periodExpected: boolean;
  periodExpectedDays: number;
  periodStartDay: boolean;
  fertileWindow: boolean;
  lateCheckIn: boolean;
  dailyLog: boolean;
  dailyLogHour: number;
  dailyLogMinute: number;
  pill: boolean;
  pillHour: number;
  pillMinute: number;
  /** Existing mood-change style alerts. */
  moodAlerts: boolean;
  tips: boolean;
}

export const DEFAULT_REMINDER_PREFS: ReminderPrefs = {
  periodExpected: true,
  periodExpectedDays: 2,
  periodStartDay: true,
  fertileWindow: true,
  lateCheckIn: true,
  dailyLog: true,
  dailyLogHour: 20,
  dailyLogMinute: 0,
  pill: false,
  pillHour: 9,
  pillMinute: 0,
  moodAlerts: true,
  tips: true,
};

export interface PlannedReminder {
  date: DateStr;
  hour: number;
  minute: number;
  kind: 'periodExpected' | 'periodStart' | 'fertile' | 'late' | 'dailyLog' | 'pill';
  title: string;
  body: string;
  name: string;
}

function who(p: ReminderPerson): string {
  return p.mode === 'self' ? 'your' : `${p.name}'s`;
}

/** Next expected period start from logged history. */
export function nextExpectedPeriod(starts: DateStr[], settings: CycleSettings, from: DateStr = todayStr()): DateStr | null {
  const s = cleanStarts(starts);
  if (s.length === 0) return null;
  const avg = averageCycle(s, settings.cycleLength);
  let next = addDays(s[s.length - 1], avg);
  while (next < from) next = addDays(next, avg);
  return next;
}

export function planPeriodReminders(
  people: ReminderPerson[],
  prefs: ReminderPrefs,
  from: DateStr = todayStr(),
  horizon = 60,
): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (const p of people) {
    if (p.starts.length === 0) continue;
    const next = nextExpectedPeriod(p.starts, p.settings, from);
    if (!next) continue;
    const self = p.mode === 'self';

    if (prefs.periodExpected) {
      const n = Math.max(1, Math.min(7, prefs.periodExpectedDays | 0));
      const date = addDays(next, -n);
      if (date >= from) {
        out.push({
          date, hour: 10, minute: 0, kind: 'periodExpected', name: p.name,
          title: `Divi: period in ${n} day${n === 1 ? '' : 's'}`,
          body: self
            ? `A gentle heads-up: your period may start in about ${n} day${n === 1 ? '' : 's'}. General estimate, not medical advice.`
            : `${p.name}'s period may start in about ${n} day${n === 1 ? '' : 's'}. General estimate, not medical advice.`,
        });
      }
    }

    if (prefs.periodStartDay && next >= from) {
      out.push({
        date: next, hour: 9, minute: 0, kind: 'periodStart', name: p.name,
        title: `Divi: ${who(p)} period may start today`,
        body: self
          ? 'Log when it starts so predictions stay accurate. General estimate, not medical advice.'
          : `Log ${p.name}'s start when you know it. General estimate, not medical advice.`,
      });
    }

    if (prefs.fertileWindow) {
      const info = cycleInfoFor(next, p.starts, p.settings);
      if (info) {
        // Heads-up the day before the fertile window opens for the upcoming cycle
        const fertileStart = info.fertileStart < from
          ? addDays(info.fertileStart, info.cycleLength)
          : info.fertileStart;
        const ovulation = info.ovulationDate < from
          ? addDays(info.ovulationDate, info.cycleLength)
          : info.ovulationDate;
        const head = addDays(fertileStart, -1);
        if (head >= from && head <= addDays(from, horizon)) {
          out.push({
            date: head, hour: 10, minute: 0, kind: 'fertile', name: p.name,
            title: 'Divi: fertile window ahead',
            body: self
              ? `Your fertile window may open tomorrow (ovulation around ${ovulation}). General estimate, not birth control.`
              : `${p.name}'s fertile window may open tomorrow. General estimate, not birth control.`,
          });
        }
      }
    }

    if (prefs.lateCheckIn) {
      for (const late of [LATE_AFTER + 1, 7]) {
        const date = addDays(next, late);
        if (date < from || date > addDays(from, horizon)) continue;
        out.push({
          date, hour: 10, minute: 0, kind: 'late', name: p.name,
          title: `Divi: ${who(p)} period is ${late} days late`,
          body: self
            ? 'A general estimate: this cycle is past the date Divi expected. Cycles can shift. Not medical advice.'
            : `A general estimate: ${p.name}'s cycle is past the expected date. Not medical advice.`,
        });
      }
    }
  }
  return out.sort((a, b) => (a.date + String(a.hour).padStart(2, '0')).localeCompare(b.date + String(b.hour).padStart(2, '0')));
}

/** Daily log reminders for the next `days` evenings. */
export function planDailyLogReminders(
  prefs: ReminderPrefs,
  from: DateStr = todayStr(),
  days = 14,
): PlannedReminder[] {
  if (!prefs.dailyLog) return [];
  const out: PlannedReminder[] = [];
  for (let i = 0; i < days; i++) {
    out.push({
      date: addDays(from, i),
      hour: prefs.dailyLogHour,
      minute: prefs.dailyLogMinute,
      kind: 'dailyLog',
      name: 'you',
      title: 'Divi: daily check-in',
      body: 'Log mood, symptoms, or flow for today when you have a moment.',
    });
  }
  return out;
}

/** Optional pill reminders for the next `days` mornings. */
export function planPillReminders(
  prefs: ReminderPrefs,
  from: DateStr = todayStr(),
  days = 14,
): PlannedReminder[] {
  if (!prefs.pill) return [];
  const out: PlannedReminder[] = [];
  for (let i = 0; i < days; i++) {
    out.push({
      date: addDays(from, i),
      hour: prefs.pillHour,
      minute: prefs.pillMinute,
      kind: 'pill',
      name: 'you',
      title: 'Divi: pill reminder',
      body: 'Time for your pill, if you take one.',
    });
  }
  return out;
}

export function mergeReminderPrefs(raw: unknown): ReminderPrefs {
  const d = DEFAULT_REMINDER_PREFS;
  if (!raw || typeof raw !== 'object') return { ...d };
  const r = raw as Partial<ReminderPrefs>;
  return {
    periodExpected: typeof r.periodExpected === 'boolean' ? r.periodExpected : d.periodExpected,
    periodExpectedDays: typeof r.periodExpectedDays === 'number' ? Math.max(1, Math.min(7, Math.round(r.periodExpectedDays))) : d.periodExpectedDays,
    periodStartDay: typeof r.periodStartDay === 'boolean' ? r.periodStartDay : d.periodStartDay,
    fertileWindow: typeof r.fertileWindow === 'boolean' ? r.fertileWindow : d.fertileWindow,
    lateCheckIn: typeof r.lateCheckIn === 'boolean' ? r.lateCheckIn : d.lateCheckIn,
    dailyLog: typeof r.dailyLog === 'boolean' ? r.dailyLog : d.dailyLog,
    dailyLogHour: typeof r.dailyLogHour === 'number' ? Math.max(0, Math.min(23, Math.round(r.dailyLogHour))) : d.dailyLogHour,
    dailyLogMinute: typeof r.dailyLogMinute === 'number' ? Math.max(0, Math.min(59, Math.round(r.dailyLogMinute))) : d.dailyLogMinute,
    pill: typeof r.pill === 'boolean' ? r.pill : d.pill,
    pillHour: typeof r.pillHour === 'number' ? Math.max(0, Math.min(23, Math.round(r.pillHour))) : d.pillHour,
    pillMinute: typeof r.pillMinute === 'number' ? Math.max(0, Math.min(59, Math.round(r.pillMinute))) : d.pillMinute,
    moodAlerts: typeof r.moodAlerts === 'boolean' ? r.moodAlerts : d.moodAlerts,
    tips: typeof r.tips === 'boolean' ? r.tips : d.tips,
  };
}
