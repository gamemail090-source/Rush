// Lightweight SFX via expo-audio. Players are created lazily and reused.
// All calls are gated by the caller passing `enabled` (from settings.sound).
import { createAudioPlayer, type AudioPlayer } from "expo-audio";

type Sfx = "tap" | "stamp" | "correct" | "wrong" | "tick" | Desk;

// The stamp and where the papers go (tools/sfx/make_stamp_sfx.py, original sounds).
export type Desk = "slam" | "slam_gold" | "slide" | "shove" | "clank" | "buzz" | "pin" | "typekey" | "siren";

const SOURCES: Record<Sfx, number> = {
  tap: require("../assets/sfx/tap.wav"),
  stamp: require("../assets/sfx/stamp.wav"),
  correct: require("../assets/sfx/correct.wav"),
  wrong: require("../assets/sfx/wrong.wav"),
  tick: require("../assets/sfx/tick.wav"),
  slam: require("../assets/sfx/slam.wav"),
  slam_gold: require("../assets/sfx/slam_gold.wav"),
  slide: require("../assets/sfx/slide.wav"),
  shove: require("../assets/sfx/shove.wav"),
  clank: require("../assets/sfx/clank.wav"),
  buzz: require("../assets/sfx/buzz.wav"),
  // 1.0 (tools/sfx/make_booth_sfx.py, original sounds)
  pin: require("../assets/sfx/pin.wav"),
  typekey: require("../assets/sfx/typekey.wav"),
  siren: require("../assets/sfx/siren.wav"),
};

// The crossers: papers on the desk, how they take your stamp, and the klaxon
// when a WANTED crosser, a briber or The Forger is caught. Synthesised by
// tools/sfx/make_crowd_sfx.py (original sounds, no samples).
export type Crowd = "paper" | "murmur" | "grumble" | "gasp" | "alarm" | "boots" | "sting" | "foghorn";

const CROWD: Record<Crowd, number> = {
  paper: require("../assets/sfx/paper.wav"),
  murmur: require("../assets/sfx/murmur.wav"),
  grumble: require("../assets/sfx/grumble.wav"),
  gasp: require("../assets/sfx/gasp.wav"),
  alarm: require("../assets/sfx/alarm.wav"),
  // 1.0: guards' boots (DETAIN), the CAUGHT sting, the Ferryman's fog horn
  boots: require("../assets/sfx/boots.wav"),
  sting: require("../assets/sfx/sting.wav"),
  foghorn: require("../assets/sfx/foghorn.wav"),
};

const crowdPlayers: Partial<Record<Crowd, AudioPlayer>> = {};

export function playCrowd(name: Crowd, enabled: boolean) {
  if (!enabled) return;
  try {
    if (!crowdPlayers[name]) crowdPlayers[name] = createAudioPlayer(CROWD[name]);
    const p = crowdPlayers[name];
    if (!p) return;
    p.seekTo(0);
    p.play();
  } catch {
    // audio not available: stay silent
  }
}

const players: Partial<Record<Sfx, AudioPlayer>> = {};

function getPlayer(name: Sfx): AudioPlayer | null {
  try {
    if (!players[name]) {
      players[name] = createAudioPlayer(SOURCES[name]);
    }
    return players[name] ?? null;
  } catch {
    return null;
  }
}

export function playSfx(name: Sfx, enabled: boolean, volume = 1) {
  if (!enabled) return;
  try {
    const p = getPlayer(name);
    if (!p) return;
    p.volume = Math.max(0, Math.min(1, volume));
    p.seekTo(0);
    p.play();
  } catch {
    // audio not available (e.g. web) — fail silently
  }
}
