// Holiday Rush: a seasonal event from Dec 18 to Jan 2 (Pacific day keys, like
// the Daily). Snow and string lights at the booth window, a card on home, and
// three commendations for crossers processed during it (rewards in the locker).
// Cosmetic only: scores, rules and seeded runs are unchanged.

/** Whether the Pacific day key ("YYYY-MM-DD") is in Holiday Rush. */
export function isHoliday(dayKey: string): boolean {
  const m = Number(dayKey.slice(5, 7));
  const d = Number(dayKey.slice(8, 10));
  return (m === 12 && d >= 18) || (m === 1 && d <= 2);
}

/** The season a holiday day belongs to: "2026" for Dec 18, 2026 to Jan 2, 2027. */
export function holidayKey(dayKey: string): string {
  const y = Number(dayKey.slice(0, 4));
  return String(Number(dayKey.slice(5, 7)) === 1 ? y - 1 : y);
}

/** Days left in Holiday Rush, counting today (0 when it's not on). */
export function holidayDaysLeft(dayKey: string): number {
  if (!isHoliday(dayKey)) return 0;
  const y = Number(holidayKey(dayKey));
  const end = Date.UTC(y + 1, 0, 2);
  const now = Date.UTC(Number(dayKey.slice(0, 4)), Number(dayKey.slice(5, 7)) - 1, Number(dayKey.slice(8, 10)));
  return Math.round((end - now) / 86400000) + 1;
}

/** Crossers processed during every Holiday Rush so far. */
export function holidayCrossers(holiday: Record<string, number> | undefined): number {
  return Object.values(holiday ?? {}).reduce((t, v) => t + (Number(v) || 0), 0);
}
