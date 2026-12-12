// "So close" lines for the results screen: a new best, how far off the best a
// run fell, and how close a Ranked run came to the next tier. Pure, so
// tools/sim.ts can test it.
import type { Mode } from "./types";
import { TIER_LIST, TIER_MIN, tierIndex } from "./scoring";

export interface NearMissLine {
  kind: "best" | "close" | "tier";
  text: string;
}

const MODES_WITH_BESTS: Mode[] = ["rush", "daily", "ranked", "shift"];

/** How near counts as "near": within 2, or within 15% of the best. */
export function nearEnough(best: number): number {
  return Math.max(2, Math.ceil(best * 0.15));
}

export function nearMiss(s: { mode: Mode; score: number; prevBest: number }): NearMissLine[] {
  if (!MODES_WITH_BESTS.includes(s.mode)) return [];
  const unit = s.mode === "shift" ? "POINT" : "CROSSER";
  const plural = (n: number) => `${n} ${unit}${n === 1 ? "" : "S"}`;
  const out: NearMissLine[] = [];
  if (s.score > s.prevBest && s.score > 0) {
    out.push({ kind: "best", text: s.prevBest > 0 ? `NEW PERSONAL BEST · ${plural(s.score - s.prevBest)} UP` : "FIRST PERSONAL BEST SET" });
  } else if (s.prevBest > 0 && s.score < s.prevBest && s.prevBest - s.score <= nearEnough(s.prevBest)) {
    out.push({ kind: "close", text: `${plural(s.prevBest - s.score)} OFF YOUR BEST OF ${s.prevBest}` });
  } else if (s.prevBest > 0 && s.score === s.prevBest) {
    out.push({ kind: "close", text: `EQUAL TO YOUR BEST · ONE MORE BEATS IT` });
  }
  if (s.mode === "ranked") {
    const i = tierIndex(s.score);
    const next = i + 1;
    if (next < TIER_LIST.length) {
      const gap = TIER_MIN[next] - s.score;
      if (gap > 0 && gap <= 5) out.push({ kind: "tier", text: `${plural(gap)} SHORT OF ${TIER_LIST[next].name}` });
    }
  }
  return out;
}
