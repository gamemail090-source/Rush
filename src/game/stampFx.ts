// The feel of a stamp: timings, how the ink lands, how hard it hits and where
// the papers go. Plain data, no React, so tools/sim.ts can check the budget
// (a Rush player stamps every second or two, so nothing may hold up the next
// crosser). Visual only: none of this touches scores or the seeded runs.
import type { Decision } from "./types";

export type FxVerdict = Decision | "timeout";
export type StampTier = "normal" | "hot" | "gold";

export const FX = {
  /** Release to impact: the stamp drops onto the paper. */
  IMPACT_MS: 70,
  /** Impact to the papers starting to leave (a good call). */
  SETTLE_MS: 90,
  /** A wrong call holds a little longer, for the jolt. */
  SETTLE_WRONG_MS: 190,
  /** The papers leaving the desk. */
  EXIT_MS: 170,
  /** The next papers slide in from under the window after this delay. */
  ENTER_DELAY_MS: 60,
  ENTER_MS: 200,
} as const;

/** When the stamped papers are gone, from release. */
export function totalMs(good: boolean): number {
  return FX.IMPACT_MS + (good ? FX.SETTLE_MS : FX.SETTLE_WRONG_MS) + FX.EXIT_MS;
}

/** When the next papers can be swiped (they take touches as soon as they mount). */
export function nextReadyMs(): number {
  return FX.ENTER_DELAY_MS;
}

function hash(n: number): () => number {
  let s = (n ^ 0x9e3779b9) >>> 0;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) >>> 0;
    s = Math.imul(s ^ (s >>> 12), 0x297a2d39) >>> 0;
    s = (s ^ (s >>> 15)) >>> 0;
    return s / 4294967296;
  };
}

export interface InkGap {
  /** Where the ink missed, as fractions of the stamp face (0-1). */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Imprint {
  rot: number; // degrees
  dx: number; // px from centre
  dy: number;
  gaps: InkGap[];
  smudge: { x: number; dir: -1 | 1 } | null; // a dragged edge, sometimes
}

/** How one stamp lands: a little crooked, a little off-centre, never quite the same. */
export function imprintFor(seed: number): Imprint {
  const r = hash(seed);
  const rot = Math.round((r() * 16 - 8) * 10) / 10;
  const dx = Math.round(r() * 36 - 18);
  const dy = Math.round(r() * 20 - 10);
  const nGaps = Math.floor(r() * 4); // 0-3 dry patches
  const gaps: InkGap[] = [];
  for (let i = 0; i < nGaps; i++) {
    gaps.push({
      x: Math.round(r() * 80) / 100,
      y: r() < 0.5 ? 0 : 0.86,
      w: Math.round((0.06 + r() * 0.14) * 100) / 100,
      h: 0.14,
    });
  }
  const smudge = r() < 0.22 ? { x: Math.round(r() * 70) / 100, dir: (r() < 0.5 ? -1 : 1) as -1 | 1 } : null;
  return { rot, dx, dy, gaps, smudge };
}

/** Ink gets darker as the streak builds (0.72 at the start, full at 10 in a row). */
export function inkStrength(streak: number): number {
  return Math.round((0.72 + Math.min(Math.max(streak, 0), 10) * 0.028) * 1000) / 1000;
}

/** The stamp gets louder with the streak too. */
export function slamVolume(streak: number): number {
  return Math.round((0.6 + Math.min(Math.max(streak, 0), 10) * 0.04) * 100) / 100;
}

/** How hard the paper jumps on impact (px). */
export function impactDepth(streak: number): number {
  return 2 + Math.min(Math.max(streak, 0), 10) * 0.25;
}

export function stampTier(streak: number, rushHour: boolean): StampTier {
  if (rushHour) return "gold";
  if (streak >= 5) return "hot";
  return "normal";
}

export interface ExitPose {
  x: number;
  y: number;
  rot: number;
  scale: number;
  opacity: number;
}

/**
 * Where the papers go: CLEAR out right through the gate, HOLD pushed back up
 * across the counter to the crosser, DETAIN yanked down into the slot. A
 * timeout just drops off the desk.
 */
export function exitFor(v: FxVerdict, width: number): ExitPose {
  switch (v) {
    case "clear":
      return { x: width * 1.2, y: -10, rot: 14, scale: 0.96, opacity: 1 };
    case "hold":
      return { x: -20, y: -260, rot: -4, scale: 0.7, opacity: 0 };
    case "detain":
      return { x: 0, y: 420, rot: 2, scale: 0.6, opacity: 0 };
    default:
      return { x: 0, y: 160, rot: -6, scale: 0.9, opacity: 0 };
  }
}

/** The jolt on a wrong call: sideways offsets (px), one per 40 ms step. */
export const JOLT = [-14, 12, -9, 6, -3, 0];

/** Sparks thrown off a gold (rush hour) stamp: angle (deg) and distance (px). */
export function sparksFor(seed: number, count = 9): { angle: number; dist: number; size: number }[] {
  const r = hash(seed ^ 0x51ed);
  return Array.from({ length: count }, (_, i) => ({
    angle: Math.round((i / count) * 360 + r() * 24 - 12),
    dist: Math.round(34 + r() * 26),
    size: Math.round((3 + r() * 3) * 10) / 10,
  }));
}

/** Sheets shown on the desk tray (the pile grows, then stops growing). */
export function trayHeight(count: number): number {
  return Math.min(count, 8);
}
