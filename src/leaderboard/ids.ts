// Google Play Games IDs, created in Play Console
// (Grow users → Play Games Services → Setup and management).
// Paste each ID here once it exists. Until then everything stays on-device.
//
// Leaderboards: Score format Numeric, 0 decimals, ordering Larger is better.
//   Score limits (block obvious fakes): RUSH 300, DAILY 300, RANKED 400.
//   (Rush hour counts crossers double, so a great Rush can pass 100.)
import { Mode } from "../game/types";

export const LEADERBOARD_IDS: Partial<Record<Mode, string>> = {
  rush: "CgkIldKykJ4JEAIQAQ", // "Rush"
  daily: "CgkIldKykJ4JEAIQAg", // "Daily Rush"
  ranked: "CgkIldKykJ4JEAIQAw", // "Ranked"
};

// Achievements. The table in docs/play-games-setup.md lists name, description,
// type and points for each one, ready to type into Play Console.
export type AchievementKey =
  | "on_duty"
  | "rush_25"
  | "rush_40"
  | "rush_60"
  | "by_the_book"
  | "rush_hour"
  | "paper_pusher"
  | "iron_gate_veteran"
  | "watchlist"
  | "ranked_silver"
  | "ranked_gold"
  | "ranked_obsidian"
  | "regular"
  // 1.0 (IDs filled in once they're created in Play Console)
  | "week_of_duty"
  | "caught_wanted"
  | "incorruptible"
  | "forger_finale"
  | "river_ledger"
  | "ferryman"
  | "senior_inspector"
  | "pen_pal"
  | "everyones_inspector"
  | "full_book";

export const ACHIEVEMENT_IDS: Record<AchievementKey, string> = {
  on_duty: "CgkIldKykJ4JEAIQDQ",
  rush_25: "CgkIldKykJ4JEAIQDA",
  rush_40: "CgkIldKykJ4JEAIQDw",
  rush_60: "CgkIldKykJ4JEAIQCQ",
  by_the_book: "CgkIldKykJ4JEAIQBw",
  rush_hour: "CgkIldKykJ4JEAIQDg",
  paper_pusher: "CgkIldKykJ4JEAIQEQ",
  iron_gate_veteran: "CgkIldKykJ4JEAIQBg",
  watchlist: "CgkIldKykJ4JEAIQCg",
  ranked_silver: "CgkIldKykJ4JEAIQBQ",
  ranked_gold: "CgkIldKykJ4JEAIQCw",
  ranked_obsidian: "CgkIldKykJ4JEAIQEA",
  regular: "CgkIldKykJ4JEAIQCA",
  // 1.0 (created in Play Console 2026-12-29; table in docs/play-games-setup.md, section 6b)
  week_of_duty: "CgkIldKykJ4JEAIQGA",
  caught_wanted: "CgkIldKykJ4JEAIQFA",
  incorruptible: "CgkIldKykJ4JEAIQGQ",
  forger_finale: "CgkIldKykJ4JEAIQEg",
  river_ledger: "CgkIldKykJ4JEAIQFQ",
  ferryman: "CgkIldKykJ4JEAIQGg",
  senior_inspector: "CgkIldKykJ4JEAIQFg",
  pen_pal: "CgkIldKykJ4JEAIQGw",
  everyones_inspector: "CgkIldKykJ4JEAIQFw",
  full_book: "CgkIldKykJ4JEAIQEw",
};
