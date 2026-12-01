export function niceDate(d: string): string {
  const dt = new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8)), 12);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function weekdayLetters(date = new Date()): { letter: string; date: string; day: number }[] {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  start.setDate(start.getDate() - start.getDay());
  const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return letters.map((letter, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { letter, date: dateStr, day: d.getDate() };
  });
}
