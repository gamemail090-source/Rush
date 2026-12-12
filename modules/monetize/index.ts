// JS face of the local Monetize native module (Android only): Play Billing
// for the Supporter pack, AdMob ads and Google's consent form.
// null when the module isn't in the build (web, Expo Go, before a rebuild).
import { requireOptionalNativeModule } from "expo-modules-core";

export type PurchaseOutcome = "purchased" | "pending" | "cancelled" | "owned" | "unavailable" | "error";
export type RewardOutcome = "earned" | "skipped" | "unavailable";

export interface MonetizeNative {
  ownedProducts(): Promise<{ ok: boolean; products: string[] }>;
  productPrice(productId: string): Promise<string | null>;
  purchase(productId: string): Promise<PurchaseOutcome>;
  startAds(interstitialId: string, rewardedId: string): Promise<{ canRequestAds: boolean; privacyOptions: boolean }>;
  showPrivacyOptions(): Promise<boolean>;
  interstitialReady(): boolean;
  rewardedReady(): boolean;
  showInterstitial(): Promise<boolean>;
  showRewarded(): Promise<RewardOutcome>;
  preloadAds(): void;
}

export const MonetizeNativeModule = requireOptionalNativeModule<MonetizeNative>("Monetize");
