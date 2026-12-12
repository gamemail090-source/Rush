import { RunSummary } from "./types";

// Module-level holder so the Results screen can read the just-finished run
// without serialising a large object through router params.
let lastRun: RunSummary | null = null;

export function setLastRun(summary: RunSummary) {
  lastRun = summary;
}

export function getLastRun(): RunSummary | null {
  return lastRun;
}
