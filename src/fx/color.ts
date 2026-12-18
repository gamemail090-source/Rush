// Small colour helpers for the painted (Skia) look.

function parse(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** amt > 0 lightens toward white, amt < 0 darkens toward black (-1..1). */
export function shade(color: string, amt: number): string {
  const [r, g, b] = parse(color);
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  return hex(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p);
}

export function alpha(color: string, a: number): string {
  const [r, g, b] = parse(color);
  return `rgba(${r},${g},${b},${a})`;
}
