// Rating and sharing the app.
import { Linking, Platform, Share } from "react-native";
import { PlayGamesNativeModule } from "@/modules/play-games";

export const PACKAGE = "app.checkpoint.rush";
export const STORE_URL = `https://play.google.com/store/apps/details?id=${PACKAGE}`;

/** The RATE button: opens the Play Store page (always works, unlike the quota-limited in-app card). */
export async function openStorePage(): Promise<void> {
  try {
    await Linking.openURL(`market://details?id=${PACKAGE}`);
  } catch {
    try {
      await Linking.openURL(STORE_URL);
    } catch {
      // no store and no browser: nothing to do
    }
  }
}

/** Google's in-app review card. Resolves false if it couldn't start (old build, no Play). */
export async function maybeAskForReview(): Promise<boolean> {
  const native = Platform.OS === "android" ? PlayGamesNativeModule : null;
  if (!native || typeof native.requestReview !== "function") return false;
  try {
    return await native.requestReview();
  } catch {
    return false;
  }
}

/** The SHARE button: the system share sheet with the Play Store link. */
export async function shareApp(): Promise<void> {
  try {
    await Share.share({
      message: `I'm stamping passports at the border in Checkpoint: Rush. Think you can spot the forgeries? ${STORE_URL}`,
    });
  } catch {
    // share sheet dismissed or unavailable
  }
}
