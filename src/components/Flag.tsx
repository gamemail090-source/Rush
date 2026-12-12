import React from "react";
import { View } from "react-native";
import { Icon } from "./Icon";
import { styleFor } from "@/src/game/nations";

// Small flag drawn from the nation's design (no images needed).
export function Flag({ nation, width = 36, height: h }: { nation: string; width?: number; height?: number }) {
  const st = styleFor(nation);
  const height = h ?? Math.round(width * 0.66);
  const frame = { width, height, borderWidth: 1, borderColor: "rgba(0,0,0,0.35)", overflow: "hidden" as const };
  if (!st) return <View style={[frame, { backgroundColor: "#999" }]} />;
  const { kind, colors, emblem, emblemColor } = st.flag;
  const em = emblem ? <EmblemMark emblem={emblem} color={emblemColor ?? "#fff"} size={height * 0.42} /> : null;

  if (kind === "h" || kind === "v") {
    return (
      <View style={[frame, { flexDirection: kind === "h" ? "column" : "row" }]}>
        {colors.map((c, i) => (
          <View key={i} style={{ flex: 1, backgroundColor: c }} />
        ))}
        {em && <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>{em}</View>}
      </View>
    );
  }
  if (kind === "canton") {
    return (
      <View style={[frame, { backgroundColor: colors[0] }]}>
        <View style={{ position: "absolute", top: 0, left: 0, width: width * 0.45, height: height * 0.55, backgroundColor: colors[1], alignItems: "center", justifyContent: "center" }}>
          {em}
        </View>
      </View>
    );
  }
  // cross (offset, Nordic style)
  const bar = Math.max(2, Math.round(height * 0.22));
  return (
    <View style={[frame, { backgroundColor: colors[0] }]}>
      <View style={{ position: "absolute", left: 0, right: 0, top: (height - bar) / 2 - 1, height: bar, backgroundColor: colors[1] }} />
      <View style={{ position: "absolute", top: 0, bottom: 0, left: width * 0.32, width: bar, backgroundColor: colors[1] }} />
    </View>
  );
}

function EmblemMark({ emblem, color, size }: { emblem: string; color: string; size: number }) {
  if (emblem === "star") return <Icon name="star" size={size * 1.25} color={color} />;
  if (emblem === "diamond") return <View style={{ width: size * 0.8, height: size * 0.8, backgroundColor: color, transform: [{ rotate: "45deg" }] }} />;
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}
