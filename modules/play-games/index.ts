// JS face of the local PlayGames native module (Android only).
// Returns null when the native module isn't in the build (web, Expo Go,
// or before the first native rebuild), so callers can fall back cleanly.
import { requireOptionalNativeModule } from "expo-modules-core";

export interface NativeScore {
  rank: number;
  name: string;
  score: number;
  me: boolean;
  tag?: string; // the score tag (Rush: banner, icon and title codes); missing on older builds
  playerId?: string; // 1.0: for opening their Play Games profile
}

/** 1.0: a friends board, or why there isn't one. */
export interface FriendsBoard {
  status: "ok" | "consent" | "error";
  scores: NativeScore[];
}

export interface PlayGamesNative {
  isAuthenticated(): Promise<boolean>;
  signIn(): Promise<boolean>;
  submitScore(leaderboardId: string, score: number): Promise<boolean>;
  /** Newer builds only: Google Play's in-app review card. */
  requestReview?(): Promise<boolean>;
  /** Newer builds only: submit with a score tag (≤64 URI-safe characters). */
  submitScoreTagged?(leaderboardId: string, score: number, tag: string): Promise<boolean>;
  showLeaderboard(leaderboardId: string): Promise<boolean>;
  unlockAchievement(id: string): void;
  setAchievementSteps(id: string, steps: number): void;
  showAchievements(): Promise<boolean>;
  /** Saved Games: texts of the cloud save (2 on a device conflict), [] if none, null on failure. */
  loadSave(name: string): Promise<string[] | null>;
  writeSave(name: string, data: string, description: string): Promise<boolean>;
  /** The player's rank and the number of scores on a board, or null. */
  playerStanding(leaderboardId: string, span: "daily" | "weekly" | "all"): Promise<{ rank: number; total: number } | null>;
  loadTopScores(leaderboardId: string, span: "daily" | "weekly" | "all", max: number): Promise<NativeScore[]>;
  /** 1.0 builds: scores of the player's Play Games friends. */
  loadFriendsScores?(leaderboardId: string, span: "daily" | "weekly" | "all", max: number): Promise<FriendsBoard>;
  /** 1.0 builds: Google's one-time consent screen to see the friends list. */
  askFriendsConsent?(): Promise<boolean>;
  /** 1.0 builds: another player's Play Games profile (compare, add friend). */
  showProfile?(playerId: string): Promise<boolean>;
}

export const PlayGamesNativeModule = requireOptionalNativeModule<PlayGamesNative>("PlayGames");
