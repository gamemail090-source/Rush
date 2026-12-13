// The booth window above the papers: the crosser you're inspecting, how they
// react to your stamp as they leave, and the queue waiting behind them.
// Everything here is cosmetic: it never changes scores, so boards stay fair.
import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon } from "./Icon";
import { Face, Reaction } from "./Face";
import { Ambience, SKY_COLORS } from "@/src/game/ambience";
import { boothDate } from "@/src/game/data";

export type { Reaction } from "./Face";

export const QUEUE_START = 6;
export const QUEUE_MAX = 20;
export const QUEUE_BUSY = 12;

/** The crosser who just left, sliding out with their reaction. */
function Departing({ seed, reaction }: { seed: number; reaction: Reaction }) {
  const x = useSharedValue(0);
  const o = useSharedValue(1);
  useEffect(() => {
    x.value = withTiming(reaction === "shock" ? 0 : -40, { duration: 650, easing: Easing.in(Easing.quad) });
    o.value = withTiming(0, { duration: 650, easing: Easing.in(Easing.quad) });
  }, [x, o, reaction]);
  const st = useAnimatedStyle(() => ({
    opacity: o.value,
    transform: [{ translateX: x.value }, { translateY: reaction === "shock" ? (1 - o.value) * 18 : 0 }],
  }));
  return (
    <Animated.View style={[{ position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" }, st]} pointerEvents="none">
      <Face seed={seed} reaction={reaction} size={FACE} />
    </Animated.View>
  );
}

/** One waiting person in the queue; they tap their feet when the line is long. */
function Waiting({ i, restless, color }: { i: number; restless: boolean; color: string }) {
  const y = useSharedValue(0);
  useEffect(() => {
    if (restless) {
      y.value = withRepeat(withSequence(withTiming(-2, { duration: 160 + (i % 3) * 40 }), withTiming(0, { duration: 160 })), -1);
    } else {
      y.value = withTiming(0, { duration: 120 });
    }
  }, [restless, i, y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View style={st}>
      <Icon name="account" size={15} color={color} />
    </Animated.View>
  );
}

// ---- the view through the window ------------------------------------------
// 0.5.1: bigger window (was 70×56) so the face can be checked against the
// passport photo and the WANTED poster at a glance.
const W = 88;
const H = 72;
const FACE = 64;

/** Falling rain or drifting snow: a few particles on one looping clock. */
function Precip({ kind }: { kind: "rain" | "snow" }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: kind === "rain" ? 700 : 4200, easing: Easing.linear }), -1, false);
  }, [t, kind]);
  const n = kind === "rain" ? 7 : 8;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => (
        <Drop key={i} t={t} i={i} n={n} kind={kind} />
      ))}
    </>
  );
}

function Drop({ t, i, n, kind }: { t: { value: number }; i: number; n: number; kind: "rain" | "snow" }) {
  const phase = (i * 0.37) % 1;
  const x = ((i + 0.5) / n) * W + (i % 2 ? 3 : -3);
  const st = useAnimatedStyle(() => {
    const p = (t.value + phase) % 1;
    return {
      transform: [
        { translateY: p * (H + 10) - 10 },
        { translateX: kind === "snow" ? Math.sin((p + phase) * 6.28) * 3 : -p * 6 },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        kind === "rain"
          ? { position: "absolute", top: 0, left: x, width: 1, height: 7, backgroundColor: "rgba(210,225,240,0.55)", transform: [{ rotate: "12deg" }] }
          : { position: "absolute", top: 0, left: x, width: 3, height: 3, borderRadius: 1.5, backgroundColor: "rgba(255,255,255,0.85)" },
        st,
      ]}
    />
  );
}

function Fog() {
  const o = useSharedValue(0.28);
  useEffect(() => {
    o.value = withRepeat(withSequence(withTiming(0.42, { duration: 2600 }), withTiming(0.24, { duration: 2600 })), -1);
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "#D8DCE0" }, st]} />;
}

