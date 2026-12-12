// A small drawn face, built from Views. Used in the booth window, on ID
// photos and on the WANTED poster, so the same crosser looks the same in all three.
import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { look } from "@/src/game/faces";

export type Reaction = "relief" | "scowl" | "shock";

const INK = "#1E1B18";
const LIP = "#3A1E1A";
const LIP_ON_BEARD = "#C98E80";

export function Face({
  seed,
  nervous,
  reaction,
  size = 46,
}: {
  seed: number;
  nervous?: boolean;
  reaction?: Reaction | null;
  size?: number;
}) {
  const l = look(seed);
  const k = size / 46;
  const dart = useSharedValue(0);
  useEffect(() => {
    if (nervous && !reaction) {
      dart.value = withRepeat(
        withSequence(withTiming(-1.6 * k, { duration: 260 }), withTiming(1.6 * k, { duration: 260 }), withTiming(0, { duration: 600 })),
        -1,
      );
    } else {
      dart.value = withTiming(0, { duration: 100 });
    }
  }, [nervous, reaction, dart, k]);
  const eyeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dart.value }] }));

  const head = 30 * k;
  const eye = 3.4 * k;
  const base = 9 * k; // bottom of the head
  const mouthW = (reaction === "shock" ? 6 : 11) * k;
  const lip = l.beard ? LIP_ON_BEARD : LIP;
  const eyeY = base + head * 0.5;
  const cx = size / 2;
  const hairShows = l.top === 0;
  const browColor = hairShows ? (l.age === 2 ? "#8E8A84" : l.hair) : INK;
  const lineInk = "rgba(60,30,20,0.35)";

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "flex-end" }}>
      {/* long hair falls behind the head and onto the shoulders */}
      {hairShows && l.cut === 2 && (
        <View style={{ position: "absolute", bottom: base - 3 * k, width: head * 1.18, height: head * 1.02, borderTopLeftRadius: head / 2, borderTopRightRadius: head / 2, borderBottomLeftRadius: 4 * k, borderBottomRightRadius: 4 * k, backgroundColor: l.hair }} />
      )}
      {/* coat / shoulders */}
      <View style={{ position: "absolute", bottom: 0, width: 40 * k, height: 12 * k, borderTopLeftRadius: 14 * k, borderTopRightRadius: 14 * k, backgroundColor: l.coat }} />
      {/* neck, and what's at the collar */}
      <View style={{ position: "absolute", bottom: 8 * k, width: 9 * k, height: 5 * k, backgroundColor: l.skin }} />
      {l.collar === 3 ? (
        <View style={{ position: "absolute", bottom: 7 * k, width: 12 * k, height: 5 * k, borderRadius: 2 * k, backgroundColor: l.shirt }} />
      ) : (
        <View style={{ position: "absolute", bottom: 4 * k, width: 0, height: 0, borderLeftWidth: 5 * k, borderRightWidth: 5 * k, borderTopWidth: 8 * k, borderLeftColor: "transparent", borderRightColor: "transparent", borderTopColor: l.shirt }} />
      )}
      {l.collar === 1 && <View style={{ position: "absolute", bottom: 0, width: 2.6 * k, height: 9 * k, borderRadius: 1 * k, backgroundColor: l.hat }} />}
      {l.collar === 2 && <View style={{ position: "absolute", bottom: 7 * k, width: 16 * k, height: 4 * k, borderRadius: 2 * k, backgroundColor: l.hat === l.coat ? "#7A2E22" : l.hat }} />}
      {/* ears */}
      <View style={{ position: "absolute", bottom: eyeY - 4 * k, left: cx - head / 2 - 2.2 * k, width: 5 * k, height: 7 * k, borderRadius: 3 * k, backgroundColor: l.skin }} />
      <View style={{ position: "absolute", bottom: eyeY - 4 * k, left: cx + head / 2 - 2.8 * k, width: 5 * k, height: 7 * k, borderRadius: 3 * k, backgroundColor: l.skin }} />
      {l.earring && <View style={{ position: "absolute", bottom: eyeY - 6 * k, left: cx - head / 2 - 1 * k, width: 2.4 * k, height: 2.4 * k, borderRadius: 2 * k, backgroundColor: "#D4AF37" }} />}
      {/* head */}
      <View style={{ position: "absolute", bottom: base, width: head, height: head * 1.08, borderRadius: head / 2, backgroundColor: l.skin }} />
      {/* beard */}
      {l.beard && (
        <View style={{ position: "absolute", bottom: base - 1 * k, width: head * 0.8, height: head * 0.3, borderBottomLeftRadius: head / 2, borderBottomRightRadius: head / 2, borderTopLeftRadius: 2 * k, borderTopRightRadius: 2 * k, backgroundColor: hairShows ? l.hair : "#2B211C", opacity: 0.8 }} />
      )}
      {/* lines and marks */}
      {l.age >= 1 && <View style={{ position: "absolute", bottom: base + head * 0.84, width: 9 * k, height: 0.9 * k, backgroundColor: lineInk }} />}
      {l.age === 2 && (
        <>
          <View style={{ position: "absolute", bottom: base + head * 0.79, width: 7 * k, height: 0.9 * k, backgroundColor: lineInk }} />
          <View style={{ position: "absolute", bottom: base + head * 0.24, left: cx - 9 * k, width: 3 * k, height: 0.9 * k, backgroundColor: lineInk, transform: [{ rotate: "-35deg" }] }} />
          <View style={{ position: "absolute", bottom: base + head * 0.24, left: cx + 6 * k, width: 3 * k, height: 0.9 * k, backgroundColor: lineInk, transform: [{ rotate: "35deg" }] }} />
        </>
      )}
      {l.freckles &&
        [-7, -5, 5, 7].map((dx, i) => (
          <View key={i} style={{ position: "absolute", bottom: eyeY - (i % 2 ? 4 : 5) * k, left: cx + dx * k - 0.6 * k, width: 1.2 * k, height: 1.2 * k, borderRadius: 1 * k, backgroundColor: "rgba(120,60,30,0.55)" }} />
        ))}
      {l.scar && <View style={{ position: "absolute", bottom: eyeY - 7 * k, left: cx + 5 * k, width: 1.3 * k, height: 7 * k, borderRadius: 1 * k, backgroundColor: "rgba(150,60,60,0.6)", transform: [{ rotate: "25deg" }] }} />}
      {/* nose */}
      <View style={{ position: "absolute", bottom: base + head * 0.34, width: 3 * k, height: 4 * k, borderRadius: 2 * k, backgroundColor: "rgba(90,40,20,0.18)" }} />
      {/* hair or hat */}
      {hairShows && <View style={{ position: "absolute", bottom: base + head * 0.62, width: head * 1.02, height: head * 0.5, borderTopLeftRadius: head / 2, borderTopRightRadius: head / 2, backgroundColor: l.hair }} />}
      {hairShows && l.cut === 1 && (
        <View style={{ position: "absolute", bottom: base + head * 0.68, left: cx - head * 0.52, width: head * 0.6, height: head * 0.2, borderBottomRightRadius: head * 0.3, backgroundColor: l.hair, transform: [{ rotate: "-10deg" }] }} />
      )}
      {hairShows && l.cut === 3 && <View style={{ position: "absolute", bottom: base + head * 1.02, width: head * 0.42, height: head * 0.36, borderRadius: head, backgroundColor: l.hair }} />}
      {hairShows && l.cut === 4 &&
        [-0.42, -0.21, 0, 0.21, 0.42].map((fx, i) => (
          <View key={i} style={{ position: "absolute", bottom: base + head * (i % 2 ? 0.96 : 0.9), left: cx + fx * head - head * 0.16, width: head * 0.32, height: head * 0.32, borderRadius: head, backgroundColor: l.hair }} />
        ))}
      {hairShows && l.age === 2 && (
        <>
          <View style={{ position: "absolute", bottom: base + head * 0.6, left: cx - head * 0.51, width: head * 0.14, height: head * 0.2, backgroundColor: "#A8A49C", borderTopLeftRadius: 3 * k }} />
          <View style={{ position: "absolute", bottom: base + head * 0.6, left: cx + head * 0.37, width: head * 0.14, height: head * 0.2, backgroundColor: "#A8A49C", borderTopRightRadius: 3 * k }} />
        </>
      )}
      {l.top === 1 && (
        <>
          <View style={{ position: "absolute", bottom: base + head * 0.74, width: head * 0.98, height: head * 0.38, borderTopLeftRadius: head / 2, borderTopRightRadius: head / 2, backgroundColor: l.hat }} />
          <View style={{ position: "absolute", bottom: base + head * 0.72, left: size / 2 - 2 * k, width: head * 0.62, height: 3 * k, backgroundColor: l.hat }} />
        </>
      )}
      {l.top === 2 && <View style={{ position: "absolute", bottom: base + head * 0.6, width: head * 1.3, height: head * 0.55, borderRadius: 5 * k, backgroundColor: l.hat }} />}
      {l.top === 4 && <View style={{ position: "absolute", bottom: base + head * 0.45, width: head * 1.12, height: head * 0.72, borderTopLeftRadius: head / 2, borderTopRightRadius: head / 2, backgroundColor: l.hat, opacity: 0.95 }} />}
      {l.top === 5 && (
        <>
          {/* fedora: wide brim and a pinched crown */}
          <View style={{ position: "absolute", bottom: base + head * 0.74, width: head * 1.5, height: 3.2 * k, borderRadius: 2 * k, backgroundColor: l.hat }} />
          <View style={{ position: "absolute", bottom: base + head * 0.8, width: head * 0.86, height: head * 0.42, borderTopLeftRadius: 6 * k, borderTopRightRadius: 6 * k, backgroundColor: l.hat }} />
          <View style={{ position: "absolute", bottom: base + head * 0.8, width: head * 0.86, height: 2.4 * k, backgroundColor: "#7A2E22" }} />
        </>
      )}
      {/* brows */}
      {reaction !== "scowl" && !l.dark && (
        <View style={{ position: "absolute", bottom: base + head * 0.66, flexDirection: "row", gap: 4 * k }}>
          <View style={{ width: 6 * k, height: (l.brows ? 1.8 : 1) * k, borderRadius: 1 * k, backgroundColor: browColor, transform: [{ rotate: reaction === "shock" ? "-12deg" : "-4deg" }] }} />
          <View style={{ width: 6 * k, height: (l.brows ? 1.8 : 1) * k, borderRadius: 1 * k, backgroundColor: browColor, transform: [{ rotate: reaction === "shock" ? "12deg" : "4deg" }] }} />
        </View>
      )}
      {reaction === "scowl" && (
        <>
          <View style={{ position: "absolute", bottom: base + head * 0.66, left: size / 2 - 8 * k, width: 6 * k, height: 1.8 * k, backgroundColor: l.top === 0 ? l.hair : INK, transform: [{ rotate: "20deg" }] }} />
          <View style={{ position: "absolute", bottom: base + head * 0.66, left: size / 2 + 2 * k, width: 6 * k, height: 1.8 * k, backgroundColor: l.top === 0 ? l.hair : INK, transform: [{ rotate: "-20deg" }] }} />
        </>
      )}
      {/* eyes (or dark glasses) */}
      {l.dark ? (
        <View style={{ position: "absolute", bottom: eyeY - 1.2 * k, flexDirection: "row", gap: 2 * k, alignItems: "center" }}>
          <View style={{ width: 9 * k, height: 5.4 * k, borderRadius: 2.5 * k, backgroundColor: "#141416" }} />
          <View style={{ width: 2 * k, height: 1.2 * k, backgroundColor: "#141416" }} />
          <View style={{ width: 9 * k, height: 5.4 * k, borderRadius: 2.5 * k, backgroundColor: "#141416" }} />
        </View>
      ) : (
        <Animated.View style={[{ position: "absolute", bottom: eyeY, flexDirection: "row", gap: 7 * k }, eyeStyle]}>
          <View style={{ width: eye, height: reaction === "relief" ? eye * 0.5 : eye, borderRadius: eye, backgroundColor: INK }} />
          <View style={{ width: eye, height: reaction === "relief" ? eye * 0.5 : eye, borderRadius: eye, backgroundColor: INK }} />
        </Animated.View>
      )}
      {l.glasses && !l.dark && (
        <View style={{ position: "absolute", bottom: eyeY - 2 * k, flexDirection: "row", gap: 1.6 * k, alignItems: "center" }}>
          <View style={{ width: 8 * k, height: 7 * k, borderRadius: 4 * k, borderWidth: 1.1 * k, borderColor: INK }} />
          <View style={{ width: 1.6 * k, height: 1 * k, backgroundColor: INK }} />
          <View style={{ width: 8 * k, height: 7 * k, borderRadius: 4 * k, borderWidth: 1.1 * k, borderColor: INK }} />
        </View>
      )}
      {/* moustache */}
      {l.moustache && (
        <View style={{ position: "absolute", bottom: base + head * 0.27, width: 10 * k, height: 2.2 * k, borderRadius: 1.2 * k, backgroundColor: l.top === 0 ? l.hair : "#2B211C" }} />
      )}
      {/* mouth */}
      <View
        style={{
          position: "absolute",
          bottom: base + head * 0.16,
          width: mouthW,
          height: reaction === "shock" ? 6 * k : reaction ? 5 * k : 1.8 * k,
          borderRadius: reaction === "shock" ? 3 * k : 0,
          backgroundColor: reaction === "shock" ? lip : reaction ? "transparent" : lip,
          borderColor: lip,
          borderBottomWidth: reaction === "relief" ? 1.8 * k : 0,
          borderTopWidth: reaction === "scowl" ? 1.8 * k : 0,
          borderBottomLeftRadius: reaction === "relief" ? 6 * k : 0,
          borderBottomRightRadius: reaction === "relief" ? 6 * k : 0,
          borderTopLeftRadius: reaction === "scowl" ? 6 * k : reaction === "shock" ? 3 * k : 0,
          borderTopRightRadius: reaction === "scowl" ? 6 * k : reaction === "shock" ? 3 * k : 0,
        }}
      />
      {/* sweat drop */}
      {nervous && !reaction && (
        <View style={{ position: "absolute", bottom: base + head * 0.7, right: size / 2 - head / 2 - 1 * k, width: 4 * k, height: 6 * k, borderRadius: 3 * k, borderTopLeftRadius: 0, backgroundColor: "#8FD3F2", transform: [{ rotate: "45deg" }] }} />
      )}
    </View>
  );
}
