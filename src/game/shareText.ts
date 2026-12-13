// 0.7: the text shared with a run when the build can't share the picture.
import type { RunSummary } from "./types";
import { MODES } from "./modes";

export const STORE_LINK = "https://play.google.com/store/apps/details?id=app.checkpoint.rush";

/** One line of text about the run (the fallback, and handy for tests). */
export function shareText(s: RunSummary): string {
  const mode = MODES[s.mode].label;
  const what =
    s.mode === "career" && s.careerDay
      ? `Day ${s.careerDay} of my First Month: ${"★".repeat(s.stars ?? 0)}${"☆".repeat(3 - (s.stars ?? 0))}`
      : MODES[s.mode].scoring === "count"
        ? `${s.processed} crossers processed`
        : `${s.score} points`;
  const day = s.mode === "daily" && s.dayKey ? ` (${s.dayKey})` : "";
  return `Checkpoint: Rush · ${mode}${day}: ${what}, ${Math.round(s.accuracy * 100)}% right. Can you beat it? ${STORE_LINK}`;
}

