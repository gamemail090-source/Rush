// 1.0: the crosser at the booth window, painted (FULL) or drawn (LOW).
//
// Both are built from the same look(seed) as the passport photo and the WANTED
// poster, and the painted bust shows every feature the impostor check counts
// (skin, hair or hat and its colour, coat, glasses, moustache), so spotting an
// impostor is exactly as fair at either graphics level.
//
// Idle life (FULL): breathing, blinking, a slow head tilt; nervous crossers
// glance about and sweat. LOW keeps only a gentle breath. Cosmetic only.

import React, { useEffect } from "react";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { look, Look } from "@/src/game/faces";
import { Face, Reaction } from "@/src/components/Face";
import { skia } from "@/src/fx/skia";
import { alpha, shade } from "@/src/fx/color";
import type { GraphicsLevel } from "@/src/graphics";

interface Props {
  seed: number;
  size: number; // width and height of the bust
  level: GraphicsLevel;
  nervous?: boolean;
  reaction?: Reaction | null;
  still?: boolean; // no idle animation (reduce motion, a photo)
  wave?: boolean; // 1.0: a regular waves hello as they reach the window (FULL only)
}

export function Crosser(props: Props) {
  const S = props.level === "full" ? skia() : null;
  if (!S) return <LowCrosser {...props} />;
  return <PaintedCrosser {...props} />;
}

// ---- LOW: the classic drawn face, scaled, with a gentle breath -------------
function LowCrosser({ seed, size, nervous, reaction, still }: Props) {
  const b = useSharedValue(0);
  useEffect(() => {
    if (still || reaction) return;
    b.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(b);
  }, [still, reaction, b]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -b.value * 1.2 }] }));
  return (
    <Animated.View style={[{ width: size, height: size, alignItems: "center", justifyContent: "flex-end" }, st]}>
      <Face seed={seed} nervous={nervous} reaction={reaction} size={size} />
    </Animated.View>
  );
}

// ---- FULL: painted bust ------------------------------------------------------
// Drawn in a 100 × 100 box and scaled to `size`.

const INK = "#1E1B18";
const LIP = "#7A3A30";

