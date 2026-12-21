// Picks the music for the current screen: the Ranked loop in Ranked, the run
// loop in other runs, the menu loop everywhere else. Renders nothing.
import { useEffect } from "react";
import { AppState } from "react-native";
import { useGlobalSearchParams, usePathname } from "expo-router";
import { usePlayer } from "@/src/state/player";
import { pauseMusic, resumeMusic, setMusic } from "@/src/music";
import { hasMusic } from "@/src/musicTracks";

export function MusicDirector() {
  const path = usePathname();
  const { ready, settings } = usePlayer();
  const { mode } = useGlobalSearchParams<{ mode?: string }>();
  // menus play the home radio's station (1.0); unknown values fall back to the menu track
  const station = settings.radio === "run" || settings.radio === "ranked" ? settings.radio : "menu";
  const scene = path.startsWith("/game") ? (mode === "ranked" ? "ranked" : "run") : station;

  useEffect(() => {
    if (!ready || !hasMusic()) return;
    setMusic(settings.music ? scene : "silent", settings.musicVolume);
  }, [ready, scene, settings.music, settings.musicVolume]);

  useEffect(() => {
    if (!hasMusic()) return;
    const sub = AppState.addEventListener("change", (st: string) => (st === "active" ? resumeMusic() : pauseMusic()));
    return () => sub.remove();
  }, []);

  return null;
}
