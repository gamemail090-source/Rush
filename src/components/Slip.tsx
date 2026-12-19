// 1.0: a typed Ministry slip — the paper every dialog in Rush is printed on
// (pause, quit, the ruling after a call, share card header). Fixed poster
// colours, so it reads the same on every desk finish and with High Contrast.
import React from "react";
import { Pressable, View, ViewStyle } from "react-native";
import { radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon, MdiName } from "./Icon";

export function Slip({
  form,
  title,
  icon,
  tone = "red",
  children,
  style,
  testID,
}: {
  /** The small form number in the header band, e.g. "FORM 12-P". */
  form: string;
  title?: string;
  icon?: MdiName;
  tone?: "red" | "ink";
  children?: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
}) {
  const { colors } = useTheme();
  const band = tone === "red" ? colors.posterRed : colors.posterInk;
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: colors.posterCream,
          borderWidth: 2,
          borderColor: band,
          borderRadius: radius.sm,
          overflow: "hidden",
          shadowColor: "#000",
          shadowOpacity: 0.4,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 5 },
          elevation: 14,
        },
        style,
      ]}
    >
      <View style={{ backgroundColor: band, paddingHorizontal: spacing.md, paddingVertical: 5, flexDirection: "row", justifyContent: "space-between" }}>
        <Txt variant="poster" weight={600} size={11} color={colors.posterCream} letterSpacing={2}>
          MINISTRY OF ADMISSION
        </Txt>
        <Txt variant="type" weight={700} size={11} color={colors.posterCream}>
          {form}
        </Txt>
      </View>
      <View style={{ padding: spacing.md, gap: spacing.sm }}>
        {(title || icon) && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            {icon && <Icon name={icon} size={26} color={band} />}
            {title && (
              <Txt variant="poster" weight={700} size={22} uppercase color={colors.posterInk} letterSpacing={1.5} style={{ flex: 1 }}>
                {title}
              </Txt>
            )}
          </View>
        )}
        {children}
      </View>
    </View>
  );
}

/** Typed body text on a slip. */
export function SlipText({ children, size = 13, faint }: { children: React.ReactNode; size?: number; faint?: boolean }) {
  const { colors } = useTheme();
  return (
    <Txt variant="type" weight={400} size={size} color={colors.posterInk} style={{ lineHeight: size * 1.45, opacity: faint ? 0.72 : 1 }}>
      {children}
    </Txt>
  );
}

/** A slip's action: inked (primary), red (danger) or outlined (ghost). 48 pt tall. */
export function SlipButton({
  label,
  onPress,
  kind = "primary",
  icon,
  testID,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "danger" | "ghost";
  icon?: MdiName;
  testID?: string;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  const bg = kind === "primary" ? colors.posterInk : kind === "danger" ? colors.posterRed : "transparent";
  const fg = kind === "ghost" ? colors.posterInk : colors.posterCream;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 48,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          paddingHorizontal: spacing.md,
          borderRadius: radius.sm,
          backgroundColor: bg,
          borderWidth: 2,
          borderColor: kind === "ghost" ? colors.posterInk : bg,
          opacity: pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={18} color={fg} />}
      <Txt variant="poster" weight={700} size={15} uppercase color={fg} letterSpacing={1.5}>
        {label}
      </Txt>
    </Pressable>
  );
}
