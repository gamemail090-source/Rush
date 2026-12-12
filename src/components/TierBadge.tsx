import React from "react";
import { View } from "react-native";
import { useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon, MdiName } from "./Icon";
import { TIER_LIST } from "@/src/game/scoring";

// Colour-coded Ranked tier badge. index -1 = unranked.
export function TierBadge({ index, size = "md" }: { index: number; size?: "sm" | "md" | "lg" }) {
  const { colors } = useTheme();
  const t = index >= 0 ? TIER_LIST[index] : null;
  const color = t ? t.color : colors.muted;
  const fs = size === "lg" ? 20 : size === "md" ? 13 : 10;
  const is = size === "lg" ? 22 : size === "md" ? 15 : 11;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: 5,
        paddingHorizontal: size === "sm" ? 6 : 10,
        paddingVertical: size === "sm" ? 1 : 4,
        borderRadius: 3,
        borderWidth: 2,
        borderColor: color,
        backgroundColor: t ? `${color}26` : "transparent",
      }}
    >
      <Icon name={(t ? t.icon : "shield-off-outline") as MdiName} size={is} color={color} />
      <Txt variant="display" weight={700} size={fs} uppercase color={t && index !== 4 ? color : colors.onSurface} letterSpacing={1.5}>
        {t ? t.name : "UNRANKED"}
      </Txt>
    </View>
  );
}
