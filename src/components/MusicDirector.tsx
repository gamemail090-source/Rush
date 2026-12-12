// Picks the music for the current screen: the run loop during a run, the
// menu loop everywhere else. Renders nothing.
import { useEffect } from "react";
import { AppState } from "react-native";
import { usePathname } from "expo-router";
import { usePlayer } from "@/src/state/player";
import { pauseMusic, resumeMusic, setMusic } from "@/src/music";
import { hasMusic } from "@/src/musicTracks";

export function MusicDirector() {
  const path = usePathname();
  const { ready, settings } = usePlayer();
  const scene = path.startsWith("/game") ? "run" : "menu";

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
