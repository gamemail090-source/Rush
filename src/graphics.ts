// Hooks for the 1.0 GRAPHICS setting. The rules themselves are in
// src/game/graphicsLevel.ts (pure, checked by tools/sim.ts).

import React from "react";
import { AccessibilityInfo, Platform } from "react-native";
import { skiaReady } from "@/src/fx/skia";
import { SLOW_WINDOW_MS, tooSlow, type DeviceFacts } from "@/src/game/graphicsLevel";

export * from "@/src/game/graphicsLevel";

function apiLevel(): number {
  return Platform.OS === "android" && typeof Platform.Version === "number" ? Platform.Version : 0;
}

export function useReduceMotion(): boolean {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then((v) => live && setOn(!!v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.("reduceMotionChanged", (v: boolean) => setOn(!!v));
    return () => {
      live = false;
      sub?.remove?.();
    };
  }, []);
  return on;
}

export function useDeviceFacts(slow = false): DeviceFacts {
  const reduceMotion = useReduceMotion();
  return { os: Platform.OS, apiLevel: apiLevel(), reduceMotion, skia: skiaReady(), slow };
}

/**
 * Counts frames while `on` (a run, on AUTO at FULL). Calls onSlow once when two
 * windows in a row run under SLOW_FPS. requestAnimationFrame only: no native code.
 */
export function useFrameWatch(on: boolean, onSlow: () => void) {
  const cb = React.useRef(onSlow);
  cb.current = onSlow;
  React.useEffect(() => {
    if (!on || typeof requestAnimationFrame !== "function") return;
    let frames = 0;
    let start = Date.now();
    let raf = 0;
    let done = false;
    const windows: number[] = [];
    const tick = () => {
      frames++;
      const now = Date.now();
      if (now - start >= SLOW_WINDOW_MS) {
        // a window much longer than planned means the app was paused or in the background: don't count it
        if (now - start <= SLOW_WINDOW_MS * 2) windows.push((frames * 1000) / (now - start));
        frames = 0;
        start = now;
        if (!done && tooSlow(windows)) {
          done = true;
          cb.current();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on]);
}
