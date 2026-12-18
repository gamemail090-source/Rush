import { usePlayer } from "@/src/state/player";
import { GraphicsLevel, resolveGraphics, useDeviceFacts } from "@/src/graphics";

// The graphics level to draw at right now: "full" or "low".
export function useGraphics(): GraphicsLevel {
  const { settings } = usePlayer();
  const facts = useDeviceFacts(!!settings.autoLow);
  return resolveGraphics(settings.graphics, facts);
}
