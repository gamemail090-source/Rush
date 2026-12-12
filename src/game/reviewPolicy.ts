// When to ask for a Google Play rating. Google's rules: no "do you like the
// app?" question first, never pester, and don't reward ratings. So:
// - a plain RATE button on the home screen, after 5 runs and 2 days of play,
//   until the player taps it (or hides it for two weeks);
// - Google's in-app review card at most 3 times, 45+ days apart, after 8+
//   runs, right after a good run (a new best, a commendation, or 85%+ correct).
//   Google also limits how often its card really appears.
export interface ReviewState {
  firstAt: number; // first launch (ms)
  lastAskAt: number; // last time the in-app card was requested
  asks: number;
  rated: boolean; // the player tapped RATE
  hiddenAt: number; // the player hid the RATE button
}

export const DEFAULT_REVIEW: ReviewState = { firstAt: 0, lastAskAt: 0, asks: 0, rated: false, hiddenAt: 0 };

const DAY = 86_400_000;

export function showRateButton(s: ReviewState, runs: number, now: number): boolean {
  if (s.rated || !s.firstAt) return false;
  if (runs < 5 || now - s.firstAt < 2 * DAY) return false;
  return !s.hiddenAt || now - s.hiddenAt >= 14 * DAY;
}

export function shouldAskNow(s: ReviewState, runs: number, goodRun: boolean, now: number): boolean {
  if (s.rated || !s.firstAt || !goodRun) return false;
  if (runs < 8 || now - s.firstAt < 3 * DAY) return false;
  if (s.asks >= 3) return false;
  return !s.lastAskAt || now - s.lastAskAt >= 45 * DAY;
}
