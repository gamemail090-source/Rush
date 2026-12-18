// Decides which Play Games achievements a finished run earns. Pure logic
// (tested in tools/sim.ts); reportAchievements() sends them to Play.
import { RunSummary } from "../game/types";
import { rankedTier } from "../game/scoring";
import { AchievementKey } from "./ids";
import type { Progress } from "../state/progress";
import { CAREER_LENGTH } from "../game/career";
import { REGULARS } from "../game/regulars";
import { POSTCARD_AFTER } from "../game/postcards";
import { LEDGER_PAGES, ledgerPagesFound } from "../game/ferryman";
import { NATIONS } from "../game/data";
import { pagesAt } from "../game/book";

export interface Lifetime {
  processed: number; // all-time crossers processed
  detains: number; // all-time correct detains
  dailyDays: number; // different days a Daily Rush was finished
}

export interface AchievementUpdate {
  unlock: AchievementKey[];
  steps: Partial<Record<AchievementKey, number>>; // incremental: absolute progress
}

const TIER_ORDER = ["BRONZE", "IRON", "SILVER", "GOLD", "OBSIDIAN"];

/** `p` is the player's progress after the run (1.0 achievements read it; older callers can leave it out). */
export function achievementsFor(run: RunSummary, life: Lifetime, p?: Progress): AchievementUpdate {
  const unlock: AchievementKey[] = [];
  const rushLike = run.mode === "rush" || run.mode === "daily";
  if (rushLike) {
    unlock.push("on_duty");
    if (run.processed >= 25) unlock.push("rush_25");
    if (run.processed >= 40) unlock.push("rush_40");
    if (run.processed >= 60) unlock.push("rush_60");
    const mistakes = run.totalCases - (run.cleanCases ?? run.correctCases);
    if (mistakes === 0 && run.processed >= 20) unlock.push("by_the_book");
    if (run.rushHours > 0) unlock.push("rush_hour");
  }
  if (run.mode === "ranked") {
    const t = TIER_ORDER.indexOf(rankedTier(run.score).name);
    if (t >= 2) unlock.push("ranked_silver");
    if (t >= 3) unlock.push("ranked_gold");
    if (t >= 4) unlock.push("ranked_obsidian");
  }
  // 1.0
  if ((run.caught?.wanted ?? 0) > 0) unlock.push("caught_wanted");
  if ((run.caught?.ferryman ?? 0) > 0) unlock.push("ferryman");
  if (p) {
    if (p.dailyStreak >= 7 || p.bestDailyStreak >= 7) unlock.push("week_of_duty");
    if (p.forgerFinale) unlock.push("forger_finale");
    if (p.ferrymanCaught) unlock.push("ferryman");
    if (ledgerPagesFound(p.ringCaught ?? 0) >= LEDGER_PAGES.length) unlock.push("river_ledger");
    if (p.career.length >= CAREER_LENGTH && p.career.slice(0, CAREER_LENGTH).every((x) => x > 0)) unlock.push("senior_inspector");
    const calls = p.regulars ?? {};
    if (REGULARS.some((r) => (calls[r.id] ?? 0) >= POSTCARD_AFTER)) unlock.push("pen_pal");
    if (REGULARS.every((r) => (calls[r.id] ?? 0) >= POSTCARD_AFTER)) unlock.push("everyones_inspector");
    if (pagesAt(p.nations ?? {}, NATIONS, 0) >= NATIONS.length) unlock.push("full_book");
  }
  return {
    unlock: [...new Set(unlock)],
    steps: {
      ...(p ? { incorruptible: Math.min(p.bribesRefused ?? 0, 25) } : {}),
      paper_pusher: Math.min(life.processed, 250),
      iron_gate_veteran: Math.min(life.processed, 2500),
      watchlist: Math.min(life.detains, 50),
      regular: Math.min(life.dailyDays, 7),
    },
  };
}
