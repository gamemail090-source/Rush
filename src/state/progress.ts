// Player progress (XP, bests, lifetime totals). Plain data, no React, so the
// cloud merge and tools/sim.ts can use it.
import type { Mode, RunSummary } from "../game/types";
import { nextStreak, streakBonusDay } from "../game/daily";
import { CAREER_LENGTH } from "../game/career";
import { applyContracts, ContractState } from "../game/contracts";

import { holidayKey, isHoliday } from "../game/holiday";
import { OBSIDIAN_MOVED_SEASON, OLD_OBSIDIAN_AT } from "../game/scoring";

export interface Progress {
  xp: number;
  totalCases: number;
  correctCases: number;
  best: Record<Mode, number>;
  bestOverall: number;
  dailyBest: { date: string; score: number } | null;
  processed: number; // lifetime crossers processed
  detains: number; // lifetime correct detains
  dailyDays: number; // different days a Daily Rush was finished
  lastDailyDay: string | null;
  dailyStreak: number; // days in a row with a finished Daily Rush (ending on lastDailyDay)
  bestDailyStreak: number;
  // Special crossers stopped with DETAIN, and Snap Calls (lifetime).
  wantedCaught: number;
  bribesRefused: number;
  forgersCaught: number;
  impostorsCaught: number;
  microCaught?: number; // 0.4
  printsCaught?: number;
  contracts?: ContractState; // 0.5: today's contracts
  forgerFinale: boolean; // The Forger's Last Job won
  snaps: number;
  runs: number; // runs finished
  perfectRuns: number; // runs of 10+ crossers with no mistakes
  rushHours: number; // rush hours started
  // Nation book: correct calls on each nation's papers (passports, visas, diplomats, minors).
  nations: Record<string, number>;
  // First Month career: best stars (0-3) for each of the 30 days.
  career: number[];
  // Ranked seasons: best Ranked run in each calendar month ("YYYY-MM", Pacific).
  seasons: Record<string, number>;
  // 0.6: crossers processed during each Holiday Rush ("2026" = Dec 2026 to Jan 2027).
  holiday?: Record<string, number>;
  // 0.7: regulars at the window: correct calls on each, and which story beats you've seen (bitmask).
  regulars?: Record<string, number>;
  regularSeen?: Record<string, number>;
  // 0.7: the Second Month's smuggling ring: RIVER MARK manifests stopped, and the Ferryman caught.
  ringCaught?: number;
  // 1.0: River Mark manifests caught on each Second Month day (best run of that day), so
  // replaying a day can't count the same manifests twice.
  ringDays?: Record<string, number>;
  ferrymanCaught?: boolean;
  // 0.7: Obsidian moved from 48 to 70; true if this player reached 48 before the move, so they keep it.
  obsidianKept?: boolean;
}

export const DEFAULT_PROGRESS: Progress = {
  xp: 0,
  totalCases: 0,
  correctCases: 0,
  best: { rush: 0, daily: 0, ranked: 0, shift: 0, practice: 0, career: 0, showdown: 0 },
  bestOverall: 0,
  dailyBest: null,
  processed: 0,
  detains: 0,
  dailyDays: 0,
  lastDailyDay: null,
  dailyStreak: 0,
  bestDailyStreak: 0,
  wantedCaught: 0,
  bribesRefused: 0,
  forgersCaught: 0,
  impostorsCaught: 0,
  forgerFinale: false,
  snaps: 0,
  runs: 0,
  perfectRuns: 0,
  rushHours: 0,
  nations: {},
  career: Array(CAREER_LENGTH).fill(0),
  seasons: {},
};

/** Fills fields missing from older saves. */
export function withDefaults(p: Partial<Progress> | undefined): Progress {
  const src = p ?? {};
  const career = Array.from({ length: CAREER_LENGTH }, (_, i) => Math.max(0, Math.min(3, Number(src.career?.[i]) || 0)));
  return {
    ...DEFAULT_PROGRESS,
    ...src,
    best: { ...DEFAULT_PROGRESS.best, ...(src.best ?? {}) },
    nations: { ...(src.nations ?? {}) },
    seasons: { ...(src.seasons ?? {}) },
    holiday: { ...(src.holiday ?? {}) },
    regulars: { ...(src.regulars ?? {}) },
    regularSeen: { ...(src.regularSeen ?? {}) },
    career,
    obsidianKept: keptObsidian(src),
  };
}

/**
 * Who keeps Obsidian after it moved to 70: anyone with a Ranked run of 48+ in a
 * season before the move. Worked out from `seasons` (which every app version,
 * 0.6 included, keeps through cloud saves), so an older device rewriting the
 * cloud save can't hand Obsidian to a player who only reached 48 later.
 */
export function keptObsidian(src: { obsidianKept?: unknown; seasons?: Record<string, unknown> }): boolean {
  if (src.obsidianKept === true) return true;
  return Object.entries(src.seasons ?? {}).some(([k, v]) => k < OBSIDIAN_MOVED_SEASON && (Number(v) || 0) >= OLD_OBSIDIAN_AT);
}

export function seasonKey(dayKey: string): string {
  return dayKey.slice(0, 7);
}

