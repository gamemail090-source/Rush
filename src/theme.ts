// Design tokens for Checkpoint: Rush. An old beige office PC: plastic-case
// beige, off-white panels, white paper documents, a dark CRT screen for the
// HUD, Ministry blue and amber accents. (The "dark" name is historical.)

import { createContext, useContext, useMemo } from "react";
import { Cosmetics, DEFAULT_COSMETICS, DESK_COLORS, PHOSPHOR_COLORS } from "./cosmetics";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";

const dark = {
  // Surfaces: an old beige office PC. Plastic case, off-white panels, white paper.
  surface: "#E6DECA", // the case
  onSurface: "#24211B", // near-black ink
  surfaceSecondary: "#F7F3E8", // panels and cards
  onSurfaceSecondary: "#4B4537",
  surfaceTertiary: "#D8CEB5", // inset wells, headers
  onSurfaceTertiary: "#6B6250",
  surfaceInverse: "#FFFDF7", // PAPER: documents only
  onSurfaceInverse: "#1C1A17", // typewriter ink on paper
  muted: "#8C8370",

  // Brand: Ministry blue, with amber for attention (colour, not just green)
  brand: "#2C5F7C",
  onBrand: "#FFFFFF",
  brandPrimary: "#2C5F7C",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#D8CEB5",
  onBrandSecondary: "#24211B",
  brandTertiary: "#EFE8D8",
  onBrandTertiary: "#24211B",
  amber: "#D18A14",

  // Status
  success: "#2E7D4A",
  onSuccess: "#FFFFFF",
  warning: "#B06A0A",
  onWarning: "#FFFFFF",
  error: "#B33A2E",
  onError: "#FFFFFF",
  info: "#D8CEB5",
  onInfo: "#24211B",

  // Lines and old-PC bevels
  border: "#BFB497",
  borderStrong: "#8F856C",
  divider: "#D3C9AE",
  bevelLight: "#FFFFFF",
  bevelDark: "#A69C82",

  // The CRT screen (HUD and rule strip): dark glass, warm phosphor text
  screen: "#1E2422",
  screenWell: "#2B3330",
  screenEdge: "#0F1312",
  screenText: "#F1E7C8",
  screenDim: "#A9A08A",
  screenAccent: "#F2B23A",
  screenGood: "#7FD98A",
  screenBad: "#FF7A6B",

  // Extra app-specific tokens
  paperLine: "#D9CFB6", // fold/ruled lines on paper
  paperStamp: "#9B2C2C", // faded red ink
  flag: "#F2C04A", // flagged field highlight
  onFlag: "#1C1A17",
  scanline: "#DCD3BC",
  overlay: "rgba(36,33,27,0.6)",

  // 1.0 look: the wooden desk in the booth and the Ministry's posters.
  wood: "#7A4E2D", // the desk top
  woodLight: "#9C6A40",
  woodDark: "#4E2F19",
  woodGrain: "#3B2312",
  brass: "#B8913A", // fittings, the nav bar
  brassDark: "#7E6223",
  posterRed: "#B5302A", // propaganda posters
  posterCream: "#EFE3C4",
  posterInk: "#1E1A16",
  posterTeal: "#2F5D5A",
  posterGreen: "#3F7A4A",
  posterBlue: "#2B4C7E",
  wall: "#24322D", // the guardroom wall behind the home screen's posters
};

export type ThemeColors = typeof dark;

export const defaultScheme = "dark" satisfies ColorScheme;

export const themes: { dark: ThemeColors; light?: ThemeColors } = { dark };

export const fonts = {
  display: "Barlow",
  displayMedium: "Barlow-Medium",
  displaySemiBold: "Barlow-SemiBold",
  displayBold: "Barlow-Bold",
  mono: "PlexMono",
  monoMedium: "PlexMono-Medium",
  monoBold: "PlexMono-Bold",
  // 1.0: Ministry posters and headlines (Oswald), typewritten papers (Courier Prime). Both SIL OFL.
  poster: "Oswald",
  posterMedium: "Oswald-Medium",
  posterSemiBold: "Oswald-SemiBold",
  posterBold: "Oswald-Bold",
  type: "CourierPrime",
  typeBold: "CourierPrime-Bold",
};

export function setColorScheme(scheme: ColorScheme | null) {
  Appearance.setColorScheme?.(scheme ?? "unspecified");
}

setColorScheme?.(defaultScheme);

// The live palette: base colours plus the player's Ranked cosmetics.
export function buildColors(c: Cosmetics = DEFAULT_COSMETICS, highContrast = false): ThemeColors {
  const base = { ...dark, ...(DESK_COLORS[c.desk] ?? {}), ...(PHOSPHOR_COLORS[c.phosphor] ?? {}) } as ThemeColors;
  return highContrast ? { ...base, ...HIGH_CONTRAST } : base;
}

// 1.0 readability: High Contrast. Faint text and lines get darker on paper and
// brighter on the dark screens; colours keep their meaning.
const HIGH_CONTRAST: Partial<ThemeColors> = {
  onSurface: "#000000",
  onSurfaceSecondary: "#1E1B16",
  onSurfaceTertiary: "#2E2A22",
  onSurfaceInverse: "#000000",
  muted: "#3F3A30",
  border: "#5C5440",
  borderStrong: "#2E2A22",
  divider: "#8F856C",
  surfaceInverse: "#FFFFFF",
  screenText: "#FFFFFF",
  screenDim: "#E3DCC6",
  paperLine: "#8F856C",
};

const ThemeContext = createContext<ThemeColors>(dark);
export const ThemeProvider = ThemeContext.Provider;

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  useColorScheme();
  return { scheme: "dark", colors: useContext(ThemeContext) };
}

export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  factory: (colors: ThemeColors) => T & StyleSheet.NamedStyles<any>,
): () => T {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
  "3xl": 48,
} as const;

export const radius = {
  sm: 2,
  md: 4,
  lg: 8,
  pill: 999,
} as const;
