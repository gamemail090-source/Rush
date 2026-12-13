// 0.7: share a finished run as a picture (the run card on the results screen).
// react-native-view-shot takes the picture and expo-sharing opens the share
// sheet. Both are native modules, loaded lazily and only when the build has
// them; otherwise (older builds, web) we fall back to sharing a line of text.
import { NativeModules, Platform, Share, TurboModuleRegistry } from "react-native";
import { requireOptionalNativeModule } from "expo";
import type { RunSummary } from "./game/types";
import { shareText } from "./game/shareText";

type ViewShot = typeof import("react-native-view-shot");
type Sharing = typeof import("expo-sharing");

let libs: { shot: ViewShot; sharing: Sharing } | null | undefined;
function native(): { shot: ViewShot; sharing: Sharing } | null {
  if (libs !== undefined) return libs;
  libs = null;
  if (Platform.OS === "web") return libs;
  try {
    const hasShot = !!(TurboModuleRegistry.get("RNViewShot") ?? NativeModules.RNViewShot);
    const hasSharing = !!requireOptionalNativeModule("ExpoSharing");
    if (!hasShot || !hasSharing) return libs;
    /* eslint-disable @typescript-eslint/no-require-imports */
    libs = { shot: require("react-native-view-shot") as ViewShot, sharing: require("expo-sharing") as Sharing };
    /* eslint-enable @typescript-eslint/no-require-imports */
  } catch {
    libs = null;
  }
  return libs;
}

/** True when this build can share the run card as a picture. */
export function canShareImage(): boolean {
  return native() !== null;
}

/**
 * Shares the run: a picture of `view` when the build can, otherwise text.
 * Resolves true if a share sheet opened.
 */
export async function shareRun(view: unknown, s: RunSummary): Promise<boolean> {
  const n = native();
  if (n && view) {
    try {
      const uri = await n.shot.captureRef(view as never, { format: "png", quality: 1, result: "tmpfile" });
      if (await n.sharing.isAvailableAsync()) {
        await n.sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share your run" });
        return true;
      }
    } catch {
      // fall through to text
    }
  }
  try {
    await Share.share({ message: shareText(s) });
    return true;
  } catch {
    return false;
  }
}
