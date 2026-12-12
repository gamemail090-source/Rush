// Pure rules for when ads appear and what the daily bonuses do. No React,
// no native calls, so tools/sim.ts can test it.
//
// Interstitials: only between runs, every 2-5 finished runs (random), never
// before a new player's 8th run or during the First Month's first week
// (0.5.1: the playtest showed one mid-tutorial), never right after a Ranked
// promotion, and never for Supporters. Watching a bonus ad also resets the count.
//
// Daily bonuses: three a day (Pacific day, like Daily Rush), each unlocked by
// finishing runs that day. Watch an ad to claim; Supporters claim without one.
// None of them touch scores, rules or rank, so boards stay fair.

export interface AdState {
  totalRuns: number; // runs finished on this install (ever)
  runsSinceAd: number;
  nextAdAt: number; // 2..5
  day: string | null; // Pacific day of runsToday/claimed
  runsToday: number;
  claimed: BonusId[]; // claimed today
}

export const DEFAULT_AD_STATE: AdState = {
  totalRuns: 0,
  runsSinceAd: 0,
  nextAdAt: 3,
  day: null,
  runsToday: 0,
  claimed: [],
};

export const AD_GAP_MIN = 2;
export const AD_GAP_MAX = 5;
export const FIRST_AD_AFTER_RUNS = 8;
/** First Month days 1..N are ad-free (they teach the job). */
export const AD_FREE_CAREER_DAYS = 7;

export function nextGap(rand: () => number = Math.random): number {
  return AD_GAP_MIN + Math.floor(rand() * (AD_GAP_MAX - AD_GAP_MIN + 1));
}

/** Rolls the counters over to a new day if needed. */
export function forDay(s: AdState, day: string): AdState {
  return s.day === day ? s : { ...s, day, runsToday: 0, claimed: [] };
}

export function afterRun(s: AdState, day: string): AdState {
  const d = forDay(s, day);
  return { ...d, totalRuns: d.totalRuns + 1, runsSinceAd: d.runsSinceAd + 1, runsToday: d.runsToday + 1 };
}

export function shouldShowInterstitial(s: AdState, opts: { supporter: boolean; promoted: boolean; careerDay?: number }): boolean {
  if (opts.supporter || opts.promoted) return false;
  if (opts.careerDay && opts.careerDay <= AD_FREE_CAREER_DAYS) return false;
  if (s.totalRuns < FIRST_AD_AFTER_RUNS) return false;
  return s.runsSinceAd >= s.nextAdAt;
}

/** After any ad was shown (interstitial or a bonus ad). */
export function afterAd(s: AdState, rand: () => number = Math.random): AdState {
  return { ...s, runsSinceAd: 0, nextAdAt: nextGap(rand) };
}

// ---------- Daily bonuses ----------

export type BonusId = "stipend" | "overtime" | "loaner";

export interface Bonus {
  id: BonusId;
  runs: number; // runs finished today to unlock
  title: string;
  desc: string;
  icon: string;
}

export const BONUSES: Bonus[] = [
  { id: "stipend", runs: 1, title: "SHIFT STIPEND", desc: "+100 XP now", icon: "cash" },
  { id: "overtime", runs: 3, title: "OVERTIME PAY", desc: "Double XP on your next 3 runs", icon: "clock-plus-outline" },
  { id: "loaner", runs: 6, title: "LOANER DESK", desc: "Use every Ranked desk and CRT colour for 24 hours", icon: "key-variant" },
];

export const STIPEND_XP = 100;
export const OVERTIME_RUNS = 3;
export const LOANER_MS = 24 * 60 * 60 * 1000;

export type BonusStatus = "locked" | "ready" | "claimed";

export function bonusStatus(s: AdState, day: string, b: Bonus): BonusStatus {
  const d = forDay(s, day);
  if (d.claimed.includes(b.id)) return "claimed";
  return d.runsToday >= b.runs ? "ready" : "locked";
}

export function claim(s: AdState, day: string, id: BonusId): AdState {
  const d = forDay(s, day);
  return d.claimed.includes(id) ? d : { ...d, claimed: [...d.claimed, id] };
}

/** Boosts granted by bonuses, kept on the device. */
export interface Boosts {
  doubleXpRuns: number;
  loanerUntil: number; // epoch ms; 0 = none
}

export const DEFAULT_BOOSTS: Boosts = { doubleXpRuns: 0, loanerUntil: 0 };

export function applyBonus(b: Boosts, id: BonusId, now: number): { boosts: Boosts; xp: number } {
  if (id === "stipend") return { boosts: b, xp: STIPEND_XP };
  if (id === "overtime") return { boosts: { ...b, doubleXpRuns: b.doubleXpRuns + OVERTIME_RUNS }, xp: 0 };
  return { boosts: { ...b, loanerUntil: Math.max(b.loanerUntil, now) + LOANER_MS }, xp: 0 };
}

/** XP for a finished run with any Overtime boost applied. */
export function boostedXp(b: Boosts, xp: number): { xp: number; boosted: boolean; boosts: Boosts } {
  if (b.doubleXpRuns <= 0) return { xp, boosted: false, boosts: b };
  return { xp: xp * 2, boosted: true, boosts: { ...b, doubleXpRuns: b.doubleXpRuns - 1 } };
}
