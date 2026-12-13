import { GameCase, RunSummary } from "./types";

// Module-level holder so the Results screen can read the just-finished run
// without serialising a large object through router params.
let lastRun: RunSummary | null = null;

export function setLastRun(summary: RunSummary) {
  lastRun = summary;
}

export function getLastRun(): RunSummary | null {
  return lastRun;
}

// 0.7 mistake replay: the run's papers, so the report can reopen a missed call.
// Memory only, like the summary: nothing here is saved.
let lastCases: GameCase[] = [];
let lastKit: { lens: boolean; prints: boolean } = { lens: true, prints: true };

export function setLastCases(cases: GameCase[], kit?: { lens: boolean; prints: boolean }) {
  lastCases = cases;
  lastKit = kit ?? { lens: true, prints: true };
}

export function getLastCases(): GameCase[] {
  return lastCases;
}

/** The tools the player had in that run (so a replay doesn't show lines they couldn't read). */
export function getLastKit(): { lens: boolean; prints: boolean } {
  return lastKit;
}
