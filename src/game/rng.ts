// Deterministic seeded RNG (mulberry32) + helpers.

export interface Rng {
  next: () => number; // 0..1
  int: (min: number, max: number) => number; // inclusive
  pick: <T>(arr: T[]) => T;
  chance: (p: number) => boolean;
  sample: <T>(arr: T[], n: number) => T[];
  shuffle: <T>(arr: T[]) => T[];
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min;
  const pick = <T>(arr: T[]): T => arr[Math.floor(next() * arr.length)];
  const chance = (p: number) => next() < p;
  const shuffle = <T>(arr: T[]): T[] => {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const sample = <T>(arr: T[], n: number): T[] => shuffle(arr).slice(0, n);
  return { next, int, pick, chance, sample, shuffle };
}

// Stable integer seed from the YYYY-MM-DD date key (daily case).
export function seedFromDate(dayKey: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// The daily key follows Pacific time, because Google Play Games resets its
// daily leaderboards at midnight Pacific. That way everyone's Daily Rush seed
// and the daily board roll over at the same moment.
export function todayKey(d: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Los_Angeles",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    const key = `${get("year")}-${get("month")}-${get("day")}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) return key;
  } catch {
    // fall through to the fixed-offset fallback
  }
  const pt = new Date(d.getTime() - 8 * 3600 * 1000); // PST fallback
  return pt.toISOString().slice(0, 10);
}
