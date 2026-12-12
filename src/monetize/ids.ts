// Store and ad IDs. Paste the real AdMob ad unit IDs here once build has
// created them (AdMob console > Apps > Checkpoint: Rush > Ad units). While a
// field is empty, or in development builds, Google's public test units are
// used, so no real ads are ever served by accident.
// The AdMob *app* ID lives in modules/monetize/android/src/main/AndroidManifest.xml.

/** One-time, non-consumable Play product. Price set in Play Console ($2.99 USD). */
export const SUPPORTER_PRODUCT = "supporter";

export const AD_UNITS = {
  interstitial: "ca-app-pub-7478101739297329/6375781517", // "Rush Between Runs"
  rewarded: "ca-app-pub-7478101739297329/2026180802", // "Rush Daily Bonus"
};

export const TEST_AD_UNITS = {
  interstitial: "ca-app-pub-3940256099942544/1033173712",
  rewarded: "ca-app-pub-3940256099942544/5224354917",
};

declare const __DEV__: boolean;

export function adUnit(kind: keyof typeof AD_UNITS): string {
  const dev = typeof __DEV__ !== "undefined" && __DEV__;
  return !dev && AD_UNITS[kind] ? AD_UNITS[kind] : TEST_AD_UNITS[kind];
}
