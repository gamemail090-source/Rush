// Hooks for the 1.0 GRAPHICS setting. The rules themselves are in
// src/game/graphicsLevel.ts (pure, checked by tools/sim.ts).

import React from "react";
import { AccessibilityInfo, Platform } from "react-native";
import { skiaReady } from "@/src/fx/skia";
import type { DeviceFacts } from "@/src/game/graphicsLevel";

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

export function useDeviceFacts(): DeviceFacts {
  const reduceMotion = useReduceMotion();
  return { os: Platform.OS, apiLevel: apiLevel(), reduceMotion, skia: skiaReady() };
}
