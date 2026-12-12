// Cloud save through Google Play Games Saved Games: progress, XP, Ranked bests
// (and so every Ranked unlock), Shift rule book and chosen cosmetics follow
// the player's Google Play account to a new device. The Supporter purchase
// restores separately through Play Billing.
import { Platform } from "react-native";
import { PlayGamesNativeModule } from "@/modules/play-games";
import { CloudSave, normalizeSave } from "./merge";

const native = Platform.OS === "android" ? PlayGamesNativeModule : null;
const SAVE_NAME = "rush-progress";

export function cloudAvailable(): boolean {
  return !!native;
}

/** Saves found in the cloud ([] = none yet), or null if the cloud couldn't be read. */
export async function readCloud(): Promise<CloudSave[] | null> {
  if (!native) return null;
  try {
    if (!(await native.isAuthenticated())) return null;
    const texts = await native.loadSave(SAVE_NAME);
    if (!texts) return null;
    const out: CloudSave[] = [];
    for (const t of texts) {
      try {
        const s = normalizeSave(JSON.parse(t));
        if (s) out.push(s);
      } catch {
        // unreadable copy: skip it
      }
    }
    return out;
  } catch {
    return null;
  }
}

export async function writeCloud(save: CloudSave): Promise<boolean> {
  if (!native) return false;
  try {
    if (!(await native.isAuthenticated())) return false;
    const desc = `Inspector · ${save.progress.xp} XP · Ranked best ${save.progress.best.ranked}`;
    return await native.writeSave(SAVE_NAME, JSON.stringify(save), desc);
  } catch {
    return false;
  }
}