function PaintedCrosser({ seed, size, nervous, reaction, still, wave }: Props) {
  const S = skia()!;
  const l = look(seed);
  const k = size / 100;

  // idle clocks
  const breath = useSharedValue(0);
  const blink = useSharedValue(1);
  const tilt = useSharedValue(0);
  const dart = useSharedValue(0);

  useEffect(() => {
    if (still || reaction) {
      breath.value = 0;
      tilt.value = withTiming(0, { duration: 120 });
      return;
    }
    breath.value = withRepeat(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }), -1, true);
    tilt.value = withRepeat(
      withSequence(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), withTiming(-1, { duration: 2600, easing: Easing.inOut(Easing.sin) })),
      -1,
    );
    return () => {
      cancelAnimation(breath);
      cancelAnimation(tilt);
    };
  }, [still, reaction, breath, tilt]);

  // blinking: every 2.5–5.5 s (never for dark glasses or a reaction)
  useEffect(() => {
    if (still || reaction || l.dark) return;
    let live = true;
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => {
        if (!live) return;
        blink.value = withSequence(withTiming(0.08, { duration: 70 }), withTiming(1, { duration: 110 }));
        next();
      }, 2500 + ((seed * 7919 + Date.now()) % 3000));
    };
    next();
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [still, reaction, l.dark, seed, blink]);

  // nervous: eyes dart side to side
  useEffect(() => {
    if (nervous && !reaction && !still) {
      dart.value = withRepeat(
        withSequence(withTiming(-1.6, { duration: 220 }), withDelay(400, withTiming(1.6, { duration: 220 })), withDelay(500, withTiming(0, { duration: 300 }))),
        -1,
      );
    } else {
      dart.value = withTiming(0, { duration: 100 });
    }
    return () => cancelAnimation(dart);
  }, [nervous, reaction, still, dart]);

  // a regular's wave: the arm rises, the hand waves three times, then drops away
  const waving = !!wave && !still && !reaction;
  const armA = useSharedValue(0);
  const armDrop = useSharedValue(50);
  useEffect(() => {
    if (!waving) return;
    armDrop.value = withSequence(withTiming(0, { duration: 260, easing: Easing.out(Easing.quad) }), withDelay(1500, withTiming(50, { duration: 380, easing: Easing.in(Easing.quad) })));
    armA.value = withDelay(
      200,
      withRepeat(withSequence(withTiming(-0.32, { duration: 190 }), withTiming(0.05, { duration: 190 })), 3, false),
    );
    return () => {
      cancelAnimation(armA);
      cancelAnimation(armDrop);
    };
  }, [waving, armA, armDrop]);
  const armT = useDerivedValue(() => [{ translateY: armDrop.value }, { rotate: armA.value }]);

  const tilting = nervous ? 3 : 1.6;
  const bodyT = useDerivedValue(() => [{ scale: k }, { translateY: -breath.value * 0.7 }]);
  const headT = useDerivedValue(() => [{ translateY: -breath.value * 1.1 }, { rotate: (tilt.value * tilting * Math.PI) / 180 }]);
  const eyeL = useDerivedValue(() => [{ translateX: dart.value }, { scaleY: blink.value }]);
  const eyeR = useDerivedValue(() => [{ translateX: dart.value }, { scaleY: blink.value }]);

  const hairShows = l.top === 0;
  const hairInk = hairShows ? l.hair : "#2B211C";
  const browColor = hairShows ? (l.age === 2 ? "#8E8A84" : l.hair) : INK;
  const skinLight = shade(l.skin, 0.18);
  const skinDark = shade(l.skin, -0.22);

  return (
    <S.Canvas style={{ width: size, height: size }} pointerEvents="none">
      <S.Group transform={bodyT}>
        {/* long hair behind the head */}
        {hairShows && l.cut === 2 && <S.RoundedRect x={29} y={24} width={42} height={50} r={14} color={shade(l.hair, -0.1)} />}

        {/* coat and shoulders */}
        <S.Path path="M6 100 Q8 74 33 67 L67 67 Q92 74 94 100 Z">
          <S.LinearGradient start={S.vec(0, 66)} end={S.vec(0, 100)} colors={[shade(l.coat, 0.14), shade(l.coat, -0.28)]} />
        </S.Path>
        <S.Path path="M33 67 L50 92 L67 67 L61 67 L50 84 L39 67 Z" color={shade(l.coat, -0.35)} />
        {/* what's at the collar */}
        {l.collar === 3 ? (
          <S.RoundedRect x={40} y={60} width={20} height={10} r={4} color={l.shirt} />
        ) : (
          <S.Path path="M40 67 L50 82 L60 67 Z" color={l.shirt} />
        )}
        {l.collar === 1 && <S.Path path="M48.4 69 L51.6 69 L53.2 84 L50 89 L46.8 84 Z" color={l.hat} />}
        {l.collar === 2 && <S.RoundedRect x={35} y={62} width={30} height={8} r={4} color={l.hat === l.coat ? "#7A2E22" : l.hat} />}

        {/* neck */}
        <S.Rect x={43} y={54} width={14} height={14}>
          <S.LinearGradient start={S.vec(0, 54)} end={S.vec(0, 68)} colors={[skinDark, l.skin]} />
        </S.Rect>

        <S.Group transform={headT} origin={S.vec(50, 62)}>
          {/* ears */}
          <S.Oval x={29} y={39} width={7} height={11} color={skinDark} />
          <S.Oval x={64} y={39} width={7} height={11} color={skinDark} />
          {l.earring && <S.Circle cx={31.5} cy={51.5} r={1.6} color="#D4AF37" />}

          {/* head */}
          <S.Oval x={33} y={23} width={34} height={40}>
            <S.RadialGradient c={S.vec(45, 37)} r={26} colors={[skinLight, l.skin, skinDark]} positions={[0, 0.55, 1]} />
          </S.Oval>

          {/* beard */}
          {l.beard && <S.Path path="M35 47 Q37 64 50 64 Q63 64 65 47 Q60 55 50 56 Q40 55 35 47 Z" color={alpha(hairInk, 0.85)} />}

          {/* lines and marks */}
          {l.age >= 1 && <S.Path path="M44 31 Q50 30 56 31" style="stroke" strokeWidth={0.6} color={alpha("#3C1E14", 0.35)} />}
          {l.age === 2 && (
            <>
              <S.Path path="M45 33 Q50 32.2 55 33" style="stroke" strokeWidth={0.6} color={alpha("#3C1E14", 0.35)} />
              <S.Path path="M38 53 L41 51 M62 53 L59 51" style="stroke" strokeWidth={0.6} color={alpha("#3C1E14", 0.35)} />
            </>
          )}
          {l.freckles && [[42, 48], [44, 49.5], [56, 49.5], [58, 48]].map(([x, y], i) => <S.Circle key={i} cx={x} cy={y} r={0.6} color={alpha("#78401E", 0.55)} />)}
          {l.scar && <S.Path path="M58 45 L61 52" style="stroke" strokeWidth={0.9} strokeCap="round" color={alpha("#963C3C", 0.6)} />}

          {/* nose */}
          <S.Path path="M50 41 Q47.4 49 48 51 Q50 52.2 52.2 51" style="stroke" strokeWidth={0.9} strokeCap="round" color={shade(l.skin, -0.35)} />

          {/* hair or hat */}
          {hairShows && <S.Path path="M32.5 41 Q31 21 50 21 Q69 21 67.5 41 Q63 30 50 30 Q37 30 32.5 41 Z" color={l.hair} />}
          {hairShows && l.cut === 1 && <S.Path path="M33 36 Q40 25 58 27 Q46 29 40 37 Z" color={shade(l.hair, -0.15)} />}
          {hairShows && l.cut === 3 && <S.Circle cx={50} cy={19} r={6} color={l.hair} />}
          {hairShows && l.cut === 4 && [36, 43, 50, 57, 64].map((x, i) => <S.Circle key={i} cx={x} cy={i % 2 ? 23 : 25} r={5} color={l.hair} />)}
          {hairShows && l.age === 2 && (
            <>
              <S.Rect x={32.5} y={34} width={4} height={7} color="#A8A49C" />
              <S.Rect x={63.5} y={34} width={4} height={7} color="#A8A49C" />
            </>
          )}
          {l.top === 1 && (
            <>
              <S.Path path="M33.5 34 Q33 19 50 19 Q67 19 66.5 34 Z" color={l.hat} />
              <S.RoundedRect x={46} y={32} width={30} height={4} r={2} color={shade(l.hat, -0.2)} />
            </>
          )}
          {l.top === 2 && (
            <>
              <S.RoundedRect x={28} y={34} width={8} height={18} r={3} color={shade(l.hat, -0.15)} />
              <S.RoundedRect x={64} y={34} width={8} height={18} r={3} color={shade(l.hat, -0.15)} />
              <S.RoundedRect x={29} y={17} width={42} height={20} r={6} color={l.hat} />
              <S.RoundedRect x={29} y={31} width={42} height={7} r={3} color={shade(l.hat, 0.2)} />
            </>
          )}
          {l.top === 4 && <S.Path path="M30.5 52 Q27 17 50 17 Q73 17 69.5 52 Q67 33 50 31 Q33 33 30.5 52 Z" color={l.hat} />}
          {l.top === 5 && (
            <>
              <S.Oval x={22} y={30} width={56} height={6} color={l.hat} />
              <S.Path path="M37 33 Q36 18 44 17 Q50 20 56 17 Q64 18 63 33 Z" color={shade(l.hat, 0.08)} />
              <S.Rect x={37} y={28.5} width={26} height={3} color="#7A2E22" />
            </>
          )}

          {/* brows */}
          {!l.dark && <Brows S={S} l={l} reaction={reaction} color={browColor} />}

          {/* eyes, or dark glasses */}
          {l.dark ? (
            <>
              <S.RoundedRect x={38} y={40} width={10} height={6} r={2.5} color="#141416" />
              <S.RoundedRect x={52} y={40} width={10} height={6} r={2.5} color="#141416" />
              <S.Rect x={48} y={42} width={4} height={1.2} color="#141416" />
            </>
          ) : (
            <Eyes S={S} reaction={reaction} eyeL={eyeL} eyeR={eyeR} />
          )}
          {l.glasses && !l.dark && (
            <>
              <S.RoundedRect x={37.5} y={39} width={10} height={8.5} r={4} style="stroke" strokeWidth={1} color={INK} />
              <S.RoundedRect x={52.5} y={39} width={10} height={8.5} r={4} style="stroke" strokeWidth={1} color={INK} />
              <S.Rect x={47.5} y={42.4} width={5} height={0.9} color={INK} />
            </>
          )}

          {/* moustache and mouth */}
          {l.moustache && <S.Path path="M43.5 54 Q50 50.6 56.5 54 Q50 55.8 43.5 54 Z" color={hairInk} />}
          <Mouth S={S} reaction={reaction} color={l.beard ? "#C98E80" : LIP} />

          {/* sweat */}
          {nervous && !reaction && <S.Path path="M67 33 Q69.5 37 68 39 Q66 40 65.2 38 Q65.5 36 67 33 Z" color="#8FD3F2" />}
        </S.Group>
        {waving && (
          <S.Group transform={armT} origin={S.vec(84, 100)}>
            <S.RoundedRect x={75} y={60} width={14} height={44} r={6} color={shade(l.coat, -0.08)} />
            <S.RoundedRect x={75} y={60} width={14} height={6} r={3} color={shade(l.coat, -0.3)} />
            <S.Circle cx={82} cy={54} r={7} color={l.skin} />
            <S.RoundedRect x={77.5} y={42} width={3.2} height={9} r={1.6} color={l.skin} />
            <S.RoundedRect x={81} y={40.5} width={3.2} height={10} r={1.6} color={l.skin} />
            <S.RoundedRect x={84.5} y={42} width={3.2} height={9} r={1.6} color={l.skin} />
            <S.RoundedRect x={88} y={50} width={3.2} height={7} r={1.6} color={skinDark} />
          </S.Group>
        )}
      </S.Group>
    </S.Canvas>
  );
}

