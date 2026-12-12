// 0.5 Daily contracts: three small goals a day, the same for everyone (picked
// from the Pacific day key), worked towards by any run except Practice. Each
// pays XP when it's done; all three pay a bonus. Pure data and functions, so
// tools/sim.ts can test them.
import type { RunSummary } from "./types";
import { DAILY_MEDALS } from "./daily";

export interface ContractDef {
  id: string;
  icon: string;
  /** "sum" adds up over the day's runs; "max" takes the best single run. */
  kind: "sum" | "max";
  targets: number[]; // one is picked per day
  text: (n: number) => string;
  measure: (s: RunSummary) => number;
}

const specials = (s: RunSummary) => {
  const c = s.caught;
  if (!c) return 0;
  return (c.wanted ?? 0) + (c.bribes ?? 0) + (c.forger ?? 0) + (c.impostors ?? 0) + (c.micro ?? 0) + (c.prints ?? 0);
};

export const CONTRACTS: ContractDef[] = [
  { id: "detain", icon: "handcuffs", kind: "sum", targets: [4, 6, 8], text: (n) => `DETAIN ${n} criminals`, measure: (s) => s.detains },
  { id: "snaps", icon: "flash", kind: "sum", targets: [5, 8, 12], text: (n) => `Make ${n} SNAP CALLS`, measure: (s) => s.snaps ?? 0 },
  { id: "process", icon: "account-multiple-check", kind: "sum", targets: [25, 40, 60], text: (n) => `Process ${n} crossers`, measure: (s) => s.processed },
  { id: "specials", icon: "incognito", kind: "sum", targets: [2, 3, 4], text: (n) => `Catch ${n} special crossers`, measure: specials },
  { id: "streak", icon: "fire", kind: "max", targets: [8, 12, 15], text: (n) => `Reach a streak of ${n} in one run`, measure: (s) => s.maxStreak },
  { id: "clean", icon: "check-decagram", kind: "sum", targets: [1, 2], text: (n) => (n === 1 ? "Finish a run at 90% accuracy or better" : `Finish ${n} runs at 90% accuracy or better`), measure: (s) => (s.totalCases >= 5 && s.accuracy >= 0.9 ? 1 : 0) },
  { id: "runs", icon: "stamper", kind: "sum", targets: [3, 5], text: (n) => `Finish ${n} runs`, measure: () => 1 },
  { id: "rushhour", icon: "lightning-bolt", kind: "sum", targets: [1, 2], text: (n) => (n === 1 ? "Start a RUSH HOUR" : `Start ${n} RUSH HOURS`), measure: (s) => s.rushHours ?? 0 },
  { id: "daily", icon: "calendar-today", kind: "max", targets: [1], text: () => `Earn a medal in today's Daily Rush`, measure: (s) => (s.mode === "daily" && s.score >= DAILY_MEDALS[0].min ? 1 : 0) },
  { id: "ranked", icon: "trophy-outline", kind: "max", targets: [10, 15], text: (n) => `Process ${n} in one Ranked run`, measure: (s) => (s.mode === "ranked" ? s.score : 0) },
];

export const CONTRACT_XP = 150;
export const ALL_CONTRACTS_XP = 250;

export interface TodaysContract {
  id: string;
  target: number;
}

export interface ContractState {
  day: string;
  got: Record<string, number>; // progress towards each of today's contracts
  done: string[]; // contracts paid out today
  bonus: boolean; // the all-three bonus has been paid
}

function hash(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/** Today's three contracts: the same on every device. */
export function contractsFor(day: string): TodaysContract[] {
  const pool = CONTRACTS.slice();
  const out: TodaysContract[] = [];
  let h = hash(`contracts:${day}`);
  while (out.length < 3 && pool.length) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
    const def = pool.splice(h % pool.length, 1)[0];
    // At most one mode-specific contract a day, so any mode can clear the rest.
    if ((def.id === "daily" || def.id === "ranked") && out.some((c) => c.id === "daily" || c.id === "ranked")) continue;
    out.push({ id: def.id, target: def.targets[(h >>> 8) % def.targets.length] });
  }
  return out;
}

export function contractDef(id: string): ContractDef | undefined {
  return CONTRACTS.find((c) => c.id === id);
}

export function freshContracts(day: string): ContractState {
  return { day, got: {}, done: [], bonus: false };
}

/** The day's state (a new day starts fresh). */
export function contractsOn(state: ContractState | undefined, day: string): ContractState {
  return state && state.day === day ? state : freshContracts(day);
}

/** Progress after a run, and the XP it pays. */
export function applyContracts(state0: ContractState | undefined, summary: RunSummary, day: string): { state: ContractState; xp: number; completed: string[] } {
  const state = contractsOn(state0, day);
  if (summary.mode === "practice") return { state, xp: 0, completed: [] };
  const got = { ...state.got };
  const done = state.done.slice();
  const completed: string[] = [];
  for (const c of contractsFor(day)) {
    const def = contractDef(c.id);
    if (!def || done.includes(c.id)) continue;
    const v = def.measure(summary);
    got[c.id] = def.kind === "sum" ? (got[c.id] ?? 0) + v : Math.max(got[c.id] ?? 0, v);
    if (got[c.id] >= c.target) {
      done.push(c.id);
      completed.push(c.id);
    }
  }
  let xp = completed.length * CONTRACT_XP;
  let bonus = state.bonus;
  if (!bonus && done.length >= 3) {
    bonus = true;
    xp += ALL_CONTRACTS_XP;
  }
  return { state: { day, got, done, bonus }, xp, completed };
}

/** Cloud merge: the later day wins; the same day takes the furthest progress. */
export function mergeContracts(a: ContractState | undefined, b: ContractState | undefined): ContractState | undefined {
  if (!a) return b;
  if (!b) return a;
  if (a.day !== b.day) return a.day > b.day ? a : b;
  const got: Record<string, number> = { ...a.got };
  for (const [k, v] of Object.entries(b.got)) got[k] = Math.max(got[k] ?? 0, v);
  return { day: a.day, got, done: Array.from(new Set([...a.done, ...b.done])), bonus: a.bonus || b.bonus };
}
