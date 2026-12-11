import { DEFAULT_SETTINGS } from './cycle';
import {
  DEFAULT_REMINDER_PREFS,
  mergeReminderPrefs,
  nextExpectedPeriod,
  planDailyLogReminders,
  planPeriodReminders,
  planPillReminders,
} from './reminders';

const person = {
  name: 'Me',
  mode: 'self' as const,
  starts: ['2026-11-01', '2026-11-29'],
  settings: DEFAULT_SETTINGS,
};

describe('nextExpectedPeriod', () => {
  it('projects forward from the last start using average cycle', () => {
    expect(nextExpectedPeriod(person.starts, DEFAULT_SETTINGS, '2026-12-01')).toBe('2026-12-27');
  });
  it('returns null without history', () => {
    expect(nextExpectedPeriod([], DEFAULT_SETTINGS)).toBeNull();
  });
});

describe('planPeriodReminders', () => {
  it('schedules expected, start-day, fertile, and late nudges', () => {
    const prefs = { ...DEFAULT_REMINDER_PREFS, periodExpectedDays: 2 };
    const out = planPeriodReminders([person], prefs, '2026-12-01');
    const kinds = new Set(out.map((r) => r.kind));
    expect(kinds.has('periodExpected')).toBe(true);
    expect(kinds.has('periodStart')).toBe(true);
    expect(kinds.has('fertile')).toBe(true);
    expect(kinds.has('late')).toBe(true);
    const expected = out.find((r) => r.kind === 'periodExpected')!;
    expect(expected.date).toBe('2026-12-25'); // 2 days before 12-27
  });

  it('respects toggles off', () => {
    const prefs = {
      ...DEFAULT_REMINDER_PREFS,
      periodExpected: false,
      periodStartDay: false,
      fertileWindow: false,
      lateCheckIn: false,
    };
    expect(planPeriodReminders([person], prefs, '2026-12-01')).toEqual([]);
  });
});

describe('daily and pill reminders', () => {
  it('plans daily log and optional pill at chosen times', () => {
    const daily = planDailyLogReminders({ ...DEFAULT_REMINDER_PREFS, dailyLogHour: 21, dailyLogMinute: 30 }, '2026-12-11', 3);
    expect(daily).toHaveLength(3);
    expect(daily[0].hour).toBe(21);
    expect(daily[0].minute).toBe(30);
    expect(planPillReminders({ ...DEFAULT_REMINDER_PREFS, pill: false }, '2026-12-11')).toEqual([]);
    const pills = planPillReminders({ ...DEFAULT_REMINDER_PREFS, pill: true, pillHour: 8 }, '2026-12-11', 2);
    expect(pills).toHaveLength(2);
    expect(pills[0].hour).toBe(8);
  });
});

describe('mergeReminderPrefs', () => {
  it('clamps days and hours', () => {
    const m = mergeReminderPrefs({ periodExpectedDays: 99, dailyLogHour: -1, pillMinute: 80 });
    expect(m.periodExpectedDays).toBe(7);
    expect(m.dailyLogHour).toBe(0);
    expect(m.pillMinute).toBe(59);
  });
});
