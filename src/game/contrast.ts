// 1.0 High Contrast: text and line colours chosen from how light the desk is,
// so a dark desk (Obsidian) gets white text and a light one black. Pure (tested in tools/sim.ts).

/** Relative luminance (0 black … 1 white) of a #rrggbb colour. */
export function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const ch = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}

const ON_LIGHT: Record<string, string> = {
  onSurface: "#000000",
  onSurfaceSecondary: "#1E1B16",
  onSurfaceTertiary: "#2E2A22",
  muted: "#3F3A30",
  border: "#5C5440",
  borderStrong: "#2E2A22",
};

const ON_DARK: Record<string, string> = {
  onSurface: "#FFFFFF",
  onSurfaceSecondary: "#EDEAE2",
  onSurfaceTertiary: "#D6D1C4",
  muted: "#C2BCAD",
  border: "#A39C8A",
  borderStrong: "#DCD6C8",
};

// 1.0 readability: High Contrast. Faint text and lines get darker on paper and
// brighter on the dark screens; colours keep their meaning.

/** The text and line colours High Contrast uses on a surface of this colour. */
export function highContrastText(surface: string): Record<string, string> {
  return luminance(surface) < 0.35 ? ON_DARK : ON_LIGHT;
}
