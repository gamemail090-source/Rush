// 1.0 "big moments" at the booth window. They play AFTER the stamp lands, so
// they never hint at an answer; the one arrival cue (a bribe's envelope on the
// counter) only repeats what the papers already show. Cosmetic only.
import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Txt } from "@/src/components/Txt";

export type MomentKind = "guards" | "caught" | "cleared";

/** Two border guards step in from the sides, then lead the crosser off to the left. */
function Guards({ h, w }: { h: number; w: number }) {
  const x = useSharedValue(0);
  const away = useSharedValue(0);
  useEffect(() => {
    x.value = withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) });
    away.value = withDelay(300, withTiming(1, { duration: 300, easing: Easing.in(Easing.quad) }));
  }, [x, away]);
  const gw = h * 0.5;
  const group = useAnimatedStyle(() => ({ opacity: 1 - away.value, transform: [{ translateX: -away.value * w * 0.55 }] }));
  const left = useAnimatedStyle(() => ({ transform: [{ translateX: -gw + x.value * (w * 0.5 - gw * 1.15) }] }));
  const right = useAnimatedStyle(() => ({ transform: [{ translateX: gw - x.value * (w * 0.5 - gw * 1.15) }] }));
  const guard = (
    <View style={{ width: gw, height: h * 0.9, alignItems: "center", justifyContent: "flex-end" }}>
      {/* cap with a red band, head, greatcoat */}
      <View style={{ width: gw * 0.5, height: gw * 0.16, borderTopLeftRadius: gw * 0.1, borderTopRightRadius: gw * 0.1, backgroundColor: "#2F3A2C" }} />
      <View style={{ width: gw * 0.5, height: gw * 0.05, backgroundColor: "#A8322A" }} />
      <View style={{ width: gw * 0.36, height: gw * 0.36, borderRadius: gw * 0.18, backgroundColor: "#C9A486" }} />
      <View style={{ width: gw, height: h * 0.42, borderTopLeftRadius: gw * 0.4, borderTopRightRadius: gw * 0.4, backgroundColor: "#3A4636" }} />
    </View>
  );
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, bottom: 0, height: h * 0.9 }, group]}>
      <Animated.View style={[{ position: "absolute", left: 0, bottom: 0 }, left]}>{guard}</Animated.View>
      <Animated.View style={[{ position: "absolute", right: 0, bottom: 0 }, right]}>{guard}</Animated.View>
    </Animated.View>
  );
}

/** A green light at the gate: cleared. */
function GateLight({ left, top, width }: { left: number; top: number; width: number }) {
  const o = useSharedValue(0);
  useEffect(() => {
    o.value = withSequence(withTiming(1, { duration: 160 }), withDelay(260, withTiming(0, { duration: 420 })));
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left, top, width, height: width * 0.7, borderRadius: width * 0.35, backgroundColor: "rgba(127,217,138,0.45)" }, st]}
    />
  );
}

/** The CAUGHT stamp slamming onto the WANTED poster, with a red flash over the window. */
export function CaughtStamp() {
  const s = useSharedValue(2.2);
  const o = useSharedValue(0);
  useEffect(() => {
    o.value = withTiming(1, { duration: 80 });
    s.value = withSpring(1, { damping: 9, stiffness: 260 });
  }, [s, o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }, { rotate: "-14deg" }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: "34%", alignItems: "center" }, st]}>
      <View style={{ borderWidth: 2.5, borderColor: "#B3261E", paddingHorizontal: 4, backgroundColor: "rgba(255,246,232,0.85)" }}>
        <Txt variant="poster" weight={700} size={13} color="#B3261E" letterSpacing={1}>
          CAUGHT
        </Txt>
      </View>
    </Animated.View>
  );
}

function RedFlash() {
  const o = useSharedValue(0.5);
  useEffect(() => {
    o.value = withTiming(0, { duration: 700 });
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "#B3261E" }, st]} />;
}

/** `guards`: only in untimed modes, where the next crosser waits for them (timed modes keep the window clear). */
export function Moment({ kind, w, h, gate, guards }: { kind: MomentKind; w: number; h: number; gate: { left: number; top: number; width: number }; guards: boolean }) {
  if (kind === "cleared") return <GateLight left={gate.left} top={gate.top + 8} width={gate.width} />;
  return (
    <>
      {kind === "caught" && <RedFlash />}
      {guards && <Guards w={w} h={h} />}
    </>
  );
}

/** A bribe: an envelope pushed across the counter, nudged now and then. */
export function BribeEnvelope({ h, still }: { h: number; still: boolean }) {
  const x = useSharedValue(still ? 0 : 30);
  const nudge = useSharedValue(0);
  useEffect(() => {
    x.value = withTiming(0, { duration: 500, easing: Easing.out(Easing.quad) });
    if (!still) nudge.value = withDelay(900, withRepeat(withSequence(withTiming(-3, { duration: 120 }), withTiming(0, { duration: 160 }), withDelay(1600, withTiming(0, { duration: 1 }))), -1));
  }, [x, nudge, still]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value + nudge.value }, { rotate: "-6deg" }] }));
  const ew = Math.max(30, h * 0.3);
  return (
    <Animated.View pointerEvents="none" testID="booth-bribe" style={[{ position: "absolute", bottom: 4, left: "58%" }, st]}>
      <View style={{ width: ew, height: ew * 0.62, backgroundColor: "#E8D9A8", borderWidth: 1, borderColor: "#9C8A66", alignItems: "center", justifyContent: "center" }}>
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: ew * 0.32, borderBottomWidth: 1, borderColor: "#9C8A66", transform: [{ scaleY: 0.9 }] }} />
        <Txt variant="type" weight={700} size={8} color="#3F7A4A">KR</Txt>
      </View>
    </Animated.View>
  );
}

/** Rush Hour: an amber siren light sweeping across the window (a steady amber glow on LOW or reduce motion). */
export function Siren({ w, h, moving }: { w: number; h: number; moving: boolean }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    x.value = withRepeat(withSequence(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 700, easing: Easing.inOut(Easing.quad) })), -1);
  }, [x, moving]);
  const beam = useAnimatedStyle(() => ({ transform: [{ translateX: -w * 0.4 + x.value * w * 0.8 }, { rotate: "18deg" }] }));
  if (!moving) {
    return <View pointerEvents="none" testID="booth-siren" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(242,178,58,0.16)" }} />;
  }
  return (
    <View pointerEvents="none" testID="booth-siren" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, overflow: "hidden" }}>
      <Animated.View style={[{ position: "absolute", top: -h * 0.5, left: w * 0.5 - w * 0.18, width: w * 0.36, height: h * 2, backgroundColor: "rgba(242,178,58,0.22)" }, beam]} />
      <View style={{ position: "absolute", top: 3, right: 6, width: 10, height: 10, borderRadius: 5, backgroundColor: "#F2B23A" }} />
    </View>
  );
}
