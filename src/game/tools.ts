// 0.4 "Tools of the Trade": the magnifier (microprint) and the ink pad
// (fingerprints). Pure data, no React, so tools/sim.ts can test it.
// (Questioning was tried and taken out on 2026-11-12: too slow for the game.)
//
// Everything a genuine document shows here (its microprint, its print class)
// is worked out from the document itself, without
// drawing random numbers, so ordinary crossers are unchanged. The crossers who
// need a tool to be caught come from their own random stream (generator.ts).
import type { GameCase } from "./types";
import { NATION_STYLES } from "./nations";

export type ToolId = "lens" | "prints";

export interface Kit {
  lens: boolean;
  prints: boolean;
}

/** The service level each tool is issued at (Rush, Shift and Practice). */
export const KIT_LEVELS: Record<ToolId, number> = { lens: 3, prints: 5 };

/** Daily Rush, Ranked, the First Month and the Forger's Last Job issue the full kit to everyone. */
export const FULL_KIT: Kit = { lens: true, prints: true };

export function kitForLevel(level: number): Kit {
  return { lens: level >= KIT_LEVELS.lens, prints: level >= KIT_LEVELS.prints };
}

function hash(n: number): number {
  let s = (n ^ 0x2545f491) >>> 0;
  s = Math.imul(s ^ (s >>> 16), 0x7feb352d) >>> 0;
  s = Math.imul(s ^ (s >>> 15), 0x846ca68b) >>> 0;
  return (s ^ (s >>> 16)) >>> 0;
}

// ---- fingerprints ---------------------------------------------------------------
export const PRINT_PATTERNS = ["ARCH", "LOOP", "WHORL", "TENTED", "DOUBLE LOOP"] as const;

/** A person's print class, from their face seed: "LOOP-4". */
export function printFor(seed: number): string {
  const h = hash(seed * 31 + 7);
  return `${PRINT_PATTERNS[h % PRINT_PATTERNS.length]}-${1 + ((h >>> 8) % 9)}`;
}

/** A print that can't be mistaken for this one (a different pattern, not just a different number). */
export function otherPrint(print: string, pick: (n: number) => number): string {
  const [pat] = print.split("-");
  const others = PRINT_PATTERNS.filter((p) => p !== pat);
  return `${others[pick(others.length)]}-${1 + pick(9)}`;
}

/** The print the ink pad takes: the person at the window. */
export function takenPrint(c: GameCase): string | undefined {
  if (!c.print) return undefined;
  return c.printTaken ?? printFor(c.faceSeed ?? c.photoSeed);
}

// ---- microprint -----------------------------------------------------------------
export const MICRO_WORD = "AUTHENTIC DOCUMENT";

/** The line along the bottom of a genuine document, readable only under the lens. */
export function genuineMicro(coverName: string): string {
  return `${coverName} · ${MICRO_WORD}`;
}

const MICRO_SLIPS = ["AUTHENTIK DOCUMENT", "AUTHENTIC DOCUMNET", "AUTENTHIC DOCUMENT", "AUTHENTIC DOKUMENT", "AUTHENTIC DOCUMENTS"];

/** A forger's microprint: the right shape, one slip (a misspelling, or another state's name). */
export function forgedMicro(coverName: string, seed: number): string {
  const h = hash(seed * 13 + 3);
  if (h % 3 === 0) {
    const states = Object.values(NATION_STYLES).map((s) => s.state).filter((s) => s !== coverName);
    return `${states[(h >>> 4) % states.length]} · ${MICRO_WORD}`;
  }
  return `${coverName} · ${MICRO_SLIPS[(h >>> 4) % MICRO_SLIPS.length]}`;
}

// ---- planning the tool crossers ----------------------------------------------------
export interface ToolPlan {
  microAt: number[];
  printsAt: number[];
}

export interface ToolPlanOpts {
  kit: Kit;
  cases: number;
  kind: "clock" | "ranked" | "career" | "showdown" | "casual";
  careerDay?: number;
  specialsOn?: boolean;
}

/** How many of each, by mode. Only tools in the kit get crossers that need them. */
export function toolCounts(o: ToolPlanOpts, chance: () => number): { micro: number; prints: number } {
  let micro = 0;
  let prints = 0;
  if (o.kind === "showdown") [micro, prints] = [1, 1];
  else if (o.kind === "career") {
    const d = o.careerDay ?? 1;
    micro = d >= 12 ? 1 : 0;
    prints = d >= 18 ? 1 : 0;
  } else if (o.kind === "clock") [micro, prints] = [1, 1];
  else if (o.kind === "ranked") [micro, prints] = [2, 1];
  else if (o.specialsOn !== false) {
    micro = chance() < 0.4 ? 1 : 0;
    prints = chance() < 0.4 ? 1 : 0;
  }
  return { micro: o.kit.lens ? micro : 0, prints: o.kit.prints ? prints : 0 };
}
