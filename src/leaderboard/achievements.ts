// Decides which Play Games achievements a finished run earns. Pure logic
// (tested in tools/sim.ts); reportAchievements() sends them to Play.
import { RunSummary } from "../game/types";
import { rankedTier } from "../game/scoring";
import { AchievementKey } from "./ids";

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

export function achievementsFor(run: RunSummary, life: Lifetime): AchievementUpdate {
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
  return {
    unlock,
    steps: {
      paper_pusher: Math.min(life.processed, 250),
      iron_gate_veteran: Math.min(life.processed, 2500),
      watchlist: Math.min(life.detains, 50),
      regular: Math.min(life.dailyDays, 7),
    },
  };
}
