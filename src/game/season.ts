// Ranked seasons: one per calendar month (Pacific time, like the daily key).
// The season best is the best Ranked run that month; rank unlocks still come
// from the all-time best, so nothing earned is ever taken away.
const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];

export function seasonName(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[(m || 1) - 1]} ${y}`;
}

export function seasonShort(key: string): string {
  const [y, m] = key.split("-").map(Number);
  // 0.5.1: "DEC 2026", not "DEC 26" (read as the 26th of December)
  return `${MONTHS[(m || 1) - 1].slice(0, 3)} ${y}`;
}

/** Days left in the season, counting today. */
export function seasonDaysLeft(dayKey: string): number {
  const [y, m, d] = dayKey.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return last - d + 1;
}

/** Past seasons, newest first (not including the current one). */
export function pastSeasons(seasons: Record<string, number>, current: string, max = 6): { key: string; best: number }[] {
  return Object.keys(seasons)
    .filter((k) => k < current && seasons[k] > 0)
    .sort()
    .reverse()
    .slice(0, max)
    .map((key) => ({ key, best: seasons[key] }));
}
