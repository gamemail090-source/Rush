import { Decision, ModeConfig, Outcome, Severity, Special } from "./types";

export const BASE_POINTS = 100;
export const CITATION_BONUS = 60;
export const SPEED_BONUS_MAX = 50;
export const PERFECT_SHIFT_BONUS = 500;
export const TOOL_BONUS = 30;
export const DETAIN_BONUS = 80;
export const WRONGFUL_PENALTY = -150;
export const PARTIAL_FACTOR = 0.5;

// Rush feel: every 5 correct in a row adds time; every 10 starts rush hour,
// a short spell where each crosser counts double. A mistake ends rush hour.
export const COMBO_EVERY = 5;
export const COMBO_BONUS_SECONDS = 2;
export const RUSH_HOUR_EVERY = 10;
export const RUSH_HOUR_SECONDS = 8;
// 0.7: bonus time (combos, Snap Calls, specials) adds at most this many seconds
// to one run, so a fast player's run still ends and scores stay on the board.
export const BONUS_TIME_CAP = 60;

/** Seconds of bonus actually granted, given how much this run has already had. */
export function grantBonusTime(usedSoFar: number, wanted: number): number {
  return Math.max(0, Math.min(wanted, BONUS_TIME_CAP - usedSoFar));
}

// Decide the outcome of a decision given the true severity of the case.
export function judge(severity: Severity, decision: Decision | "timeout"): Outcome {
  if (decision === "timeout") return "mistake";
  if (severity === "clean") {
    if (decision === "clear") return "correct";
    if (decision === "detain") return "wrongful"; // arresting an innocent
    return "mistake"; // needless hold
  }
  if (severity === "paperwork") {
    if (decision === "hold") return "correct";
    if (decision === "detain") return "wrongful"; // over-reach: detaining for paperwork
    return "mistake"; // cleared a faulty document
  }
  // criminal
  if (decision === "detain") return "correct"; // best call
  if (decision === "hold") return "partial"; // still stopped them, fewer points
  return "mistake"; // let a criminal through
}

export function isCorrect(outcome: Outcome): boolean {
  return outcome === "correct" || outcome === "partial";
}

export interface ScoreInput {
  outcome: Outcome;
  severity: Severity;
  decision: Decision | "timeout";
  flaggedCorrect: boolean;
  timeLeft: number;
  timeLimit: number;
  streakAfter: number;
  toolBonus?: number;
}

export interface ScoreBreakdown {
  points: number;
  base: number;
  citation: number;
  detain: number;
  speed: number;
  tool: number;
  penalty: number;
  multiplier: number;
}

export function scoreCase(i: ScoreInput): ScoreBreakdown {
  const zero: ScoreBreakdown = { points: 0, base: 0, citation: 0, detain: 0, speed: 0, tool: 0, penalty: 0, multiplier: 1 };
  if (i.outcome === "mistake") return zero;
  if (i.outcome === "wrongful") return { ...zero, penalty: WRONGFUL_PENALTY, points: WRONGFUL_PENALTY };

  const speed = i.timeLimit > 0 ? Math.round((Math.max(0, i.timeLeft) / i.timeLimit) * SPEED_BONUS_MAX) : 0;
  const multiplier = 1 + Math.min(Math.max(i.streakAfter - 1, 0), 10) * 0.1;

  if (i.outcome === "partial") {
    const base = Math.round(BASE_POINTS * PARTIAL_FACTOR);
    return { ...zero, base, speed, multiplier, points: Math.round((base + speed) * multiplier) };
  }

  // correct
  const base = BASE_POINTS;
  const citation = (i.decision === "hold" || i.decision === "detain") && i.flaggedCorrect ? CITATION_BONUS : 0;
  const detain = i.severity === "criminal" && i.decision === "detain" ? DETAIN_BONUS : 0;
  const tool = i.toolBonus ?? 0;
  const points = Math.round((base + citation + detain + speed + tool) * multiplier);
  return { points, base, citation, detain, speed, tool, penalty: 0, multiplier };
}

export function timeForCase(config: ModeConfig, index: number): number {
  if (!config.timed) return 0;
  // Ranked: 12 s per crosser, one second less every 4 cases, floor 3 s.
  if (config.key === "ranked") return Math.max(3, config.time - Math.floor(index / 4));
  return config.time;
}