/** Progress after a finished run. `today` is the Pacific day key (for seasons). */
export function applyRun(p0: Progress, summary: RunSummary, xpGain: number, today: string): Progress {
  const p = withDefaults(p0);
  const best = { ...p.best };
  best[summary.mode] = Math.max(best[summary.mode] ?? 0, summary.score);
  const bestOverall = summary.points > 0 ? Math.max(p.bestOverall, summary.points) : p.bestOverall;
  let dailyBest = p.dailyBest;
  const newDailyDay = summary.mode === "daily" && !!summary.dayKey && summary.dayKey !== p.lastDailyDay;
  if (summary.mode === "daily" && summary.dayKey) {
    if (!dailyBest || dailyBest.date !== summary.dayKey || summary.score > dailyBest.score) {
      dailyBest = { date: summary.dayKey, score: summary.score };
    }
  }
  const streak = newDailyDay ? nextStreak(p.lastDailyDay, p.dailyStreak ?? 0, summary.dayKey as string) : p.dailyStreak ?? 0;

  const nations = { ...p.nations };
  for (const r of summary.results) {
    if (r.nation && (r.outcome === "correct" || r.outcome === "partial")) nations[r.nation] = (nations[r.nation] ?? 0) + 1;
  }
  const career = p.career.slice();
  if (summary.careerDay && summary.stars !== undefined) {
    const i = summary.careerDay - 1;
    if (i >= 0 && i < CAREER_LENGTH) career[i] = Math.max(career[i] ?? 0, summary.stars);
  }
  const seasons = { ...p.seasons };
  if (summary.mode === "ranked") {
    const k = seasonKey(today);
    seasons[k] = Math.max(seasons[k] ?? 0, summary.score);
  }
  const holiday = { ...(p.holiday ?? {}) };
  if (isHoliday(today) && summary.processed > 0) {
    const hk = holidayKey(today);
    holiday[hk] = (holiday[hk] ?? 0) + summary.processed;
  }
  const regulars = { ...(p.regulars ?? {}) };
  const regularSeen = { ...(p.regularSeen ?? {}) };
  for (const r of summary.results) {
    if (!r.regular || r.decision === "timeout") continue;
    // Seen once you've looked at their papers; counted when you made the right call.
    regularSeen[r.regular.id] = ((regularSeen[r.regular.id] ?? 0) | (1 << r.regular.beat)) >>> 0;
    if (r.outcome === "correct" || r.outcome === "partial") regulars[r.regular.id] = (regulars[r.regular.id] ?? 0) + 1;
  }
  const caught = summary.caught ?? { wanted: 0, bribes: 0, forger: 0 };
  const finale = p.forgerFinale || (summary.mode === "showdown" && summary.finale === true);
  // 0.5: today's contracts (their XP is added on top of the run's).
  const con = applyContracts(p.contracts, summary, today);

  return {
    ...p,
    xp: p.xp + xpGain + con.xp,
    totalCases: p.totalCases + summary.totalCases,
    correctCases: p.correctCases + summary.correctCases,
    best,
    bestOverall,
    dailyBest,
    processed: p.processed + summary.processed,
    detains: p.detains + summary.detains,
    dailyDays: newDailyDay ? p.dailyDays + 1 : p.dailyDays,
    lastDailyDay: newDailyDay ? summary.dayKey : p.lastDailyDay,
    dailyStreak: streak,
    bestDailyStreak: Math.max(p.bestDailyStreak ?? 0, streak),
    wantedCaught: p.wantedCaught + caught.wanted,
    bribesRefused: p.bribesRefused + caught.bribes,
    forgersCaught: p.forgersCaught + caught.forger,
    impostorsCaught: p.impostorsCaught + (caught.impostors ?? 0),
    microCaught: (p.microCaught ?? 0) + (caught.micro ?? 0),
    printsCaught: (p.printsCaught ?? 0) + (caught.prints ?? 0),
    contracts: con.state,
    forgerFinale: finale,
    snaps: p.snaps + (summary.snaps ?? 0),
    runs: (p.runs ?? 0) + 1,
    perfectRuns: (p.perfectRuns ?? 0) + (summary.totalCases >= 10 && (summary.cleanCases ?? summary.correctCases) >= summary.totalCases ? 1 : 0),
    rushHours: (p.rushHours ?? 0) + (summary.rushHours ?? 0),
    nations,
    career,
    seasons,
    holiday,
    regulars,
    regularSeen,
    ...ringAfter(p, summary),
    ferrymanCaught: !!p.ferrymanCaught || (summary.caught?.ferryman ?? 0) > 0,
    obsidianKept: !!p.obsidianKept,
  };
}

/** 1.0: this run is a streak's 7th (14th, 21st…) Daily Rush, so its XP doubles. */
export function dailyStreakBonus(p: Progress, summary: RunSummary): boolean {
  const newDailyDay = summary.mode === "daily" && !!summary.dayKey && summary.dayKey !== p.lastDailyDay;
  return newDailyDay && streakBonusDay(nextStreak(p.lastDailyDay, p.dailyStreak ?? 0, summary.dayKey as string));
}

/** 1.0: ledger progress after a run. A career day's manifests count once, at that day's best. */
export function ringAfter(p: Progress, summary: RunSummary): { ringCaught: number; ringDays: Record<string, number> } {
  const now = summary.caught?.ring ?? 0;
  const days = { ...(p.ringDays ?? {}) };
  let total = p.ringCaught ?? 0;
  if (now > 0) {
    if (summary.careerDay) {
      const key = String(summary.careerDay);
      const before = days[key] ?? 0;
      if (now > before) {
        days[key] = now;
        total += now - before;
      }
    } else {
      total += now;
    }
  }
  return { ringCaught: total, ringDays: days };
}