function Lanterns() {
  const sway = useSharedValue(0);
  useEffect(() => {
    sway.value = withRepeat(withSequence(withTiming(1, { duration: 1400 }), withTiming(-1, { duration: 1400 })), -1);
  }, [sway]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${sway.value * 4}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 2, left: 4, right: 4, flexDirection: "row", justifyContent: "space-between" }, st]}>
      {["#E0592A", "#F2A541", "#E0592A", "#F2A541"].map((c, i) => (
        <View key={i} style={{ alignItems: "center" }}>
          <View style={{ width: 1, height: 3 + (i % 2) * 2, backgroundColor: "#5B4A2E" }} />
          <View style={{ width: 7, height: 8, borderRadius: 3, backgroundColor: c, shadowColor: c, shadowOpacity: 0.9, shadowRadius: 4, elevation: 2 }} />
        </View>
      ))}
    </Animated.View>
  );
}

/** Sky, a hint of rooftops, and the weather, behind the crosser. */
function View_({ amb }: { amb: Ambience }) {
  const sky = SKY_COLORS[amb.sky];
  const night = amb.sky === "night";
  return (
    <>
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: H / 2, backgroundColor: sky.top }} />
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: H / 2, bottom: 0, backgroundColor: sky.bottom }} />
      {night && amb.weather === "clear" && (
        <>
          <View style={{ position: "absolute", top: 6, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: "#E8E2C6" }} />
          {[[8, 5], [22, 11], [40, 4], [15, 18]].map(([x, y], i) => (
            <View key={i} style={{ position: "absolute", left: x, top: y, width: 1.5, height: 1.5, backgroundColor: "#D8D2B8" }} />
          ))}
        </>
      )}
      {/* rooftops of the district behind the gate */}
      {[[0, 14, 16], [14, 10, 12], [24, 20, 18], [44, 12, 14], [56, 14, 20], [70, 18, 15]].map(([x, w, h], i) => (
        <View
          key={i}
          pointerEvents="none"
          style={{ position: "absolute", left: x, bottom: 0, width: w, height: h, backgroundColor: night ? "#0E121C" : "rgba(40,48,58,0.45)" }}
        >
          {night && <View style={{ position: "absolute", top: 4, left: 3, width: 2, height: 2, backgroundColor: i % 2 ? "#E8C35A" : "#C9A24A" }} />}
        </View>
      ))}
      {amb.weather === "fog" && <Fog />}
      {(amb.weather === "rain" || amb.weather === "snow") && <Precip kind={amb.weather} />}
      {amb.lanterns && <Lanterns />}
    </>
  );
}

interface Props {
  caseId: string;
  seed: number;
  nervous: boolean;
  departing: { id: number; seed: number; reaction: Reaction } | null;
  queue: number | null; // null: no queue in untimed modes
  supervisor: boolean;
  wanted?: { seed: number; crime: string } | null; // today's WANTED poster
  ambience?: Ambience | null; // the view behind the crosser
  date?: { d: number; m: number; y: number } | null; // today in the game: what every expiry is checked against
  regular?: { name: string; note: string } | null; // 0.7: a familiar face at the window
}

/** The date plate over the booth: the date to check every expiry against. */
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
      <Txt variant="mono" weight={700} size={15} color={colors.screenText} numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }}>
        {b.short}
      </Txt>
    </Animated.View>
  );
}

