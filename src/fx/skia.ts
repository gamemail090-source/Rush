// Safe access to React Native Skia (1.0 painted graphics).
//
// Skia is loaded on first use, never at import time, so a build without its
// native part (an older dev client, a test) or the web build without CanvasKit
// simply gets `null` and draws the LOW look instead of crashing.

import { Platform } from "react-native";

type SkiaModule = typeof import("@shopify/react-native-skia");

let mod: SkiaModule | null | undefined;

export function skia(): SkiaModule | null {
  if (mod !== undefined) return mod;
  if (Platform.OS === "web" && !(globalThis as { CanvasKit?: unknown }).CanvasKit) return null; // not loaded yet: ask again later
  try {
    mod = require("@shopify/react-native-skia") as SkiaModule;
  } catch {
    mod = null;
  }
  return mod;
}

export function skiaReady(): boolean {
  return skia() != null;
}
