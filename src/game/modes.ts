import { Mode, ModeConfig } from "./types";

// Rush is the headline: a short burst scored on crossers processed.
export const MODES: Record<Mode, ModeConfig> = {
  rush: {
    key: "rush",
    rules: "light",
    label: "RUSH",
    cases: 400,
    time: 0,
    clock: 90,
    penalty: 5,
    strikes: 0,
    timed: false,
    scoring: "count",
    fast: true,
    desc: "90 SECONDS · NEW RULES EVERY DAY",
    icon: "timer-sand",
  },
  daily: {
    key: "daily",
    rules: "light",
    label: "DAILY RUSH",
    cases: 400,
    time: 0,
    clock: 90,
    penalty: 5,
    strikes: 0,
    timed: false,
    scoring: "count",
    fast: true,
    daily: true,
    desc: "SAME CROSSERS FOR EVERYONE TODAY",
    icon: "calendar-today",
  },
  ranked: {
    key: "ranked",
    rules: "full",
    label: "RANKED",
    cases: 400,
    time: 12,
    strikes: 3,
    timed: true,
    ranked: true,
    scoring: "count",
    fast: true,
    desc: "SAME DOSSIER FOR EVERYONE · COUNTS FOR RANK",
    icon: "trending-up",
  },
  shift: {
    key: "shift",
    rules: "full",
    label: "SHIFT",
    cases: 10,
    time: 25,
    strikes: 0,
    timed: true,
    scoring: "points",
    desc: "YOUR OWN RULE BOOK · FULL SCORING",
    icon: "clipboard-text-outline",
  },
  practice: {
    key: "practice",
    rules: "full",
    label: "PRACTICE",
    cases: 10,
    time: 0,
    strikes: 0,
    timed: false,
    practice: true,
    scoring: "points",
    desc: "NO TIMER · LEARN THE RULES",
    icon: "school-outline",
  },
  career: {
    key: "career",
    rules: "full",
    label: "FIRST MONTH",
    cases: 6,
    time: 0,
    strikes: 0,
    timed: false,
    scoring: "points",
    desc: "30 SHIFTS · LEARN THE JOB",
    icon: "calendar-month-outline",
  },
  showdown: {
    key: "showdown",
    rules: "full",
    label: "THE FORGER'S LAST JOB",
    cases: 15,
    time: 18,
    strikes: 3,
    timed: true,
    scoring: "points",
    desc: "15 CROSSERS · CATCH ALL THREE",
    icon: "incognito",
  },
};

export const MODE_ORDER: Mode[] = ["rush", "daily", "ranked", "shift", "practice"];

// Modes that post to the online leaderboards.
export const COMPETITIVE: Mode[] = ["rush", "daily", "ranked"];

export function isMode(v: unknown): v is Mode {
  return typeof v === "string" && v in MODES;
}
