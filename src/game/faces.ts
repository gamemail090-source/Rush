// How a crosser looks, from their photo seed. Pure data (no React), so the
// generator can check that the WANTED face doesn't match anyone else in a run.

export const SKIN = ["#F1D3B8", "#E2B48F", "#C98E64", "#A86F47", "#7C4E33", "#5A3826"];
export const HAIR = ["#2B211C", "#5B3A22", "#8A6A3E", "#B9A27A", "#3B3F45", "#7A2E22"];
export const HAT = ["#3A4A5E", "#5E3A3A", "#4A5A3A", "#2E2E33", "#6B5A3A"];

export interface Look {
  skin: string;
  hair: string;
  hat: string;
  top: number; // 0 hair, 1 cap, 2 ushanka, 3 bald, 4 headscarf, 5 fedora (The Forger)
  coat: string;
  glasses: boolean;
  moustache: boolean;
  dark: boolean; // dark glasses (The Forger)
  // 0.4 details. They come from other bits of the seed and stay out of
  // lookKey/visibleDiff, so who counts as a look-alike is unchanged; they only
  // make faces with the same key easier to tell apart.
  cut: number; // with hair showing: 0 short, 1 side parting, 2 long, 3 bun, 4 curls
  beard: boolean;
  age: number; // 0 young, 1 middle-aged (lines), 2 old (lines and grey temples)
  brows: number; // 0 fine, 1 heavy
  freckles: boolean;
  scar: boolean;
  earring: boolean;
  collar: number; // 0 open shirt, 1 tie, 2 scarf, 3 roll neck
  shirt: string;
}

export const SHIRT = ["#E9E2D0", "#B9C7D6", "#C9B48A", "#8A9A7A", "#B07A6A", "#D8D0E0"];

function detailHash(seed: number): number {
  let s = (seed ^ 0x51ed27) >>> 0;
  s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) >>> 0;
  s = Math.imul(s ^ (s >>> 12), 0x297a2d39) >>> 0;
  return (s ^ (s >>> 15)) >>> 0;
}

const PLAIN = { cut: 0, beard: false, age: 1, brows: 1, freckles: false, scar: false, earring: false, collar: 1, shirt: "#E9E2D0" };

// The Forger always looks the same: fedora, dark glasses, thin moustache.
export const FORGER_SEED = 77777;

export function look(seed: number): Look {
  if (seed === FORGER_SEED) {
    return { skin: SKIN[1], hair: HAIR[0], hat: "#26262B", top: 5, coat: "#3B3530", glasses: true, moustache: true, dark: true, ...PLAIN, scar: true };
  }
  if (seed === 77778) {
    // FORGER_UNMASKED_SEED: same man, hat off, glasses off.
    return { skin: SKIN[1], hair: "#3B3F45", hat: "#26262B", top: 0, coat: "#3B3530", glasses: false, moustache: true, dark: false, ...PLAIN, scar: true };
  }
  const s = Math.abs(seed | 0);
  const d = detailHash(s);
  return {
    skin: SKIN[s % SKIN.length],
    hair: HAIR[(s >> 3) % HAIR.length],
    hat: HAT[(s >> 5) % HAT.length],
    top: (s >> 7) % 5,
    coat: HAT[(s >> 9) % HAT.length],
    glasses: (s >> 11) % 6 === 0,
    moustache: (s >> 12) % 5 === 0,
    dark: false,
    cut: d % 5,
    beard: (d >>> 3) % 7 === 0,
    age: (d >>> 6) % 3,
    brows: (d >>> 8) % 2,
    freckles: (d >>> 9) % 6 === 0,
    scar: (d >>> 12) % 11 === 0,
    earring: (d >>> 16) % 7 === 0,
    collar: (d >>> 19) % 4,
    shirt: SHIRT[(d >>> 22) % SHIRT.length],
  };
}

// The Forger without his glasses (his file, once he's caught for good).
export const FORGER_UNMASKED_SEED = 77778;

/**
 * How many things a quick look tells apart between two faces: skin, what's on
 * the head (hair, hat and its colour), coat, glasses, moustache. Impostors need
 * at least two, one of them the head, glasses or moustache.
 */
export function visibleDiff(a: number, b: number): { count: number; strong: boolean } {
  const x = look(a);
  const y = look(b);
  const head = (l: Look) => (l.top === 0 ? `h${l.hair}` : l.top === 3 ? "bald" : `${l.top}${l.hat}`);
  const skin = x.skin !== y.skin;
  const top = head(x) !== head(y);
  const coat = x.coat !== y.coat;
  const glasses = x.glasses !== y.glasses || x.dark !== y.dark;
  const tache = x.moustache !== y.moustache;
  const count = [skin, top, coat, glasses, tache].filter(Boolean).length;
  return { count, strong: top || glasses || tache };
}

/** Two seeds with the same key look identical in the booth window. */
export function lookKey(seed: number): string {
  const l = look(seed);
  // Hair only shows with no hat; a hat colour only shows when there is one.
  const hair = l.top === 0 ? l.hair : "-";
  const hat = l.top === 0 || l.top === 3 ? "-" : l.hat;
  return [l.skin, hair, hat, l.top, l.coat, l.glasses, l.moustache, l.dark].join("|");
}
