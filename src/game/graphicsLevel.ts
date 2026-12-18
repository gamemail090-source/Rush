// 1.0 graphics: the GRAPHICS setting (AUTO / FULL / LOW) and what it means on
// this phone. FULL draws painted surfaces and character animation with Skia;
// LOW draws flat colours with React Native views and keeps animation small.
// AUTO picks LOW on older or slower phones, when the player asked the phone to
// reduce motion, or when this build has no Skia (an older dev build, the web).
//
// Nothing here touches scoring, rules or seeds: Daily and Ranked runs are the
// same on every graphics level.


export type GraphicsMode = "auto" | "full" | "low";
export type GraphicsLevel = "full" | "low";

export const GRAPHICS_MODES: GraphicsMode[] = ["auto", "full", "low"];
export const GRAPHICS_LABEL: Record<GraphicsMode, string> = { auto: "AUTO", full: "FULL", low: "LOW" };

export interface DeviceFacts {
  os: string; // Platform.OS
  apiLevel: number; // Android API level; 0 elsewhere
  reduceMotion: boolean;
  skia: boolean; // Skia is in this build and ready
  slow?: boolean; // runs on AUTO kept dropping frames, so AUTO chose LOW
}

// AUTO watches the frame rate during runs: two slow stretches in a row (under
// SLOW_FPS over SLOW_WINDOW_MS each) switch it to LOW for good on this phone,
// until the player picks AUTO again.
export const SLOW_FPS = 40;
export const SLOW_WINDOW_MS = 6000;

/** True when two measured windows in a row were slow. */
export function tooSlow(fpsWindows: number[]): boolean {
  const n = fpsWindows.length;
  return n >= 2 && fpsWindows[n - 1] < SLOW_FPS && fpsWindows[n - 2] < SLOW_FPS;
}

// Android 9 (API 28) and older: mostly 2018-and-earlier phones with 2-3 GB of RAM.
export const LOW_API_BELOW = 29;

export function resolveGraphics(mode: GraphicsMode | undefined, d: DeviceFacts): GraphicsLevel {
  if (!d.skia) return "low"; // nothing to draw FULL with
  if (mode === "full") return "full";
  if (mode === "low") return "low";
  if (d.reduceMotion || d.slow) return "low";
  if (d.os === "android" && d.apiLevel > 0 && d.apiLevel < LOW_API_BELOW) return "low";
  return "full";
}

export function graphicsNote(mode: GraphicsMode, level: GraphicsLevel, d: DeviceFacts): string {
  if (!d.skia) return "This build draws the simple look only.";
  if (mode === "auto") {
    if (level === "full") return "Painted desk and moving crossers. Picked for this phone.";
    return d.slow
      ? "Simple look: runs were dropping frames on this phone. Choose FULL to try the painted one anyway."
      : d.reduceMotion
      ? "Simple look, because your phone asks apps to reduce motion."
      : "Simple look, picked for this phone. Choose FULL to try the painted one.";
  }
  return level === "full"
    ? "Painted desk and moving crossers. If runs stutter, choose LOW."
    : "Flat colours and small animations: smoother on older phones and easier on the battery.";
}
