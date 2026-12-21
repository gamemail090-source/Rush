// Background music: a calm menu loop, a run loop and a Ranked loop, crossfaded when
// the scene changes, paused when the app goes to the background.
// Driven by <MusicDirector /> in app/_layout.tsx.
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { MUSIC_TRACKS } from "./musicTracks";

export type Scene = "menu" | "run" | "ranked" | "silent";
type Kind = "menu" | "run" | "ranked";

const players: Partial<Record<Kind, AudioPlayer>> = {};
let current: Kind | null = null;
let target = 0.6;
let fadeTimer: ReturnType<typeof setInterval> | null = null;

function player(kind: Kind): AudioPlayer | null {
  // Ranked falls back to the run loop if it has no track of its own
  const src = MUSIC_TRACKS[kind] ?? (kind === "ranked" ? MUSIC_TRACKS.run : null);
  if (src === null) return null;
  try {
    if (!players[kind]) {
      const p = createAudioPlayer(src);
      p.loop = true;
      p.volume = 0;
      players[kind] = p;
    }
    return players[kind] ?? null;
  } catch {
    return null;
  }
}

function fade(p: AudioPlayer, to: number, ms: number, done?: () => void) {
  const from = p.volume ?? 0;
  const steps = Math.max(1, Math.round(ms / 50));
  let i = 0;
  const t = setInterval(() => {
    i++;
    try {
      p.volume = from + ((to - from) * i) / steps;
    } catch {
      // ignore
    }
    if (i >= steps) {
      clearInterval(t);
      done?.();
    }
  }, 50);
  return t;
}

/** Switch to a scene at the given volume (0..1). "silent" fades everything out. */
export function setMusic(scene: Scene, volume: number) {
  target = Math.max(0, Math.min(1, volume));
  const next = scene === "silent" || target === 0 ? null : scene;
  if (fadeTimer) clearInterval(fadeTimer);
  try {
    if (current && current !== next) {
      const old = players[current];
      if (old) fade(old, 0, 400, () => old.pause());
    }
    current = next;
    if (!next) return;
    const p = player(next);
    if (!p) return;
    if (!p.playing) p.play();
    fadeTimer = fade(p, target, 600);
  } catch {
    // audio not available (web): stay quiet
  }
}

export function pauseMusic() {
  try {
    if (current) players[current]?.pause();
  } catch {
    // ignore
  }
}

export function resumeMusic() {
  try {
    if (current) players[current]?.play();
  } catch {
    // ignore
  }
}
