// Soundtrack registry. Empty on purpose: tracks are added here only once
// their licence is confirmed for use inside a game (see DEVLOG, 2026-10-27).
//
// To add one: copy the file to assets/music/ (OGG or MP3, ideally under
// 3 MB, made to loop), then for example:
//   menu: require("../assets/music/menu.mp3"),
// and add a credit line if the licence asks for attribution.
export const MUSIC_TRACKS: { menu: number | null; run: number | null } = {
  menu: null,
  run: null,
};

/** Shown in Settings > Music credits. E.g. "“Title” by Artist · Licence". */
export const MUSIC_CREDITS: string[] = [];

export function hasMusic(): boolean {
  return MUSIC_TRACKS.menu !== null || MUSIC_TRACKS.run !== null;
}
