import { completeSetup, freshData, migrate, RESET_KEYS, DATA_KEY, TIPS_KEY, REMINDERS_KEY, LOCK_KEY, ALERTS_KEY } from './persist';

describe('local data compatibility', () => {
  it('keeps a 1.0.0 single-person save: moods, cycle logs, and settings', () => {
    const saved = migrate({
      onboarded: true,
      disclaimerAccepted: true,
      mode: 'partner',
      irregular: true,
      flows: { '2026-04-02': 'medium', '2026-04-03': 'light' },
      moods: { '2026-04-04': 6, '2026-04-05': 1 },
      settings: { cycleLength: 30, periodLength: 4, lutealLength: 14 },
    });
    expect(saved.onboarded).toBe(true);
    expect(saved.disclaimerAccepted).toBe(true);
    expect(saved.profiles).toHaveLength(1);
    const p = saved.profiles[0];
    expect(p.mode).toBe('partner');
    expect(p.name).toBe('Wifey');
    expect(p.irregular).toBe(true);
    expect(p.flows['2026-04-02']).toBe('medium');
    expect(p.moods['2026-04-05']).toBe(1);
    expect(p.settings.cycleLength).toBe(30);
    expect(p.settings.periodLength).toBe(4);
    expect(p.notes).toEqual({});
    expect(p.symptoms).toEqual({});
    expect(saved.activeId).toBe(p.id);
  });

  it('keeps profile saves, including journal notes and the active person', () => {
    const saved = migrate({
      onboarded: true,
      disclaimerAccepted: true,
      activeId: 'b',
      profiles: [
        { id: 'a', name: 'Me', mode: 'self', irregular: false, flows: { '2026-01-01': 'heavy' }, moods: { '2026-01-02': 4 }, settings: { cycleLength: 28, periodLength: 5, lutealLength: 14 } },
        { id: 'b', name: 'Alex', mode: 'partner', irregular: false, flows: {}, moods: { '2026-02-02': 2 }, notes: { '2026-02-02': 'Quiet day' }, settings: { cycleLength: 27, periodLength: 3, lutealLength: 14 } },
      ],
    });
    expect(saved.activeId).toBe('b');
    expect(saved.profiles[0].flows['2026-01-01']).toBe('heavy');
    expect(saved.profiles[0].notes).toEqual({});
    expect(saved.profiles[1].notes['2026-02-02']).toBe('Quiet day');
    expect(saved.profiles[1].moods['2026-02-02']).toBe(2);
    expect(saved.profiles[1].settings.cycleLength).toBe(27);
  });

  it('caps overlong period spans on migrate', () => {
    const long: Record<string, string> = {};
    for (let i = 0; i < 20; i++) long[`2025-11-${String(6 + i).padStart(2, '0')}`] = 'medium';
    const saved = migrate({
      onboarded: true,
      disclaimerAccepted: true,
      activeId: 'a',
      profiles: [{
        id: 'a', name: 'Me', mode: 'self', irregular: false, flows: long, moods: {},
        settings: { cycleLength: 28, periodLength: 5, lutealLength: 14 },
      }],
    });
    const keys = Object.keys(saved.profiles[0].flows).filter((d) => d.startsWith('2025-11-')).sort();
    expect(keys.length).toBe(5);
    expect(keys[0]).toBe('2025-11-06');
    expect(keys[4]).toBe('2025-11-10');
  });

  it('starts fresh when storage is empty or corrupt', () => {
    expect(migrate(null)).toEqual(freshData());
    expect(migrate('nope')).toEqual(freshData());
    expect(migrate({ onboarded: false })).toEqual(freshData());
  });
});

describe('completeSetup', () => {
  const settings = { cycleLength: 28, periodLength: 5, lutealLength: 14 };
  const person = migrate({ onboarded: true, activeId: 'new', profiles: [{ id: 'new', name: 'New', mode: 'self', settings }] }).profiles[0];

  it('keeps every saved person when 1.1.0 users see the intro again', () => {
    const saved = migrate({
      onboarded: true,
      disclaimerAccepted: true,
      onboardingVersion: 2,
      activeId: 'b',
      profiles: [
        { id: 'a', name: 'Me', mode: 'self', flows: { '2026-01-01': 'heavy' }, moods: { '2026-01-02': 4 }, settings },
        { id: 'b', name: 'Alex', mode: 'partner', flows: {}, moods: { '2026-02-02': 2 }, notes: { '2026-02-02': 'Quiet' }, settings },
      ],
    });
    const done = completeSetup(saved, person, 3);
    expect(done.profiles).toEqual(saved.profiles);
    expect(done.activeId).toBe('b');
    expect(done.onboardingVersion).toBe(3);
  });

  it('creates the first person on a new or reset install', () => {
    const done = completeSetup(freshData(), person, 3);
    expect(done.onboarded).toBe(true);
    expect(done.profiles).toEqual([person]);
    expect(done.activeId).toBe('new');
  });
});

describe('reset', () => {
  it('clears the data and tips keys and returns a fresh onboarding state', () => {
    expect(RESET_KEYS).toEqual([DATA_KEY, TIPS_KEY, REMINDERS_KEY, LOCK_KEY, ALERTS_KEY]);
    expect(freshData()).toEqual({ onboarded: false, disclaimerAccepted: false, onboardingVersion: 0, profiles: [], activeId: '' });
  });
});
