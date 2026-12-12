// The papers you just stamped: the stamp comes down, squashes, leaves its ink
// (crooked, a dry patch here and there), the paper shudders, and then it
// leaves the desk the way the verdict sends it:
//   CLEAR  out to the right, through the gate
//   HOLD   pushed back up across the counter to the crosser
//   DETAIN yanked down into the detention slot
// A wrong call jolts the papers sideways with a red flash first. In rush
// hour the stamp is gold and throws sparks. Nothing here touches the game:
// it's drawn over the desk and ignores touches, and the next papers are
// already in play underneath.
import React, { useEffect, useRef } from "react";
import { View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  interpolate,
  Extrapolation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  SharedValue,
} from "react-native-reanimated";
import { useTheme } from "@/src/theme";
import { GOLD_INK, InkMark, StampBody } from "./RubberStamp";
import { exitFor, FX, FxVerdict, Imprint, JOLT, StampTier } from "@/src/game/stampFx";
import type { StampItem } from "@/src/game/locker";

export interface Slam {
  id: number;
  caseIndex: number;
  verdict: FxVerdict;
  good: boolean;
  fromX: number;
  tier: StampTier;
  ink: number;
  depth: number;
  imprint: Imprint;
  sparks: { angle: number; dist: number; size: number }[];
}

interface Props {
  slam: Slam;
  /** Keep the stamped papers on the desk (Shift's report card is open). */
  hold: boolean;
  children: React.ReactNode;
  onExitStart?: (v: FxVerdict, good: boolean) => void;
  onDone: (id: number) => void;
  handle?: StampItem;
}

function Spark({ p, angle, dist, size }: { p: SharedValue<number>; angle: number; dist: number; size: number }) {
  const rad = (angle * Math.PI) / 180;
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.05, 1], [0, 1, 0], Extrapolation.CLAMP),
    transform: [
      { translateX: Math.cos(rad) * dist * p.value },
      { translateY: Math.sin(rad) * dist * p.value + 10 * p.value * p.value },
      { rotate: `${angle}deg` },
      { scaleX: 1 + 1.5 * (1 - p.value) },
    ],
  }));
  return (
    <Animated.View
      style={[{ position: "absolute", width: size * 2.2, height: size * 0.7, borderRadius: size, backgroundColor: "#FFD45C" }, style]}
    />
  );
}

