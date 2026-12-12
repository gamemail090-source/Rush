// Ads for Checkpoint: Rush (AdMob through modules/monetize). Every call is
// safe without the native module (web, Expo Go): nothing is shown and
// bonuses can still be tested.
import { Platform } from "react-native";
import { MonetizeNativeModule, RewardOutcome } from "@/modules/monetize";
import { adUnit } from "./ids";

const native = Platform.OS === "android" ? MonetizeNativeModule : null;

let started: Promise<{ canRequestAds: boolean; privacyOptions: boolean }> | null = null;

/** True when this build includes the ads module. */
export function adsAvailable(): boolean {
  return !!native;
}

/**
 * Shows Google's consent form when required (EEA/UK and some US states) and
 * starts AdMob. Safe to call repeatedly; runs once per app launch.
 * Supporters still go through this, because rewarded bonus ads stay available
 * to them and the privacy choices button must work.
 */
export function startAds() {
  if (!native) return Promise.resolve({ canRequestAds: false, privacyOptions: false });
  if (!started) {
    started = native
      .startAds(adUnit("interstitial"), adUnit("rewarded"))
      .catch(() => ({ canRequestAds: false, privacyOptions: false }));
  }
  return started;
}

export async function privacyOptionsRequired(): Promise<boolean> {
  return (await startAds()).privacyOptions;
}

export async function showPrivacyOptions(): Promise<boolean> {
  if (!native) return false;
  try {
    return await native.showPrivacyOptions();
  } catch {
    return false;
  }
}

/** Resolves true if an interstitial was shown and closed. */
export async function showInterstitial(): Promise<boolean> {
  if (!native) return false;
  try {
    if (!(await startAds()).canRequestAds) return false;
    return await native.showInterstitial();
  } catch {
    return false;
  }
}

/** "earned" when the player watched to the end. */
export async function showRewarded(): Promise<RewardOutcome> {
  if (!native) return "unavailable";
  try {
    if (!(await startAds()).canRequestAds) return "unavailable";
    return await native.showRewarded();
  } catch {
    return "unavailable";
  }
}

export function preloadAds() {
  try {
    native?.preloadAds();
  } catch {
    // ignore
  }
}