type SkiaMod = NonNullable<ReturnType<typeof skia>>;

function Brows({ S, l, reaction, color }: { S: SkiaMod; l: Look; reaction?: Reaction | null; color: string }) {
  const w = l.brows ? 2 : 1.2;
  const d =
    reaction === "scowl"
      ? "M39 35 L47 38.5 M61 35 L53 38.5"
      : reaction === "shock"
        ? "M39 35 Q43 32.5 47 34 M53 34 Q57 32.5 61 35"
        : "M39 37 Q43 35.5 47 36.6 M53 36.6 Q57 35.5 61 37";
  return <S.Path path={d} style="stroke" strokeWidth={w} strokeCap="round" color={color} />;
}

function Eyes({ S, reaction, eyeL, eyeR }: { S: SkiaMod; reaction?: Reaction | null; eyeL: any; eyeR: any }) {
  if (reaction === "relief") {
    return <S.Path path="M40 44 Q43 41.6 46 44 M54 44 Q57 41.6 60 44" style="stroke" strokeWidth={1.3} strokeCap="round" color={INK} />;
  }
  const r = reaction === "shock" ? 2.6 : 2;
  return (
    <>
      <S.Group transform={eyeL} origin={S.vec(43, 43.5)}>
        <S.Oval x={43 - r} y={43.5 - r * 1.1} width={r * 2} height={r * 2.2} color={INK} />
        <S.Circle cx={43.6} cy={42.6} r={0.5} color="#FFFFFF" />
      </S.Group>
      <S.Group transform={eyeR} origin={S.vec(57, 43.5)}>
        <S.Oval x={57 - r} y={43.5 - r * 1.1} width={r * 2} height={r * 2.2} color={INK} />
        <S.Circle cx={57.6} cy={42.6} r={0.5} color="#FFFFFF" />
      </S.Group>
    </>
  );
}

function Mouth({ S, reaction, color }: { S: SkiaMod; reaction?: Reaction | null; color: string }) {
  if (reaction === "shock") return <S.Oval x={47} y={55.5} width={6} height={7} color={color} />;
  const d = reaction === "relief" ? "M44.5 57 Q50 61.5 55.5 57" : reaction === "scowl" ? "M44.5 60 Q50 55.8 55.5 60" : "M45.5 58 Q50 58.8 54.5 58";
  return <S.Path path={d} style="stroke" strokeWidth={1.5} strokeCap="round" color={color} />;
}