export function StampedDoc({ slam, hold, children, onExitStart, onDone, handle }: Props) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const stamped = slam.verdict !== "timeout";
  const inkColor =
    slam.tier === "gold"
      ? GOLD_INK
      : slam.verdict === "clear"
        ? colors.success
        : slam.verdict === "hold"
          ? colors.warning
          : colors.error;

  // paper
  const px = useSharedValue(slam.fromX);
  const py = useSharedValue(0);
  const pScale = useSharedValue(1);
  const jolt = useSharedValue(0);
  const red = useSharedValue(0);
  const exitP = useSharedValue(0);
  // stamp
  const sY = useSharedValue(-18);
  const sScaleX = useSharedValue(1.5);
  const sScaleY = useSharedValue(1.5);
  const sOpacity = useSharedValue(stamped ? 0.95 : 0);
  // ink and sparks
  const inkO = useSharedValue(0);
  const inkS = useSharedValue(1.1);
  const sparkP = useSharedValue(0);
  const exitStarted = useRef(false);

  const I = FX.IMPACT_MS;
  const exitPose = exitFor(slam.verdict, width);

  useEffect(() => {
    const ease = Easing.in(Easing.quad);
    // the paper eases back towards the middle while the stamp falls
    px.value = withTiming(slam.fromX * 0.2, { duration: I + 40, easing: Easing.out(Easing.quad) });
    if (stamped) {
      sY.value = withSequence(
        withTiming(0, { duration: I, easing: ease }),
        withDelay(70, withTiming(-34, { duration: 130, easing: Easing.out(Easing.quad) })),
      );
      sScaleX.value = withSequence(withTiming(1, { duration: I, easing: ease }), withTiming(1.09, { duration: 35 }), withTiming(1, { duration: 60 }));
      sScaleY.value = withSequence(withTiming(1, { duration: I, easing: ease }), withTiming(0.8, { duration: 35 }), withTiming(1, { duration: 60 }));
      sOpacity.value = withDelay(I + 90, withTiming(0, { duration: 120 }));
      inkO.value = withDelay(I, withTiming(slam.ink, { duration: 25 }));
      inkS.value = withDelay(I, withTiming(1, { duration: 110, easing: Easing.out(Easing.quad) }));
      py.value = withDelay(I, withSequence(withTiming(slam.depth, { duration: 35 }), withTiming(0, { duration: 110 })));
      pScale.value = withDelay(I, withSequence(withTiming(0.985, { duration: 35 }), withTiming(1, { duration: 110 })));
      if (slam.tier === "gold") sparkP.value = withDelay(I, withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) }));
    }
    if (!slam.good) {
      const at = stamped ? I : 0;
      jolt.value = withDelay(at, withSequence(...JOLT.map((v) => withTiming(v, { duration: 40 }))));
      red.value = withDelay(at, withSequence(withTiming(0.32, { duration: 40 }), withTiming(0, { duration: 220 })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Leave the desk (now, or once Shift's report card is closed).
  useEffect(() => {
    if (hold || exitStarted.current) return;
    const wait = FX.IMPACT_MS + (slam.good ? FX.SETTLE_MS : FX.SETTLE_WRONG_MS);
    const t1 = setTimeout(() => {
      exitStarted.current = true;
      onExitStart?.(slam.verdict, slam.good);
      exitP.value = withTiming(1, { duration: FX.EXIT_MS, easing: Easing.in(Easing.quad) });
    }, wait);
    const t2 = setTimeout(() => onDone(slam.id), wait + FX.EXIT_MS + 30);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hold]);

  const paperStyle = useAnimatedStyle(() => {
    const e = exitP.value;
    const baseRot = interpolate(px.value, [-240, 0, 240], [-7, 0, 7], Extrapolation.CLAMP);
    return {
      opacity: 1 - e * (1 - exitPose.opacity),
      transform: [
        { translateX: px.value + jolt.value + e * exitPose.x },
        { translateY: py.value + e * exitPose.y },
        { rotate: `${baseRot + e * exitPose.rot}deg` },
        { scale: pScale.value * (1 - e * (1 - exitPose.scale)) },
      ],
    };
  });
  const redStyle = useAnimatedStyle(() => ({ opacity: red.value }));
  const stampStyle = useAnimatedStyle(() => ({
    opacity: sOpacity.value,
    transform: [{ translateY: sY.value }, { scaleX: sScaleX.value }, { scaleY: sScaleY.value }],
  }));
  const inkStyle = useAnimatedStyle(() => ({ opacity: inkO.value, transform: [{ scale: inkS.value }] }));

  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 5 }, paperStyle]}>
      {children}
      {/* the ink mark, on the paper */}
      {stamped && (
        <View style={{ position: "absolute", top: 56 + slam.imprint.dy, left: 0, right: 0, alignItems: "center" }}>
          {/* offset outside, animation inside: a later style's transform would replace this one */}
          <View style={{ transform: [{ translateX: slam.imprint.dx }] }}>
            <Animated.View style={inkStyle}>
              <InkMark
                verdict={slam.verdict as Exclude<FxVerdict, "timeout">}
                color={inkColor}
                ink={1}
                imprint={slam.imprint}
                paper={colors.surfaceInverse}
              />
            </Animated.View>
          </View>
        </View>
      )}
      {/* the wrong-call flash */}
      {!slam.good && (
        <Animated.View
          style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 8, backgroundColor: colors.error }, redStyle]}
        />
      )}
      {/* the stamp coming down, then lifting away */}
      {stamped && (
        <View style={{ position: "absolute", top: 25 + slam.imprint.dy, left: 0, right: 0, alignItems: "center" }}>
          <View style={{ transform: [{ translateX: slam.imprint.dx }, { rotate: `${slam.imprint.rot}deg` }] }}>
            <Animated.View style={stampStyle}>
              <StampBody verdict={slam.verdict as Exclude<FxVerdict, "timeout">} color={inkColor} handle={handle} />
            </Animated.View>
          </View>
          {slam.tier === "gold" && (
            <View style={{ position: "absolute", top: 56, left: 0, right: 0, alignItems: "center" }}>
              {slam.sparks.map((s, i) => (
                <Spark key={i} p={sparkP} angle={s.angle} dist={s.dist} size={s.size} />
              ))}
            </View>
          )}
        </View>
      )}
    </Animated.View>
  );
}
