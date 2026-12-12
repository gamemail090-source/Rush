// Desk finishes and CRT phosphor colours. Most are earned by reaching Ranked
// tiers (only Ranked counts toward rank); two are Supporter exclusives. A
// Loaner Desk bonus lends every Ranked item for 24 hours (not the Supporter
// ones). Applied through the theme.
export type DeskId = "beige" | "grey" | "steel" | "brass" | "obsidian" | "terracotta";
export type PhosphorId = "amber" | "green" | "white" | "ice" | "gold" | "violet" | "red";

export interface Cosmetics {
  desk: DeskId;
  phosphor: PhosphorId;
  // The player's card on the leaderboards (src/game/locker.ts).
  icon: string;
  banner: string;
  title: string;
  paint: string; // banner colourway ("p_own" = the banner's own colours)
  emblem: string; // colour behind the icon ("e_own" = the icon's own)
  frame: string; // border round the card ("f_none")
  stamp: string; // the rubber stamp's handle in runs (only you see it)
}

export const DEFAULT_COSMETICS: Cosmetics = {
  desk: "beige",
  phosphor: "amber",
  icon: "i_stamp",
  banner: "b_ministry",
  title: "t_inspector",
  paint: "p_own",
  emblem: "e_own",
  frame: "f_none",
  stamp: "s_wood",
};

// tier: -1 = everyone, 0 Bronze, 1 Iron, 2 Silver, 3 Gold, 4 Obsidian
// supporter: only with the Supporter pack (tier ignored)
export interface CosmeticItem<T extends string> {
  id: T;
  label: string;
  tier: number;
  swatch: string;
  supporter?: boolean;
}

export const DESKS: CosmeticItem<DeskId>[] = [
  { id: "beige", label: "OFFICE BEIGE", tier: -1, swatch: "#E6DECA" },
  { id: "grey", label: "MINISTRY GREY", tier: 1, swatch: "#D9DBD8" },
  { id: "steel", label: "STEEL BLUE", tier: 2, swatch: "#CFD9E0" },
  { id: "brass", label: "BRASS", tier: 3, swatch: "#E3CF9E" },
  { id: "obsidian", label: "OBSIDIAN", tier: 4, swatch: "#16171A" },
  { id: "terracotta", label: "TERRACOTTA", tier: -1, swatch: "#E6CDBD", supporter: true },
];

export const PHOSPHORS: CosmeticItem<PhosphorId>[] = [
  { id: "amber", label: "AMBER", tier: -1, swatch: "#F2B23A" },
  { id: "green", label: "GREEN", tier: 0, swatch: "#6EE36A" },
  { id: "white", label: "PAPER WHITE", tier: 1, swatch: "#E9ECEF" },
  { id: "ice", label: "ICE", tier: 2, swatch: "#79C7F2" },
  { id: "gold", label: "GOLD", tier: 3, swatch: "#E8C04A" },
  { id: "violet", label: "VIOLET", tier: 4, swatch: "#B48CFF" },
  { id: "red", label: "ALARM RED", tier: -1, swatch: "#FF6A5C", supporter: true },
];

export function isUnlocked(itemTier: number, playerTier: number): boolean {
  return itemTier <= playerTier;
}

export interface Access {
  tier: number; // Ranked tier index (-1 unranked)
  supporter: boolean;
  loaner: boolean; // Loaner Desk bonus active
}

export function canUse(item: { tier: number; supporter?: boolean }, a: Access): boolean {
  if (item.supporter) return a.supporter;
  return a.loaner || isUnlocked(item.tier, a.tier);
}

/** What actually shows: anything no longer available (loaner ended, refund) falls back to the default. */
export function effectiveCosmetics(c: Cosmetics, a: Access): Cosmetics {
  const desk = DESKS.find((d) => d.id === c.desk);
  const ph = PHOSPHORS.find((p) => p.id === c.phosphor);
  return {
    ...DEFAULT_COSMETICS,
    ...c,
    desk: desk && canUse(desk, a) ? c.desk : DEFAULT_COSMETICS.desk,
    phosphor: ph && canUse(ph, a) ? c.phosphor : DEFAULT_COSMETICS.phosphor,
  };
}

export const DESK_COLORS: Record<DeskId, Record<string, string>> = {
  beige: {},
  grey: {
    surface: "#D9DBD8", surfaceSecondary: "#F4F5F2", surfaceTertiary: "#C5C8C3",
    border: "#AEB2AC", borderStrong: "#7F847D", divider: "#CDD0CA", bevelDark: "#9A9E97",
  },
  steel: {
    surface: "#CFD9E0", surfaceSecondary: "#F1F5F8", surfaceTertiary: "#B9C7D1",
    border: "#9FB0BC", borderStrong: "#6F8494", divider: "#C3CFD8", bevelDark: "#8C9DAA",
  },
  brass: {
    surface: "#E3CF9E", surfaceSecondary: "#FBF3DC", surfaceTertiary: "#D2BA7E",
    border: "#B79C5C", borderStrong: "#8A7238", divider: "#D8C48E", bevelDark: "#A88D4E",
  },
  terracotta: {
    surface: "#E6CDBD", surfaceSecondary: "#FAF0EA", surfaceTertiary: "#D6B5A2",
    border: "#BE9682", borderStrong: "#8E6552", divider: "#DCC1B1", bevelDark: "#A98371",
  },
  obsidian: {
    surface: "#16171A", surfaceSecondary: "#22242A", surfaceTertiary: "#2C2F36",
    onSurface: "#ECE6D6", onSurfaceSecondary: "#C9C1AE", onSurfaceTertiary: "#9C9584", muted: "#7A7466",
    border: "#3A3D45", borderStrong: "#565A64", divider: "#2A2D33", bevelLight: "#3A3D45", bevelDark: "#0B0C0E",
    brand: "#6C8FD6", brandPrimary: "#6C8FD6", brandSecondary: "#2C2F36", onBrandSecondary: "#ECE6D6",
    brandTertiary: "#22242A", onBrandTertiary: "#ECE6D6", info: "#2C2F36", onInfo: "#ECE6D6",
    success: "#4FB46E", warning: "#E0A23A", error: "#E06459", overlay: "rgba(0,0,0,0.7)",
  },
};

export const PHOSPHOR_COLORS: Record<PhosphorId, { screenText: string; screenAccent: string }> = {
  amber: { screenText: "#F1E7C8", screenAccent: "#F2B23A" },
  green: { screenText: "#C8F7C5", screenAccent: "#6EE36A" },
  white: { screenText: "#F5F5F2", screenAccent: "#D9DEE3" },
  ice: { screenText: "#D9F1FF", screenAccent: "#79C7F2" },
  gold: { screenText: "#FFF0C2", screenAccent: "#E8C04A" },
  violet: { screenText: "#EBDDFF", screenAccent: "#B48CFF" },
  red: { screenText: "#FFE3DE", screenAccent: "#FF6A5C" },
};
