import { buildDayLogCsv } from './exportCsv';

describe('buildDayLogCsv', () => {
  it('includes header and escaped notes', () => {
    const csv = buildDayLogCsv({
      flows: { '2026-12-05': 'medium' },
      moods: { '2026-12-05': 4 },
      notes: { '2026-12-05': 'Felt okay, "rested"' },
      symptoms: { '2026-12-05': { flags: { cramps: true }, energy: 3 } },
    });
    const lines = csv.split('\n');
    expect(lines[0]).toContain('date,flow,mood');
    expect(lines[1]).toContain('2026-12-05,medium,4');
    expect(lines[1]).toContain('1'); // cramps
    expect(lines[1]).toContain('"Felt okay, ""rested"""');
  });
});