export function BoothWindow({ caseId, seed, nervous, departing, queue, supervisor, wanted, ambience, date, regular }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const busy = queue !== null && queue >= QUEUE_BUSY;
  const full = queue !== null && queue >= QUEUE_MAX - 2;
  const qColor = full ? colors.screenBad : busy ? colors.screenAccent : colors.screenDim;
  const shown = queue === null ? 0 : Math.min(queue, 9);

  return (
    <View style={styles.frame} testID="booth-window">
    <View style={styles.row}>
      <View style={styles.window} testID={ambience ? `booth-view-${ambience.sky}-${ambience.weather}` : undefined}>
        {ambience && <View_ amb={ambience} />}
        <View style={styles.glass} />
        <Animated.View key={caseId} entering={SlideInRight.duration(220)} style={styles.crosser}>
          <Face seed={seed} nervous={nervous} size={FACE} />
        </Animated.View>
        {departing && <Departing key={departing.id} seed={departing.seed} reaction={departing.reaction} />}
      </View>

      {wanted && (
        <View style={styles.poster} testID="wanted-poster">
          <Txt variant="display" weight={700} size={9} color="#7A1E14" letterSpacing={1.5}>
            WANTED
          </Txt>
          <Face seed={wanted.seed} size={44} />
          <Txt variant="mono" weight={700} size={7} color="#3A2A1A" numberOfLines={1}>
            {wanted.crime}
          </Txt>
        </View>
      )}

      <View style={styles.side}>
      {date && <DatePlate date={date} />}
      {regular && (
        <Animated.View key={regular.name} entering={FadeIn.duration(300)} style={styles.regular} testID="booth-regular">
          <Txt variant="display" weight={700} size={9} color={colors.amber} letterSpacing={1} numberOfLines={1}>
            A REGULAR · {regular.name.toUpperCase()}
          </Txt>
        </Animated.View>
      )}
      {queue !== null ? (
        <View style={styles.queue} testID="queue">
          <View style={styles.queueHead}>
            <Txt variant="mono" weight={700} size={10} color={colors.screenDim} letterSpacing={1}>
              QUEUE
            </Txt>
            <Txt variant="mono" weight={700} size={18} color={qColor} testID="queue-count">
              {queue}
            </Txt>
          </View>
          <View style={styles.people}>
            {Array.from({ length: shown }).map((_, i) => (
              <Waiting key={i} i={i} restless={busy} color={qColor} />
            ))}
            {queue > shown && (
              <Txt variant="mono" weight={700} size={10} color={qColor}>
                +{queue - shown}
              </Txt>
            )}
          </View>
          {supervisor && (
            <Animated.View entering={FadeIn.duration(120)}>
              <Txt variant="mono" weight={700} size={9} color={colors.screenBad} letterSpacing={0.5} numberOfLines={1}>
                SUPERVISOR: THE LINE IS OUT THE DOOR
              </Txt>
            </Animated.View>
          )}
        </View>
      ) : (
        <View style={styles.queue}>
          <Txt variant="mono" weight={500} size={10} color={colors.screenDim}>
            {regular ? regular.note.toUpperCase() : nervous ? "THE CROSSER SHIFTS ON THEIR FEET" : "THE CROSSER WAITS"}
          </Txt>
        </View>
      )}
      </View>
    </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  frame: {
    backgroundColor: colors.screen,
    borderWidth: 2,
    borderColor: colors.screenEdge,
    borderRadius: radius.md,
    padding: 6,
    marginTop: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: spacing.sm,
  },
  side: { flex: 1, gap: 5, justifyContent: "center" },
  regular: { alignSelf: "flex-start" },
  plate: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.screenEdge,
  },
  plateTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.brand,
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  window: {
    width: W,
    height: H,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.bevelDark,
    backgroundColor: "#3B4A52",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  glass: {
    ...({ position: "absolute" } as const),
    top: 0,
    left: 0,
    right: 0,
    height: 18,
    backgroundColor: "#FFFFFF",
    opacity: 0.08,
  },
  crosser: { alignItems: "center" },
  poster: {
    width: 60,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 2,
    backgroundColor: "#E8DCC0",
    borderWidth: 1,
    borderColor: "#B9A27A",
    borderRadius: 2,
    transform: [{ rotate: "-3deg" }],
  },
  queue: { justifyContent: "center", gap: 2 },
  queueHead: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm },
  people: { flexDirection: "row", alignItems: "center", gap: 1, flexWrap: "nowrap" },
}));
