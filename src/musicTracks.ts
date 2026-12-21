// Soundtrack registry. The owner's Pixabay tracks (DEVLOG 2026-10-27, night):
// trimmed, loudness-matched loops. Switched on by the owner on 2026-12-21
// after the Content ID check. Pixabay asks for no credit; they're credited anyway.
export const MUSIC_TRACKS: { menu: number | null; run: number | null; ranked: number | null } = {
  menu: require("../assets/music/menu.mp3"),
  run: require("../assets/music/run.mp3"),
  ranked: require("../assets/music/ranked.mp3"),
};

/** Shown in Settings > Music credits. */
export const MUSIC_CREDITS: string[] = [
  "Menu: “Long Day” by purrplecat · Pixabay",
  "Runs: “Epic Emotional Adventure” by kornevmusic · Pixabay",
  "Ranked: “Cinematic Music” by NastelBom · Pixabay",
];

export function hasMusic(): boolean {
  return MUSIC_TRACKS.menu !== null || MUSIC_TRACKS.run !== null;
}
