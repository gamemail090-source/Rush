// Merging saves from several devices (and Play's conflict copies).
// Progress only ever grows, so each number takes the highest value seen:
// nothing earned on any device is lost, and replaying an old save can't
// lower anything. Preferences (desk, CRT colour, Shift rule book) take the
// most recently changed copy.
import { ContractState, mergeContracts } from "../game/contracts";
import type { Cosmetics } from "../cosmetics";
import { DEFAULT_COSMETICS } from "../cosmetics";
import type { ShiftRules } from "../game/types";
import { DEFAULT_SHIFT_RULES } from "../game/types";
import type { Progress } from "../state/progress";
import { DEFAULT_PROGRESS, keptObsidian } from "../state/progress";
import { CAREER_LENGTH } from "../game/career";

export const SAVE_VERSION = 1;

export interface CloudSave {
  v: number;
  progress: Progress;
  trainingDone: boolean;
  cosmetics: Cosmetics;
  shiftRules: ShiftRules;
  prefsAt: number; // when cosmetics/shiftRules last changed (epoch ms)
}

const num = (x: unknown) => (typeof x === "number" && isFinite(x) && x > 0 ? x : 0);

function numMap(x: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (x && typeof x === "object") for (const [k, v] of Object.entries(x as Record<string, unknown>)) if (num(v) > 0) out[k] = num(v);
  return out;
}

function maxMap(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
  return out;
}

// Bitmasks (story beats seen): keep every bit either device has.
function orMap(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = ((out[k] ?? 0) | v) >>> 0;
  return out;
}

/** Fills gaps in a save read from the cloud (older versions, partial data). Null if unusable. */
export function normalizeSave(raw: unknown): CloudSave | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<CloudSave>;
  if (typeof r.v === "number" && r.v > SAVE_VERSION) {
    // Written by a newer app version: still merge what we understand.
  }
  const p = (r.progress ?? {}) as Partial<Progress>;
  const best = { ...DEFAULT_PROGRESS.best };
  for (const k of Object.keys(best) as (keyof Progress["best"])[]) best[k] = num(p.best?.[k]);
  return {
    v: SAVE_VERSION,
    progress: {
      xp: num(p.xp),
      totalCases: num(p.totalCases),
      correctCases: num(p.correctCases),
      best,
      bestOverall: num(p.bestOverall),
      dailyBest:
        p.dailyBest && typeof p.dailyBest.date === "string" ? { date: p.dailyBest.date, score: num(p.dailyBest.score) } : null,
      processed: num(p.processed),
      detains: num(p.detains),
      dailyDays: num(p.dailyDays),
      lastDailyDay: typeof p.lastDailyDay === "string" ? p.lastDailyDay : null,
      dailyStreak: num(p.dailyStreak),
      bestDailyStreak: num(p.bestDailyStreak),
      wantedCaught: num(p.wantedCaught),
      bribesRefused: num(p.bribesRefused),
      forgersCaught: num(p.forgersCaught),
      impostorsCaught: num(p.impostorsCaught),
      microCaught: num(p.microCaught),
      printsCaught: num(p.printsCaught),
      contracts: cleanContracts(p.contracts),
      forgerFinale: p.forgerFinale === true,
      snaps: num(p.snaps),
      runs: num(p.runs),
      perfectRuns: num(p.perfectRuns),
      rushHours: num(p.rushHours),
      nations: numMap(p.nations),
      career: Array.from({ length: CAREER_LENGTH }, (_, i) => Math.min(3, num(Array.isArray(p.career) ? p.career[i] : 0))),
      seasons: numMap(p.seasons),
      holiday: numMap(p.holiday),
      regulars: numMap(p.regulars),
      regularSeen: numMap(p.regularSeen),
      ringCaught: num(p.ringCaught),
      ringDays: numMap(p.ringDays),
      ferrymanCaught: p.ferrymanCaught === true,
      obsidianKept: keptObsidian(p),
    },
    trainingDone: !!r.trainingDone,
    cosmetics: { ...DEFAULT_COSMETICS, ...(r.cosmetics ?? {}) },
    shiftRules: { ...DEFAULT_SHIFT_RULES, ...(r.shiftRules ?? {}) },
    prefsAt: num(r.prefsAt),
  };
}

// A cloud copy's contracts, checked field by field (anything odd is dropped).
function cleanContracts(c: any): ContractState | undefined {
  if (!c || typeof c !== "object" || typeof c.day !== "string") return undefined;
  return {
    day: c.day,
    got: numMap(c.got),
    done: Array.isArray(c.done) ? c.done.filter((x: unknown) => typeof x === "string") : [],
    bonus: c.bonus === true,
  };
}

