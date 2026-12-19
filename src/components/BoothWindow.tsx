// The booth window above the papers (1.0): the painted view of Greygate, the
// crosser you're inspecting, how they react to your stamp as they leave, and
// the queue waiting in the weather behind them. The date to check expiries
// against, today's WANTED poster and the queue count sit on the window frame.
// Everything here is cosmetic: it never changes scores, so boards stay fair.
import React, { useEffect } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeIn, SlideInDown, SlideInRight, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Face, Reaction } from "./Face";
import { Ambience } from "@/src/game/ambience";
import { boothDate } from "@/src/game/data";
import { Crosser } from "@/src/fx/Crosser";
import { BoothScene, gateLabelPos, Glass } from "@/src/fx/BoothScene";
import { useGraphics } from "@/src/fx/useGraphics";
import { useReduceMotion } from "@/src/graphics";
import { BribeEnvelope, CaughtStamp, Moment, MomentKind, Siren } from "@/src/fx/Moments";

export type { Reaction } from "./Face";

export const QUEUE_START = 6;
export const QUEUE_MAX = 20;
export const QUEUE_BUSY = 12;

const DAY_SCENE: Ambience = { sky: "day", weather: "clear", lanterns: false };

/** How tall the window is: a quarter of the screen, smaller in timed runs so the papers still fit. */
export function sceneHeight(screenH: number, compact: boolean): number {
  // compact: about the old window's height on small phones (the papers must fit without scrolling)
  const h = Math.round(screenH * (compact ? 0.15 : 0.23));
  return Math.max(compact ? 90 : 118, Math.min(compact ? 160 : 200, h));
}

/** The crosser who just left, sliding out with their reaction. */
function Departing({ seed, reaction, size, level, arrested }: { seed: number; reaction: Reaction; size: number; level: "full" | "low"; arrested?: boolean }) {
  const x = useSharedValue(0);
  const o = useSharedValue(1);
  useEffect(() => {
    if (arrested) {
      // detained: held between the guards, then led off to the left with them
      x.value = withDelay(300, withTiming(-size * 0.8, { duration: 300, easing: Easing.in(Easing.quad) }));
      o.value = withDelay(300, withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }));
      return;
    }
    x.value = withTiming(-size * 0.7, { duration: 650, easing: Easing.in(Easing.quad) });
    o.value = withTiming(0, { duration: 650, easing: Easing.in(Easing.quad) });
  }, [x, o, reaction, size, arrested]);
  const st = useAnimatedStyle(() => ({
    opacity: o.value,
    transform: [{ translateX: x.value }],
  }));
  return (
    <Animated.View style={[{ position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" }, st]} pointerEvents="none">
      <Crosser seed={seed} reaction={reaction} size={size} level={level} still />
    </Animated.View>
  );
}

interface Props {
  caseId: string;
  seed: number;
  nervous: boolean;
  departing: { id: number; seed: number; reaction: Reaction; moment?: MomentKind | null } | null;
  queue: number | null; // null: no queue in untimed modes
  supervisor: boolean;
  wanted?: { seed: number; crime: string } | null; // today's WANTED poster
  ambience?: Ambience | null; // the view behind the crosser
  date?: { d: number; m: number; y: number } | null; // today in the game: what every expiry is checked against
  regular?: { name: string; note: string } | null; // 0.7: a familiar face at the window
  compact?: boolean; // timed runs: a shorter window so the papers fit
  bribe?: boolean; // 1.0: the crosser pushes an envelope across the counter (the papers show it too)
  rushHour?: boolean; // 1.0: a siren light sweeps the booth
  // 1.0: untimed modes only: after an arrest the next crosser waits until the guards have gone.
  // Timed modes never hide the next face (the clock is running; Ranked can give 3 s a crosser).
  holdNext?: boolean;
  // 1.0: the photo on their papers, held up to the glass beside the face. Shown for every
  // crosser whose papers carry a photo, so it never gives an impostor away by appearing.
  photo?: number | null;
}

/** The date plate on the window frame: the date to check every expiry against. */
function DatePlate({ date }: { date: { d: number; m: number; y: number } }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const b = boothDate(date);
  return (
    // keyed by the date, so a new date (Ranked's rule changes) fades in where it's seen
    <Animated.View key={b.short} entering={FadeIn.duration(400)} style={styles.plate} testID="booth-date">
      <View style={styles.plateTag}>
        <Txt variant="display" weight={700} size={9} color={colors.onBrand} letterSpacing={1}>
          TODAY
        </Txt>
      </View>
      <Txt variant="type" weight={700} size={14} color={colors.posterInk} numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }}>
        {b.short}
      </Txt>
    </Animated.View>
  );
}

