// Daily Rush goals: personal medals for today's shared run, and a streak of
// days in a row with a finished Daily Rush. The comparison with other players
// is the "better than X% today" line from Play Games (and, from 0.7, the share card).

export type MedalId = "bronze" | "silver" | "gold";

export interface Medal {
  id: MedalId;
  label: string;
  min: number; // crossers processed in today's Daily Rush
  color: string;
  icon: string;
}

// A perfect 90 s run is about 36 crossers (see tools/sim.ts), more with rush hour.
export const DAILY_MEDALS: Medal[] = [
  { id: "bronze", label: "BRONZE", min: 15, color: "#A0522D", icon: "medal-outline" },
  { id: "silver", label: "SILVER", min: 24, color: "#6E7C8A", icon: "medal" },
  { id: "gold", label: "GOLD", min: 32, color: "#B8860B", icon: "trophy" },
];

export function medalFor(score: number): Medal | null {
  let m: Medal | null = null;
  for (const x of DAILY_MEDALS) if (score >= x.min) m = x;
  return m;
}

export function nextMedal(score: number): Medal | null {
  return DAILY_MEDALS.find((x) => score < x.min) ?? null;
}

/** The day before a YYYY-MM-DD key. */
export function prevDayKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d) - 86400000);
  return t.toISOString().slice(0, 10);
}

/** Streak after finishing a Daily Rush on `day` (only call once per new day). */
export function nextStreak(lastDay: string | null, streak: number, day: string): number {
  if (lastDay && lastDay === prevDayKey(day)) return streak + 1;
  return 1;
}

/** The streak to show today: a streak is still alive if the last Daily was today or yesterday. */
export function liveStreak(lastDay: string | null, streak: number, today: string): number {
  if (!lastDay) return 0;
  return lastDay === today || lastDay === prevDayKey(today) ? streak : 0;
}

/** "Better than X% of inspectors" from a leaderboard rank; null when too few scores to mean much. */
export function betterThanPercent(rank: number, total: number): number | null {
  if (!(total >= 10) || !(rank >= 1) || rank > total) return null;
  return Math.max(0, Math.min(99, Math.floor(((total - rank) / total) * 100)));
}

// 1.0: the week strip on the Daily Rush poster. Every 7th day of a streak
// (7, 14, 21…) the Daily pays double XP. XP only: scores and boards unchanged.
export const STREAK_BONUS_EVERY = 7;

export function streakBonusDay(streak: number): boolean {
  return streak > 0 && streak % STREAK_BONUS_EVERY === 0;
}

/** The poster's 7 boxes: how many are filled, whether today is done, and whether today's Daily would pay double. */
export function streakWeek(lastDay: string | null, streak: number, today: string): { filled: number; playedToday: boolean; todayIsBonus: boolean; live: number } {
  const live = liveStreak(lastDay, streak, today);
  const playedToday = lastDay === today;
  if (playedToday) return { filled: ((live - 1) % STREAK_BONUS_EVERY) + 1, playedToday, todayIsBonus: false, live };
  return { filled: live % STREAK_BONUS_EVERY, playedToday, todayIsBonus: streakBonusDay(live + 1), live };
}
