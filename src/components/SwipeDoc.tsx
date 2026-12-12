import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { makeStyles, radius, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { StampBody } from "./RubberStamp";
import type { StampItem } from "@/src/game/locker";
import { Decision } from "@/src/game/types";
import { FX } from "@/src/game/stampFx";

// Swipe-to-stamp wrapper around the paper document.
//   drag right  → CLEAR
//   drag left   → HOLD
//   drag further left → DETAIN (a deliberate, longer pull: arrests are serious)
// Vertical drags fall through to the ScrollView, and taps still flag fields.
//
// The feel, in three beats:
//   grab  the papers lift off the desk (bigger, deeper shadow), tilt with the
//         drag, and their edge glows in the colour of the verdict you're heading for
//   arm   that verdict's stamp hovers over the papers and comes down as you
//         drag; crossing the line it drops into place with a firm tick
//   slam  on release the papers here hide at once and StampedDoc takes over
//         (the stamp lands, the ink, the exit), so the next papers can come in
export const CLEAR_AT = 90;
export const HOLD_AT = -90;
export const DETAIN_AT = -185;
const FLING_VELOCITY = 1000;

function armedZone(x: number): Decision | null {
  if (x >= CLEAR_AT) return "clear";
  if (x <= DETAIN_AT) return "detain";
  if (x <= HOLD_AT) return "hold";
  return null;
}

function previewZone(x: number): Decision | null {
  if (x > 16) return "clear";
  if (x <= DETAIN_AT) return "detain";
  if (x < -16) return "hold";
  return null;
}

interface Props {
  children: React.ReactNode;
  enabled: boolean;
  /** Hidden while StampedDoc shows these papers being stamped (a button stamp, or Shift's report). */
  hidden?: boolean;
  /** Slide in from under the booth window when mounted (each new crosser). */
  enterDelay?: number;
  onVerdict: (d: Decision, fromX: number) => void;
  onArm?: (d: Decision | null) => void; // fires when a verdict becomes armed/disarmed (for haptics)
  /** The player's stamp handle (locker). */
  handle?: StampItem;
}

export function SwipeDoc({ children, enabled, hidden, enterDelay = 0, onVerdict, onArm, handle }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const x = useSharedValue(0);
  const lift = useSharedValue(0);
  const enter = useSharedValue(0);
  const gone = useSharedValue(0);
  const armPulse = useSharedValue(0);
  const armedRef = useRef<Decision | null>(null);
  const previewRef = useRef<Decision | null>(null);
  const committedRef = useRef(false);
  const [preview, setPreview] = useState<Decision | null>(null);
  const [armed, setArmed] = useState<Decision | null>(null);

  useEffect(() => {
    enter.value = withDelay(enterDelay, withTiming(1, { duration: FX.ENTER_MS, easing: Easing.out(Easing.cubic) }));
  }, [enter, enterDelay]);

  useEffect(() => {
    if (!enabled && !committedRef.current) {
      x.value = withSpring(0);
      lift.value = withTiming(0, { duration: 120 });
    }
  }, [enabled, x, lift]);

  useEffect(() => {
    gone.value = hidden ? 1 : 0;
  }, [hidden, gone]);

  const commit = (d: Decision) => {
    if (committedRef.current) return;
    committedRef.current = true;
    const from = x.value;
    // StampedDoc draws these papers from here on, starting where they were let go.
    gone.value = 1;
    lift.value = 0;
    x.value = 0;
    onVerdict(d, from);
  };

  const pan = Gesture.Pan()
    .enabled(enabled)
    .runOnJS(true)
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onBegin(() => {
      if (!committedRef.current) lift.value = withTiming(1, { duration: 90 });
    })
    .onUpdate((e) => {
      x.value = e.translationX;
      const a = armedZone(e.translationX);
      if (a !== armedRef.current) {
        armedRef.current = a;
        setArmed(a);
        onArm?.(a);
        if (a) armPulse.value = withSequence(withTiming(1, { duration: 55 }), withSpring(0, { damping: 9, stiffness: 260 }));
      }
      const p = previewZone(e.translationX);
      if (p !== previewRef.current) {
        previewRef.current = p;
        setPreview(p);
      }
    })
    .onEnd((e) => {
      let d = armedZone(e.translationX);
      // A quick flick counts too (but never for DETAIN, which needs the long pull).
      if (!d && e.velocityX > FLING_VELOCITY && e.translationX > 30) d = "clear";
      if (!d && e.velocityX < -FLING_VELOCITY && e.translationX < -30) d = "hold";
      if (d) commit(d);
      else x.value = withSpring(0, { damping: 16, stiffness: 220 });
      armedRef.current = null;
      previewRef.current = null;
      setArmed(null);
      setPreview(null);
    })
    .onFinalize(() => {
      if (!committedRef.current) lift.value = withTiming(0, { duration: 140 });
    });

  const docStyle = useAnimatedStyle(() => {
    const e = enter.value;
    return {
      opacity: e * (1 - gone.value),
      transform: [
        { translateX: x.value },
        // new papers come down from under the booth window
        { translateY: (1 - e) * -70 + lift.value * -3 },
        { rotate: `${interpolate(x.value, [-240, 0, 240], [-7, 0, 7], Extrapolation.CLAMP)}deg` },
        { scale: 1 + lift.value * 0.03 - (1 - e) * 0.06 },
      ],
      shadowOpacity: 0.12 + lift.value * 0.22,
      shadowRadius: 3 + lift.value * 9,
      shadowOffset: { width: 0, height: 2 + lift.value * 8 },
      elevation: 2 + lift.value * 10,
    };
  });

  // The edge glow: brighter the further you pull.
  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(x.value), [10, Math.abs(HOLD_AT)], [0, 0.95], Extrapolation.CLAMP),
  }));

  // The hovering stamp: high and faint at first, lower and solid near the line.
  const hoverStyle = useAnimatedStyle(() => {
    const ax = Math.abs(x.value);
    const p = Math.min(1, Math.max(0, (ax - 16) / (CLEAR_AT - 16)));
    return {
      opacity: interpolate(ax, [16, 40], [0, 0.35 + 0.65 * p], Extrapolation.CLAMP),
      transform: [
        // the stamp drifts with the pull, but less than the papers do
        { translateX: -x.value * 0.35 },
        { translateY: -26 * (1 - p) + armPulse.value * 6 },
        { scale: 1.42 - 0.4 * p - armPulse.value * 0.07 },
      ],
    };
  });
  const hoverShadow = useAnimatedStyle(() => {
    const ax = Math.abs(x.value);
    const p = Math.min(1, Math.max(0, (ax - 16) / (CLEAR_AT - 16)));
    return {
      opacity: interpolate(ax, [16, 40], [0, 0.1 + 0.25 * p], Extrapolation.CLAMP),
      transform: [{ translateX: -x.value * 0.35 + (1 - p) * 10 }, { translateY: (1 - p) * 14 }, { scaleX: 1.1 - 0.15 * p }],
    };
  });

  const glowColor = preview === "clear" ? colors.success : preview === "hold" ? colors.warning : colors.error;
  const stampColor = preview === "clear" ? colors.success : preview === "detain" ? colors.error : colors.warning;
  const showing: Decision | null = preview;

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.wrap, docStyle]}>
        {children}
        {preview && (
          <Animated.View pointerEvents="none" style={[styles.glow, { borderColor: glowColor }, glowStyle]} />
        )}
        {showing && (
          <View pointerEvents="none" style={styles.hoverWrap}>
            <Animated.View style={[styles.hoverShadow, hoverShadow]} />
            <Animated.View style={hoverStyle}>
              <StampBody verdict={showing} color={stampColor} handle={handle} />
            </Animated.View>
          </View>
        )}
        {preview === "hold" && (
          <View pointerEvents="none" style={styles.detainHint}>
            <Txt variant="mono" weight={700} size={10} color={colors.error}>
              {armed === "hold" ? "◂ PULL FURTHER TO DETAIN" : ""}
            </Txt>
          </View>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

const useStyles = makeStyles((colors) => ({
  // a background so Android draws the lift shadow (same colour as the paper)
  wrap: { shadowColor: "#000", borderRadius: radius.md, backgroundColor: colors.surfaceInverse },
  glow: {
    position: "absolute",
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderWidth: 4,
    borderRadius: radius.md + 2,
  },
  hoverWrap: { position: "absolute", top: 46, left: 0, right: 0, alignItems: "center" },
  hoverShadow: {
    position: "absolute",
    top: 52,
    width: 150,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#000",
  },
  detainHint: { position: "absolute", top: 128, right: 16 },
}));