export function BoothWindow({ caseId, seed, nervous, departing, queue, supervisor, wanted, ambience, date, regular, compact, bribe, rushHour, holdNext, photo }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const level = useGraphics();
  const still = useReduceMotion();
  const { height: screenH } = useWindowDimensions();
  const [w, setW] = React.useState(0);
  const h = sceneHeight(screenH, !!compact);
  const amb = ambience ?? DAY_SCENE;
  const size = Math.round(h * 0.92);
  const busy = queue !== null && queue >= QUEUE_BUSY;
  const full = queue !== null && queue >= QUEUE_MAX - 2;
  const qColor = full ? colors.screenBad : busy ? colors.screenAccent : colors.posterCream;
  const gate = gateLabelPos(w, h);
  const arresting = !!holdNext && (departing?.moment === "guards" || departing?.moment === "caught");

  return (
    <View style={styles.frame} testID="booth-window">
      <View
        style={[styles.window, { height: h }]}
        onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}
        testID={ambience ? `booth-view-${ambience.sky}-${ambience.weather}` : undefined}
      >
        {w > 0 && <BoothScene width={w} height={h} level={level} ambience={amb} queue={queue} restless={busy} still={still} />}
        {w > 0 && (
          <View pointerEvents="none" style={{ position: "absolute", left: gate.left, top: Math.max(2, gate.top), width: gate.width, alignItems: "center" }}>
            <Txt variant="poster" weight={700} size={10} letterSpacing={3} color="#E8D9A8">
              GREYGATE
            </Txt>
          </View>
        )}

        {/* after an arrest the next crosser waits until the guards have gone, then slides in */}
        {!arresting && (
          <Animated.View key={caseId} entering={SlideInRight.duration(240)} style={styles.crosser}>
            <Crosser seed={seed} nervous={nervous} size={size} level={level} still={still} wave={!!regular} />
          </Animated.View>
        )}
        {departing && (
          <Departing key={departing.id} seed={departing.seed} reaction={departing.reaction} size={size} level={level} arrested={arresting} />
        )}
        {photo != null && !departing && !arresting && (
          <Animated.View
            key={`photo-${caseId}`}
            entering={still ? FadeIn.duration(200) : SlideInDown.delay(220).duration(260)}
            style={[styles.idPhoto, { width: Math.round(h * 0.3) + 8 }]}
            testID="booth-photo"
          >
            <Face seed={photo} size={Math.round(h * 0.3)} />
            <Txt variant="type" weight={700} size={7} color={colors.posterInk} letterSpacing={1}>
              PHOTO
            </Txt>
          </Animated.View>
        )}
        {bribe && !departing && <BribeEnvelope key={`bribe-${caseId}`} h={h} still={still} />}
        {departing?.moment && w > 0 && <Moment key={`m-${departing.id}`} kind={departing.moment} w={w} h={h} gate={gate} guards={!!holdNext} />}

        {rushHour && w > 0 && <Siren w={w} h={h} moving={level === "full" && !still} />}
        {w > 0 && <Glass width={w} height={h} level={level} />}

        {/* on the frame: the WANTED poster, a regular's name, the date, the queue */}
        {wanted && (
          <View style={styles.poster} testID="wanted-poster">
            <Txt variant="poster" weight={700} size={10} color="#7A1E14" letterSpacing={1.5}>
              WANTED
            </Txt>
            <Face seed={wanted.seed} size={Math.min(48, Math.round(h * 0.36))} />
            <Txt variant="type" weight={700} size={8} color="#3A2A1A" numberOfLines={1}>
              {wanted.crime}
            </Txt>
            {departing?.moment === "caught" && <CaughtStamp key={`c-${departing.id}`} />}
          </View>
        )}
        {regular && (
          <Animated.View key={regular.name} entering={FadeIn.duration(300)} style={styles.regular} testID="booth-regular">
            <Txt variant="poster" weight={600} size={10} color={colors.amber} letterSpacing={1} numberOfLines={1}>
              A REGULAR · {regular.name.toUpperCase()}
            </Txt>
          </Animated.View>
        )}
        {date && (
          <View style={styles.plateWrap}>
            <DatePlate date={date} />
          </View>
        )}
        {queue !== null ? (
          <View style={[styles.queue, wanted && styles.queueBesidePoster]} testID="queue">
            <Txt variant="mono" weight={700} size={9} color={colors.screenDim} letterSpacing={1}>
              QUEUE
            </Txt>
            <Txt variant="poster" weight={700} size={16} color={qColor} testID="queue-count">
              {queue}
            </Txt>
          </View>
        ) : (
          <View style={[styles.queue, wanted && styles.queueBesidePoster]}>
            <Txt variant="mono" weight={500} size={9} color={colors.posterCream} numberOfLines={1}>
              {regular ? regular.note.toUpperCase() : nervous ? "THE CROSSER SHIFTS ON THEIR FEET" : "THE CROSSER WAITS"}
            </Txt>
          </View>
        )}
        {supervisor && (
          <Animated.View entering={FadeIn.duration(120)} style={styles.supervisor}>
            <Txt variant="mono" weight={700} size={9} color={colors.onError} letterSpacing={0.5} numberOfLines={1}>
              SUPERVISOR: THE LINE IS OUT THE DOOR
            </Txt>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  frame: {
    backgroundColor: colors.woodDark,
    borderRadius: radius.md,
    padding: 4,
    marginTop: spacing.xs,
    borderBottomWidth: 4,
    borderBottomColor: colors.woodGrain,
  },
  window: {
    borderRadius: radius.sm,
    overflow: "hidden",
    backgroundColor: "#3B4A52",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  crosser: { alignItems: "center" },
  // held to the glass at the right, above the date plate
  idPhoto: {
    position: "absolute",
    right: 10,
    bottom: 40,
    alignItems: "center",
    paddingTop: 4,
    paddingBottom: 2,
    backgroundColor: colors.posterCream,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: "#8A7A5A",
    transform: [{ rotate: "4deg" }],
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  plateWrap: { position: "absolute", right: 6, bottom: 6, maxWidth: "46%" },
  plate: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.posterCream,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 2,
    transform: [{ rotate: "-1deg" }],
  },
  plateTag: {
    backgroundColor: colors.brand,
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  poster: {
    position: "absolute",
    left: 6,
    top: 6,
    width: 62,
    alignItems: "center",
    paddingVertical: 2,
    gap: 1,
    backgroundColor: "#E8DCC0",
    borderWidth: 1,
    borderColor: "#B9A27A",
    borderRadius: 2,
    transform: [{ rotate: "-3deg" }],
  },
  regular: {
    position: "absolute",
    top: 5,
    alignSelf: "center",
    backgroundColor: "rgba(28,26,23,0.82)",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 2,
  },
  queue: {
    position: "absolute",
    left: 6,
    bottom: 6,
    maxWidth: "48%",
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
    backgroundColor: "rgba(28,26,23,0.82)",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 2,
  },
  queueBesidePoster: { left: 74 },
  supervisor: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    backgroundColor: colors.error,
    paddingVertical: 2,
  },
}));