export function levelInfo(xp: number): { level: number; into: number; span: number; progress: number; title: string } {
  let level = 1;
  let remaining = xp;
  let span = 300;
  while (remaining >= span) {
    remaining -= span;
    level += 1;
    span = Math.round(span * 1.25);
  }
  return { level, into: remaining, span, progress: span > 0 ? remaining / span : 0, title: rankTitle(level) };
}

export function rankTitle(level: number): string {
  if (level >= 20) return "CHIEF INSPECTOR";
  if (level >= 14) return "SENIOR INSPECTOR";
  if (level >= 9) return "INSPECTOR";
  if (level >= 5) return "DESK OFFICER";
  if (level >= 2) return "CLERK";
  return "RECRUIT";
}

export interface Tier {
  name: string;
  color: string;
  icon: string;
}

// Ranked tiers by crossers processed in one Ranked run.
// 0.7: Obsidian moved from 48 to 70 so it stays rare. Players who reached it
// before keep it (Progress.obsidianKept, see playerTier).
export const OBSIDIAN_AT = 70;
export const OLD_OBSIDIAN_AT = 48;
// Ranked seasons (Pacific months) before this one count for keeping Obsidian. Set to the month 0.7 goes live.
export const OBSIDIAN_MOVED_SEASON = "2027-01";
const TIERS: { max: number; tier: Tier }[] = [
  { max: 10, tier: { name: "BRONZE", color: "#A0522D", icon: "medal-outline" } },
  { max: 20, tier: { name: "IRON", color: "#5F6B73", icon: "shield-outline" } },
  { max: 32, tier: { name: "SILVER", color: "#6E7C8A", icon: "shield-half-full" } },
  { max: OBSIDIAN_AT, tier: { name: "GOLD", color: "#B8860B", icon: "shield-star-outline" } },
  { max: Infinity, tier: { name: "OBSIDIAN", color: "#5B3F8C", icon: "shield-crown-outline" } },
];

export const TIER_NAMES = TIERS.map((t) => t.tier.name);
export const TIER_LIST: Tier[] = TIERS.map((t) => t.tier);
export const TIER_MIN = [0, ...TIERS.slice(0, -1).map((t) => t.max)]; // processed needed for each tier

/** -1 = unranked (no Ranked run yet), 0 = Bronze … 4 = Obsidian. */
export function tierIndex(score: number): number {
  if (score <= 0) return -1;
  return TIERS.findIndex((t) => score < t.max) === -1 ? TIERS.length - 1 : TIERS.findIndex((t) => score < t.max);
}

/** The player's own tier: their best Ranked run, or Obsidian if they earned it under the old line. */
export function playerTier(p: { best?: { ranked?: number }; obsidianKept?: boolean }): number {
  const t = tierIndex(p.best?.ranked ?? 0);
  return p.obsidianKept ? Math.max(t, TIERS.length - 1) : t;
}

export function rankedTier(score: number): Tier {
  return (TIERS.find((t) => score < t.max) ?? TIERS[TIERS.length - 1]).tier;
}

// Snap Call: a correct call within two seconds of the papers landing.
// Rush clock modes: +0.5 s. Points modes: +25 points. Ranked: just the flash.
export const SNAP_SECONDS = 2;
export const SNAP_CLOCK_BONUS = 0.5;
export const SNAP_POINTS = 25;

export function isSnap(outcome: Outcome, elapsedSeconds: number): boolean {
  return outcome === "correct" && elapsedSeconds >= 0 && elapsedSeconds <= SNAP_SECONDS;
}

// Special crossers stopped with DETAIN (HOLD stops them too, but earns no bonus).
export const SPECIAL_BONUS: Record<Special, { seconds: number; points: number; label: string }> = {
  wanted: { seconds: 3, points: 150, label: "WANTED CAUGHT" },
  bribe: { seconds: 2, points: 100, label: "BRIBE REFUSED" },
  forger: { seconds: 5, points: 250, label: "THE FORGER CAUGHT" },
  impostor: { seconds: 3, points: 150, label: "IMPOSTOR CAUGHT" },
  // 0.4
  micro: { seconds: 3, points: 150, label: "MICROPRINT FORGERY" },
  prints: { seconds: 3, points: 150, label: "PRINTS DON'T MATCH" },
  // 0.7: the Second Month's smuggling ring
  ring: { seconds: 3, points: 200, label: "RIVER MARK STOPPED" },
  ferryman: { seconds: 5, points: 400, label: "THE FERRYMAN CAUGHT" },
};
