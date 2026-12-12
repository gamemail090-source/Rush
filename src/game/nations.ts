// The ten invented outer states: flag, passport cover and official name.
// Every passport-type document is drawn from this, so forgeries can show
// visible tells (wrong name on the cover, wrong flag, misspelling, SPECIMEN mark).

export type FlagKind = "h" | "v" | "canton" | "cross";
export type Emblem = "circle" | "star" | "diamond";

export interface NationStyle {
  state: string; // printed on the cover
  cover: string; // passport cover colour
  coverInk: string; // text colour on the cover
  flag: { kind: FlagKind; colors: string[]; emblem?: Emblem; emblemColor?: string };
  // 0.4: each state prints its own passport. The pattern on the cover, the
  // crest (an MDI icon) watermarked into the page, and the page's guard line.
  design: { pattern: CoverPattern; crest: string; guard: "solid" | "double" | "dashed" | "dotted" };
}

export type CoverPattern = "waves" | "grid" | "rays" | "dots" | "chevrons" | "diagonal" | "rings" | "lines" | "checks" | "weave";

export const NATION_STYLES: Record<string, NationStyle> = {
  VOLSKA: {
    state: "REPUBLIC OF VOLSKA",
    cover: "#7A1E22",
    coverInk: "#F4E9C8",
    flag: { kind: "h", colors: ["#B22234", "#F4F1E8", "#1F4E8C"] },
    design: { pattern: "waves", crest: "bird", guard: "double" },
  },
  KORVENIA: {
    state: "KINGDOM OF KORVENIA",
    cover: "#1E4D2B",
    coverInk: "#E9D27A",
    flag: { kind: "v", colors: ["#2E6B3A", "#F4F1E8", "#2E6B3A"], emblem: "circle", emblemColor: "#C9A227" },
    design: { pattern: "rings", crest: "crown", guard: "solid" },
  },
  DRAVOST: {
    state: "DRAVOST FEDERATION",
    cover: "#1F3A68",
    coverInk: "#E8B92F",
    flag: { kind: "h", colors: ["#1F3A68", "#E8B92F"] },
    design: { pattern: "rays", crest: "star-circle", guard: "double" },
  },
  ISTREVA: {
    state: "ISTREVAN UNION",
    cover: "#2B5F7F",
    coverInk: "#F4F1E8",
    flag: { kind: "canton", colors: ["#3A7CA5", "#F4F1E8"], emblem: "star", emblemColor: "#B22234" },
    design: { pattern: "lines", crest: "anchor", guard: "dashed" },
  },
  MERESK: {
    state: "PRINCIPALITY OF MERESK",
    cover: "#4A1F40",
    coverInk: "#E6C9E0",
    flag: { kind: "cross", colors: ["#6B2D5C", "#F4F1E8"] },
    design: { pattern: "diagonal", crest: "fleur-de-lis", guard: "dotted" },
  },
  ZALOVIA: {
    state: "ZALOVIAN PEOPLE'S STATE",
    cover: "#262626",
    coverInk: "#D4AF37",
    flag: { kind: "v", colors: ["#111111", "#D4AF37", "#B22234"] },
    design: { pattern: "grid", crest: "factory", guard: "solid" },
  },
  TRESKAV: {
    state: "FREE STATE OF TRESKAV",
    cover: "#7A4E22",
    coverInk: "#F4E9C8",
    flag: { kind: "h", colors: ["#F4F1E8", "#2F7D4A", "#F4F1E8"], emblem: "diamond", emblemColor: "#B22234" },
    design: { pattern: "chevrons", crest: "pine-tree", guard: "dashed" },
  },
  ORVENYA: {
    state: "ORVENYAN REPUBLIC",
    cover: "#9C4A12",
    coverInk: "#FFF1D6",
    flag: { kind: "h", colors: ["#E07B24", "#F4F1E8", "#E07B24"] },
    design: { pattern: "dots", crest: "white-balance-sunny", guard: "dotted" },
  },
  KASTOVIA: {
    state: "GRAND DUCHY OF KASTOVIA",
    cover: "#3C5568",
    coverInk: "#F4F1E8",
    flag: { kind: "v", colors: ["#5B7C99", "#F4F1E8"], emblem: "star", emblemColor: "#B22234" },
    design: { pattern: "checks", crest: "chess-rook", guard: "double" },
  },
  GRELNIK: {
    state: "GRELNIK COMMONWEALTH",
    cover: "#5E4E10",
    coverInk: "#F4E9C8",
    flag: { kind: "cross", colors: ["#C9A227", "#7A1E22"] },
    design: { pattern: "weave", crest: "barley", guard: "solid" },
  },
};

export function styleFor(nation: string): NationStyle | null {
  return NATION_STYLES[nation] ?? null;
}

// Obvious-but-plausible misspelling for forged documents (KORVENIA → KORVENNIA).
export function misspell(nation: string, pick: (n: number) => number): string {
  const ops = [
    // double a middle consonant
    (s: string) => {
      const i = [...s].findIndex((c, k) => k > 1 && !"AEIOUY".includes(c));
      return i > 0 ? s.slice(0, i) + s[i] + s.slice(i) : s + s[s.length - 1];
    },
    // swap two middle letters
    (s: string) => {
      const i = Math.max(1, Math.floor(s.length / 2) - 1);
      return s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2);
    },
    // drop a letter
    (s: string) => {
      const i = Math.max(1, Math.floor(s.length / 2));
      return s.slice(0, i) + s.slice(i + 1);
    },
  ];
  let out = ops[pick(ops.length)](nation);
  if (out === nation) out = nation.slice(0, -1) + "Q";
  return out;
}
