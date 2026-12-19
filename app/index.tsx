import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { usePlayer } from "@/src/state/player";
import { todayKey } from "@/src/game/rng";
import { haptic } from "@/src/haptics";

// Boot / loading screen: the Terminal title art, then a short boot sequence
// typed onto a CRT panel while the save loads. The last line waits for the
// player's file, so this is a real loading screen, not a fixed delay.
// Tapping finishes the sequence; tapping again (or once it's done) enters.

const WIDTH = 30;
const dots = (label: string, value: string) =>
  `> ${label} ${".".repeat(Math.max(2, WIDTH - label.length - value.length))} ${value}`;

const LINE_MS = 260;

export default function Boot() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { ready, settings } = usePlayer();

  const lines = useMemo(
    () => [
      "MINISTRY OF ADMISSION · TERMINAL R-7",
      dots("STAMP INK", "FULL"),
      dots(`RULES ${todayKey()}`, "OK"),
      dots("CROSSER QUEUE", "OPEN"),
      dots("INSPECTOR FILE", "OK"),
    ],
    [],
  );

  // Lines before the last can type out on their own; the last needs the save.
  const [shown, setShown] = useState(0);
  const total = lines.length;
  const canFinish = ready;
  const done = shown >= total && ready;
  const entered = useRef(false);

  useEffect(() => {
    if (shown >= total) return;
    if (shown === total - 1 && !canFinish) return; // wait for the save
    const t = setTimeout(() => setShown((n) => n + 1), LINE_MS);
    return () => clearTimeout(t);
  }, [shown, total, canFinish]);

  const blink = useSharedValue(1);
  useEffect(() => {
    blink.value = withRepeat(withTiming(0.2, { duration: 600, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [blink]);
  const blinkStyle = useAnimatedStyle(() => ({ opacity: blink.value }));

  const onPress = () => {
    if (!done) {
      if (ready) setShown(total); // skip the typing
      return;
    }
    if (entered.current) return;
    entered.current = true;
    haptic("medium", settings.haptics);
    router.replace("/home");
  };

  const progress = Math.min(1, shown / total);

  return (
    <Pressable testID="boot-screen" accessibilityLabel="Tap to begin duty" style={styles.root} onPress={onPress}>
      <View style={[styles.body, { paddingTop: insets.top + spacing.lg }]}>
        {/* 1.0: a Ministry poster pinned to the guardroom wall */}
        <Animated.View entering={FadeIn.duration(500)} style={styles.poster}>
          <View style={styles.posterBand}>
            <Txt variant="poster" weight={600} size={11} color={colors.posterCream} letterSpacing={2.5}>
              MINISTRY OF ADMISSION · KESTRIAN BORDER
            </Txt>
          </View>
          <Image
            source={require("../assets/images/title-art.png")}
            style={styles.art}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <View style={styles.titleBlock}>
            <Txt variant="poster" weight={700} size={54} uppercase color={colors.posterInk} letterSpacing={4} style={{ lineHeight: 62 }}>
              CHECKPOINT
            </Txt>
            <View style={styles.badge}>
              <Txt variant="poster" weight={700} size={26} uppercase color={colors.posterCream} letterSpacing={10}>
                RUSH
              </Txt>
            </View>
            <Txt variant="type" weight={700} size={11} color={colors.posterInk} style={{ marginTop: 6, opacity: 0.75 }}>
              EVERY PAPER CHECKED. EVERY GATE KEPT.
            </Txt>
          </View>
          <View style={[styles.pin, { left: 10 }]} />
          <View style={[styles.pin, { right: 10 }]} />
        </Animated.View>

        <View style={styles.crt} testID="boot-log">
          {lines.slice(0, shown).map((l, i) => {
            const isLast = i === total - 1;
            return (
              <Txt
                key={i}
                variant="mono"
                weight={i === 0 ? 700 : 500}
                size={11}
                color={i === 0 ? colors.screenAccent : isLast ? colors.screenGood : colors.screenText}
                numberOfLines={1}
              >
                {l}
              </Txt>
            );
          })}
          {shown < total && (
            <Animated.View style={blinkStyle}>
              <Txt variant="mono" weight={700} size={11} color={colors.screenAccent}>
                {shown === total - 1 && !ready ? "> LOADING INSPECTOR FILE ▌" : "▌"}
              </Txt>
            </Animated.View>
          )}
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
        </View>
      </View>

      <Animated.View style={[styles.footer, { paddingBottom: insets.bottom + spacing.xl }, done ? blinkStyle : { opacity: 0.35 }]}>
        <Txt variant="poster" weight={700} size={16} color={colors.posterCream} letterSpacing={3}>
          {done ? "▸ TAP TO BEGIN DUTY" : "BOOTING…"}
        </Txt>
      </Animated.View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.wall },
  body: { flex: 1, paddingHorizontal: spacing.lg, justifyContent: "center", gap: spacing.lg },
  poster: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 420,
    backgroundColor: colors.posterCream,
    borderRadius: 2,
    paddingBottom: spacing.md,
    transform: [{ rotate: "-1.2deg" }],
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  posterBand: { backgroundColor: colors.posterRed, paddingVertical: 6, alignItems: "center", marginBottom: spacing.sm },
  art: { width: "100%", aspectRatio: 2, maxHeight: 190 },
  titleBlock: { alignItems: "center", gap: 2 },
  badge: { backgroundColor: colors.posterRed, paddingHorizontal: spacing.md, paddingVertical: 1, borderRadius: 2, marginTop: 2 },
  pin: { position: "absolute", top: 4, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brass, borderWidth: 1, borderColor: colors.brassDark },
  crt: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 420,
    minHeight: 120,
    backgroundColor: colors.screen,
    borderWidth: 3,
    borderColor: colors.brass,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 3,
  },
  track: { height: 6, backgroundColor: colors.screenWell, borderRadius: 3, overflow: "hidden", marginTop: "auto" },
  fill: { height: "100%", backgroundColor: colors.screenAccent },
  footer: { alignItems: "center" },
}));