function laterDay(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return a >= b ? a : b; // YYYY-MM-DD sorts as text
}

function mergeDailyBest(a: Progress["dailyBest"], b: Progress["dailyBest"]): Progress["dailyBest"] {
  if (!a) return b;
  if (!b) return a;
  if (a.date !== b.date) return a.date > b.date ? a : b;
  return a.score >= b.score ? a : b;
}

export function mergeProgress(a: Progress, b: Progress): Progress {
  const best = { ...a.best };
  for (const k of Object.keys(best) as (keyof Progress["best"])[]) best[k] = Math.max(a.best[k] ?? 0, b.best[k] ?? 0);
  // Cases and correct cases move together so accuracy stays a real figure.
  const cases = a.totalCases >= b.totalCases ? a : b;
  // The streak belongs to whichever save played the latest Daily Rush.
  const la = a.lastDailyDay ?? "", lb = b.lastDailyDay ?? "";
  const streakFrom = la === lb ? (a.dailyStreak >= b.dailyStreak ? a : b) : la > lb ? a : b;
  return {
    xp: Math.max(a.xp, b.xp),
    totalCases: cases.totalCases,
    correctCases: cases.correctCases,
    best,
    bestOverall: Math.max(a.bestOverall, b.bestOverall),
    dailyBest: mergeDailyBest(a.dailyBest, b.dailyBest),
    processed: Math.max(a.processed, b.processed),
    detains: Math.max(a.detains, b.detains),
    dailyDays: Math.max(a.dailyDays, b.dailyDays),
    lastDailyDay: laterDay(a.lastDailyDay, b.lastDailyDay),
    dailyStreak: streakFrom.dailyStreak ?? 0,
    bestDailyStreak: Math.max(a.bestDailyStreak ?? 0, b.bestDailyStreak ?? 0, streakFrom.dailyStreak ?? 0),
    wantedCaught: Math.max(a.wantedCaught ?? 0, b.wantedCaught ?? 0),
    bribesRefused: Math.max(a.bribesRefused ?? 0, b.bribesRefused ?? 0),
    forgersCaught: Math.max(a.forgersCaught ?? 0, b.forgersCaught ?? 0),
    impostorsCaught: Math.max(a.impostorsCaught ?? 0, b.impostorsCaught ?? 0),
    microCaught: Math.max(a.microCaught ?? 0, b.microCaught ?? 0),
    printsCaught: Math.max(a.printsCaught ?? 0, b.printsCaught ?? 0),
    contracts: mergeContracts(a.contracts, b.contracts),
    forgerFinale: !!(a.forgerFinale || b.forgerFinale),
    snaps: Math.max(a.snaps ?? 0, b.snaps ?? 0),
    runs: Math.max(a.runs ?? 0, b.runs ?? 0),
    perfectRuns: Math.max(a.perfectRuns ?? 0, b.perfectRuns ?? 0),
    rushHours: Math.max(a.rushHours ?? 0, b.rushHours ?? 0),
    nations: maxMap(a.nations ?? {}, b.nations ?? {}),
    career: Array.from({ length: CAREER_LENGTH }, (_, i) => Math.max(a.career?.[i] ?? 0, b.career?.[i] ?? 0)),
    seasons: maxMap(a.seasons ?? {}, b.seasons ?? {}),
    holiday: maxMap(a.holiday ?? {}, b.holiday ?? {}),
    regulars: maxMap(a.regulars ?? {}, b.regulars ?? {}),
    regularSeen: orMap(a.regularSeen ?? {}, b.regularSeen ?? {}),
    // pages found on different days on different devices add up
    ringCaught: Math.max(
      a.ringCaught ?? 0,
      b.ringCaught ?? 0,
      Object.values(maxMap(a.ringDays ?? {}, b.ringDays ?? {})).reduce((t, n) => t + n, 0),
    ),
    ringDays: maxMap(a.ringDays ?? {}, b.ringDays ?? {}),
    ferrymanCaught: !!(a.ferrymanCaught || b.ferrymanCaught),
    obsidianKept: !!(a.obsidianKept || b.obsidianKept),
  };
}

export function mergeSaves(a: CloudSave, b: CloudSave): CloudSave {
  const prefs = b.prefsAt > a.prefsAt ? b : a;
  return {
    v: SAVE_VERSION,
    progress: mergeProgress(a.progress, b.progress),
    trainingDone: a.trainingDone || b.trainingDone,
    cosmetics: prefs.cosmetics,
    shiftRules: prefs.shiftRules,
    prefsAt: prefs.prefsAt,
  };
}

export function sameSave(a: CloudSave, b: CloudSave): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
