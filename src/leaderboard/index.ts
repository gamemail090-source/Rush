// Leaderboards for Checkpoint: Rush, backed by Google Play Games Services.
// No server of our own: Google stores scores, handles player names and
// sign-in, and resets the daily/weekly views. When Play Games isn't available
// (web, emulator without Play, IDs not set yet) everything degrades to
// on-device personal bests.
import { Platform } from "react-native";
import { PlayGamesNativeModule, NativeScore } from "@/modules/play-games";
import { Mode } from "@/src/game/types";
import { ACHIEVEMENT_IDS, LEADERBOARD_IDS } from "./ids";
import { AchievementUpdate } from "./achievements";

export type Span = "daily" | "weekly" | "all";
export type BoardEntry = NativeScore;

const native = Platform.OS === "android" ? PlayGamesNativeModule : null;

function idFor(mode: Mode): string | null {
  const id = LEADERBOARD_IDS[mode];
  return id ? id : null;
}

/** True when the native bridge exists and this mode has a leaderboard ID. */
export function boardsConfigured(mode: Mode): boolean {
  return !!native && !!idFor(mode);
}

export async function isSignedIn(): Promise<boolean> {
  if (!native) return false;
  try {
    return await native.isAuthenticated();
  } catch {
    return false;
  }
}

export async function signIn(): Promise<boolean> {
  if (!native) return false;
  try {
    return await native.signIn();
  } catch {
    return false;
  }
}

/**
 * Submit a score. Resolves false (never throws) if it couldn't be posted.
 * `tag` carries the player's card (banner, icon, title) for other players'
 * boards; builds without the tagged call post the score without it.
 */
export async function submitScore(mode: Mode, score: number, tag?: string): Promise<boolean> {
  const id = idFor(mode);
  if (!native || !id || score <= 0) return false;
  try {
    if (!(await native.isAuthenticated())) return false;
    if (tag && typeof native.submitScoreTagged === "function") {
      try {
        return await native.submitScoreTagged(id, Math.round(score), tag);
      } catch {
        // fall through to an untagged post
      }
    }
    return await native.submitScore(id, Math.round(score));
  } catch {
    return false;
  }
}

export async function loadTop(mode: Mode, span: Span, max = 25): Promise<BoardEntry[]> {
  const id = idFor(mode);
  if (!native || !id) return [];
  try {
    return await native.loadTopScores(id, span, max);
  } catch {
    return [];
  }
}

/** Opens Google's own full-screen leaderboard UI. */
export async function showBoard(mode: Mode): Promise<boolean> {
  const id = idFor(mode);
  if (!native || !id) return false;
  return openWithRetry(() => native.showLeaderboard(id));
}

/**
 * Opens one of Google's Play Games screens. If the first try fails (most
 * often a sign-in that has gone stale since the screen loaded), signs in
 * again and tries once more. Resolves false if Play still can't open it.
 */
async function openWithRetry(open: () => Promise<boolean>): Promise<boolean> {
  if (!native) return false;
  try {
    if (await open()) return true;
    if (!(await native.signIn())) return false;
    return !!(await open());
  } catch {
    return false;
  }
}

/** Sends a run's achievement unlocks and progress to Play (no-op if unavailable). */
export async function reportAchievements(update: AchievementUpdate): Promise<void> {
  if (!native) return;
  try {
    if (!(await native.isAuthenticated())) return;
    for (const key of update.unlock) {
      const id = ACHIEVEMENT_IDS[key];
      if (id) native.unlockAchievement(id);
    }
    for (const [key, steps] of Object.entries(update.steps)) {
      const id = ACHIEVEMENT_IDS[key as keyof typeof ACHIEVEMENT_IDS];
      if (id && steps && steps > 0) native.setAchievementSteps(id, Math.floor(steps));
    }
  } catch {
    // never let achievements break the results screen
  }
}

export function achievementsConfigured(): boolean {
  return !!native && Object.values(ACHIEVEMENT_IDS).some((id) => !!id);
}

export async function showAchievements(): Promise<boolean> {
  if (!native) return false;
  return openWithRetry(() => native.showAchievements());
}

/** Where the player stands on a board, e.g. for "better than 73% today". Null if unknown. */
export async function standing(mode: Mode, span: Span): Promise<{ rank: number; total: number } | null> {
  const id = idFor(mode);
  if (!native || !id) return null;
  try {
    if (!(await native.isAuthenticated())) return null;
    return await native.playerStanding(id, span);
  } catch {
    return null;
  }
}

// ---- 1.0: friends boards -------------------------------------------------------

export type FriendsResult = { status: "ok" | "consent" | "error" | "update"; scores: BoardEntry[] };

/** A board of just the player's Play Games friends. "update": this build has no friends support yet. */
export async function loadFriends(mode: Mode, span: Span, max = 25): Promise<FriendsResult> {
  const id = idFor(mode);
  if (!native || !id) return { status: "error", scores: [] };
  if (!native.loadFriendsScores) return { status: "update", scores: [] };
  try {
    const r = await native.loadFriendsScores(id, span, max);
    return { status: r?.status ?? "error", scores: r?.scores ?? [] };
  } catch {
    return { status: "error", scores: [] };
  }
}

/** Google's one-time "let Rush see your friends list" screen. */
export async function askFriendsConsent(): Promise<boolean> {
  try {
    return (await native?.askFriendsConsent?.()) ?? false;
  } catch {
    return false;
  }
}

export function profilesAvailable(): boolean {
  return !!native?.showProfile;
}

/** Another player's Play Games profile: compare, and send a friend invite. */
export async function showProfile(playerId: string | undefined): Promise<boolean> {
  if (!playerId) return false;
  try {
    return (await native?.showProfile?.(playerId)) ?? false;
  } catch {
    return false;
  }
}
