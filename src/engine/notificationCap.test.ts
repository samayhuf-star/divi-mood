import { MAX_HELPFUL_NOTIFICATIONS_PER_DAY, capNotificationsPerDay } from './notificationCap';

describe('capNotificationsPerDay', () => {
  it('keeps at most three helpful notes on the same day', () => {
    const capped = capNotificationsPerDay([
      { date: '2026-03-01', kind: 'periodExpected' },
      { date: '2026-03-01', kind: 'fertile' },
      { date: '2026-03-01', kind: 'dailyLog' },
      { date: '2026-03-01', kind: 'mood' },
      { date: '2026-03-01', kind: 'periodStart' },
    ]);
    expect(capped).toHaveLength(MAX_HELPFUL_NOTIFICATIONS_PER_DAY);
    expect(capped.map((n) => n.kind)).toEqual(['periodExpected', 'fertile', 'dailyLog']);
  });

  it('does not drop tips or pill reminders from the helpful cap', () => {
    const capped = capNotificationsPerDay([
      { date: '2026-03-01', kind: 'periodExpected' },
      { date: '2026-03-01', kind: 'fertile' },
      { date: '2026-03-01', kind: 'dailyLog' },
      { date: '2026-03-01', kind: 'tip' },
      { date: '2026-03-01', kind: 'pill' },
    ]);
    expect(capped.filter((n) => n.kind === 'tip' || n.kind === 'pill')).toHaveLength(2);
    expect(capped.filter((n) => n.kind !== 'tip' && n.kind !== 'pill')).toHaveLength(3);
  });

  it('caps each day independently', () => {
    const capped = capNotificationsPerDay([
      { date: '2026-03-01', kind: 'periodExpected' },
      { date: '2026-03-01', kind: 'fertile' },
      { date: '2026-03-01', kind: 'dailyLog' },
      { date: '2026-03-01', kind: 'mood' },
      { date: '2026-03-02', kind: 'dailyLog' },
      { date: '2026-03-02', kind: 'mood' },
    ]);
    expect(capped.filter((n) => n.date === '2026-03-01')).toHaveLength(3);
    expect(capped.filter((n) => n.date === '2026-03-02')).toHaveLength(2);
  });
});
