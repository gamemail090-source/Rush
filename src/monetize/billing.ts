// The Supporter pack: one non-consumable Play product. Ownership belongs to
// the Google account, so it restores on any device signed in to the same
// account (ownedProducts asks Google every launch).
import { Platform } from "react-native";
import { MonetizeNativeModule, PurchaseOutcome } from "@/modules/monetize";
import { SUPPORTER_PRODUCT } from "./ids";

const native = Platform.OS === "android" ? MonetizeNativeModule : null;

export function billingAvailable(): boolean {
  return !!native;
}

/** true/false from Google, or null when Play couldn't be reached (keep the cached value). */
export async function ownsSupporter(): Promise<boolean | null> {
  if (!native) return null;
  try {
    const r = await native.ownedProducts();
    return r.ok ? r.products.includes(SUPPORTER_PRODUCT) : null;
  } catch {
    return null;
  }
}

export async function supporterPrice(): Promise<string | null> {
  if (!native) return null;
  try {
    return await native.productPrice(SUPPORTER_PRODUCT);
  } catch {
    return null;
  }
}

export async function buySupporter(): Promise<PurchaseOutcome> {
  if (!native) return "unavailable";
  try {
    return await native.purchase(SUPPORTER_PRODUCT);
  } catch {
    return "error";
  }
}
