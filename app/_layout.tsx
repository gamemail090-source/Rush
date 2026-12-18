import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { ActivityIndicator, LogBox, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";

import { ErrorBoundary } from "@/src/components/error-boundary";
import { queryClient } from "@/src/query-client";
import { PlayerProvider, usePlayer } from "@/src/state/player";
import { buildColors, themes, ThemeProvider } from "@/src/theme";
import { effectiveCosmetics } from "@/src/cosmetics";
import { playerTier } from "@/src/game/scoring";
import { startAds } from "@/src/monetize/ads";
import { MusicDirector } from "@/src/components/MusicDirector";
import { loadSkiaWeb } from "@/src/fx/loadSkiaWeb";

LogBox.ignoreAllLogs(true);

export default function RootLayout() {
  const [loaded] = useFonts({
    Barlow: require("../assets/fonts/BarlowCondensed-Regular.ttf"),
    "Barlow-Medium": require("../assets/fonts/BarlowCondensed-Medium.ttf"),
    "Barlow-SemiBold": require("../assets/fonts/BarlowCondensed-SemiBold.ttf"),
    "Barlow-Bold": require("../assets/fonts/BarlowCondensed-Bold.ttf"),
    PlexMono: require("../assets/fonts/IBMPlexMono-Regular.ttf"),
    "PlexMono-Medium": require("../assets/fonts/IBMPlexMono-Medium.ttf"),
    "PlexMono-Bold": require("../assets/fonts/IBMPlexMono-Bold.ttf"),
    Oswald: require("../assets/fonts/Oswald-Regular.ttf"),
    "Oswald-Medium": require("../assets/fonts/Oswald-Medium.ttf"),
    "Oswald-SemiBold": require("../assets/fonts/Oswald-SemiBold.ttf"),
    "Oswald-Bold": require("../assets/fonts/Oswald-Bold.ttf"),
    CourierPrime: require("../assets/fonts/CourierPrime-Regular.ttf"),
    "CourierPrime-Bold": require("../assets/fonts/CourierPrime-Bold.ttf"),
  });

  // Web build only: wait for Skia's engine (phones have it built in).
  const [skiaWeb, setSkiaWeb] = React.useState(Platform.OS !== "web");
  React.useEffect(() => {
    if (!skiaWeb) loadSkiaWeb().finally(() => setSkiaWeb(true));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: themes.dark.surface }}>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <PlayerProvider>
              <ThemedStack loaded={loaded && skiaWeb} />
            </PlayerProvider>
          </SafeAreaProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}

// Applies the player's cosmetics (desk finish, CRT phosphor) to every screen.
// Anything no longer available (a Loaner Desk that ran out) falls back to the default.
function ThemedStack({ loaded }: { loaded: boolean }) {
  const { ready, cosmetics, progress, supporter, boosts, settings } = usePlayer();
  const loaner = boosts.loanerUntil > Date.now();
  const shown = React.useMemo(
    () => effectiveCosmetics(cosmetics, { tier: playerTier(progress), supporter, loaner }),
    [cosmetics, progress.best.ranked, progress.obsidianKept, supporter, loaner],
  );
  const colors = React.useMemo(() => buildColors(shown, settings.highContrast), [shown, settings.highContrast]);

  // Consent form (where the law needs one) and ad loading, once per launch.
  React.useEffect(() => {
    if (ready) startAds();
  }, [ready]);

  return (
    <ThemeProvider value={colors}>
      <MusicDirector />
      <StatusBar style={shown.desk === "obsidian" ? "light" : "dark"} />
      {loaded ? (
        // On tablets, foldables and Chromebooks (any orientation) the game sits
        // in a centred column the width of a large phone, on the desk colour.
        <View style={{ flex: 1, alignItems: "center", backgroundColor: colors.surfaceTertiary }}>
          <View style={{ flex: 1, width: "100%", maxWidth: 600 }}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.surface },
                animation: "fade",
              }}
            />
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      )}
    </ThemeProvider>
  );
}
