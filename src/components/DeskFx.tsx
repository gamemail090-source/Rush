// Desk dressing for the booth: the pile of stamped papers in the tray, and
// the pool of lamp light (warm at night, faint by day; same hour as the
// booth window). Cosmetic only.
import React from "react";
import { View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { GOLD_INK } from "./RubberStamp";
import type { Sky } from "@/src/game/ambience";
import { trayHeight, type FxVerdict, type StampTier } from "@/src/game/stampFx";

export interface PileSheet {
  id: number;
  verdict: Exclude<FxVerdict, "timeout">;
  tier: StampTier;
}

/** The out-tray: the last few stamped sheets, slightly askew, with a running count. */
export function InkTray({ pile, count }: { pile: PileSheet[]; count: number }) {
  const { colors } = useTheme();
  const shown = pile.slice(-trayHeight(count));
  return (
    <View style={{ width: 54, alignItems: "center", justifyContent: "flex-end", paddingBottom: 2 }} testID="ink-tray" pointerEvents="none">
      <View style={{ width: 44, height: 34, justifyContent: "flex-end" }}>
        {/* the tray */}
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 9, borderRadius: 2, backgroundColor: "#6B5B45", borderTopWidth: 1, borderTopColor: "#8E7B60" }} />
        {shown.map((s, i) => {
          const ink = s.tier === "gold" ? GOLD_INK : s.verdict === "clear" ? colors.success : s.verdict === "hold" ? colors.warning : colors.error;
          const tilt = ((s.id * 37) % 9) - 4;
          return (
            <Animated.View
              key={s.id}
              entering={FadeInUp.duration(160)}
              style={{ position: "absolute", left: 6 + (((s.id * 13) % 5) - 2), bottom: 5 + i * 2.2 }}
            >
              {/* the tilt sits inside, so the drop-in animation can't override it */}
              <View
                style={{
                  width: 32,
                  height: 20,
                  borderRadius: 1.5,
                  backgroundColor: colors.surfaceInverse,
                  borderWidth: 0.5,
                  borderColor: "rgba(0,0,0,0.25)",
                  transform: [{ rotate: `${tilt}deg` }],
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <View style={{ width: 17, height: 7, borderWidth: 1.5, borderColor: ink, borderRadius: 1, opacity: 0.85, transform: [{ rotate: `${-tilt * 2}deg` }] }} />
              </View>
            </Animated.View>
          );
        })}
      </View>
      <Txt variant="mono" weight={700} size={9} color={colors.onSurfaceTertiary} style={{ marginTop: 2 }}>
        ×{count}
      </Txt>
    </View>
  );
}

const LAMP: Record<Sky, { glow: number; dim: number }> = {
  night: { glow: 1, dim: 0.16 },
  dusk: { glow: 0.7, dim: 0.07 },
  dawn: { glow: 0.45, dim: 0.03 },
  day: { glow: 0.2, dim: 0 },
};

/** A pool of warm light from the desk lamp, under everything on the desk. */
export function DeskLamp({ sky }: { sky: Sky }) {
  const l = LAMP[sky];
  const rings = [560, 430, 310, 200];
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden" }}>
      {l.dim > 0 && <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: `rgba(24,16,8,${l.dim})` }} />}
      <View style={{ position: "absolute", top: "46%", left: 0, right: 0, alignItems: "center" }}>
        {rings.map((d, i) => (
          <View
            key={d}
            style={{
              position: "absolute",
              top: -d / 2,
              width: d,
              height: d * 0.82,
              borderRadius: d / 2,
              backgroundColor: "#FFC46B",
              opacity: (0.035 + i * 0.012) * l.glow,
            }}
          />
        ))}
      </View>
    </View>
  );
}
