// The rubber stamp you swing down on the papers, and the ink mark it leaves.
import React from "react";
import { View, ViewStyle } from "react-native";
import { Txt } from "./Txt";
import { Icon, MdiName } from "./Icon";
import type { FxVerdict, Imprint } from "@/src/game/stampFx";
import { STAMPS, type StampItem } from "@/src/game/locker";

export const GOLD_INK = "#C99A1E";

export const STAMP_META: Record<Exclude<FxVerdict, "timeout">, { label: string; icon: MdiName }> = {
  clear: { label: "CLEAR", icon: "check-bold" },
  hold: { label: "HOLD", icon: "hand-back-right" },
  detain: { label: "DETAIN", icon: "handcuffs" },
};

/** The ink mark: a bordered box, slightly crooked, with dry patches and sometimes a smudge. */
export function InkMark({
  verdict,
  color,
  ink,
  imprint,
  paper,
  style,
}: {
  verdict: Exclude<FxVerdict, "timeout">;
  color: string;
  ink: number; // 0-1 opacity of the ink
  imprint: Imprint;
  paper: string; // the paper colour, for the dry patches
  style?: ViewStyle;
}) {
  const m = STAMP_META[verdict];
  const face = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderWidth: 4,
        borderColor: color,
        borderRadius: 5,
        paddingHorizontal: 12,
        paddingVertical: 5,
      }}
    >
      <Icon name={m.icon} size={22} color={color} />
      <Txt variant="display" weight={700} size={26} uppercase color={color} letterSpacing={3}>
        {m.label}
      </Txt>
    </View>
  );
  return (
    <View pointerEvents="none" style={[{ opacity: ink, transform: [{ rotate: `${imprint.rot}deg` }] }, style]}>
      {imprint.smudge && (
        <View style={{ position: "absolute", left: imprint.smudge.dir * 4, top: 2, right: -imprint.smudge.dir * 4, bottom: -2, opacity: 0.22 }}>
          {face}
        </View>
      )}
      {face}
      {imprint.gaps.map((g, i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            left: `${g.x * 100}%`,
            top: `${g.y * 100}%`,
            width: `${g.w * 100}%`,
            height: `${g.h * 100}%`,
            backgroundColor: paper,
            opacity: 0.75,
            borderRadius: 2,
          }}
        />
      ))}
    </View>
  );
}

/** The stamp itself, seen from above at an angle: a wooden handle on a rubber block. */
export function StampBody({
  verdict,
  color,
  handle = STAMPS[0],
  compact,
}: {
  verdict: Exclude<FxVerdict, "timeout">;
  color: string;
  handle?: StampItem;
  compact?: boolean; // icon only, no label (the locker)
}) {
  const m = STAMP_META[verdict];
  const f = handle.finish ?? "wood";
  return (
    <View pointerEvents="none" style={{ alignItems: "center" }}>
      {/* the knob, catching the light by its finish */}
      <View style={{ width: 30, height: 22, borderRadius: 15, backgroundColor: handle.knob, borderWidth: 2, borderColor: handle.knobEdge, overflow: "hidden" }}>
        {f === "wood" &&
          [5, 9, 13].map((t, i) => (
            <View key={i} style={{ position: "absolute", left: 3 + i * 2, right: 5 - i, top: t, height: 1, borderRadius: 1, backgroundColor: handle.knobEdge, opacity: 0.45 }} />
          ))}
        {f === "gloss" && <View style={{ position: "absolute", left: 5, top: 3, width: 11, height: 5, borderRadius: 4, backgroundColor: "#FFFFFF", opacity: 0.45 }} />}
        {f === "metal" && (
          <>
            <View style={{ position: "absolute", left: 7, top: -2, width: 4, height: 26, backgroundColor: "#FFFFFF", opacity: 0.5, transform: [{ rotate: "20deg" }] }} />
            <View style={{ position: "absolute", left: 14, top: -2, width: 2, height: 26, backgroundColor: "#FFFFFF", opacity: 0.3, transform: [{ rotate: "20deg" }] }} />
          </>
        )}
        {f === "stone" && (
          <>
            <View style={{ position: "absolute", left: 6, top: 6, width: 12, height: 1, backgroundColor: handle.knobEdge, opacity: 0.5, transform: [{ rotate: "-25deg" }] }} />
            <View style={{ position: "absolute", left: 12, top: 11, width: 9, height: 1, backgroundColor: handle.knobEdge, opacity: 0.4, transform: [{ rotate: "15deg" }] }} />
            <View style={{ position: "absolute", left: 6, top: 3, width: 7, height: 3, borderRadius: 2, backgroundColor: "#FFFFFF", opacity: 0.3 }} />
          </>
        )}
      </View>
      {/* knob 22 + neck 10 - 3 + collar 4 = 33, so the block (and its ink) stays where it was */}
      <View style={{ width: 14, height: 10, backgroundColor: handle.neck, marginTop: -3 }}>
        {f === "metal" && <View style={{ position: "absolute", left: 3, top: 0, bottom: 0, width: 2, backgroundColor: "#FFFFFF", opacity: 0.35 }} />}
      </View>
      {/* the collar where the handle meets the block */}
      <View style={{ width: 22, height: 4, borderRadius: 2, backgroundColor: handle.knobEdge }} />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 16,
          paddingVertical: 5,
          backgroundColor: handle.block,
          borderRadius: 5,
          borderTopWidth: 2,
          borderTopColor: handle.neck,
          borderBottomWidth: 4,
          borderBottomColor: color,
        }}
      >
        {/* same size as the ink mark it leaves */}
        <Icon name={m.icon} size={22} color={color} />
        {!compact && (
          <Txt variant="display" weight={700} size={26} uppercase color={color} letterSpacing={3}>
            {m.label}
          </Txt>
        )}
      </View>
    </View>
  );
}
