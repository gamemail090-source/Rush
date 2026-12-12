import React from "react";
import { View, ViewStyle } from "react-native";
import { makeStyles, spacing } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon, MdiName } from "./Icon";
import { useTheme } from "@/src/theme";

interface Props {
  title?: string;
  icon?: MdiName;
  right?: React.ReactNode;
  children: React.ReactNode;
  style?: ViewStyle;
  tone?: "default" | "amber";
  testID?: string;
}

export function Panel({ title, icon, right, children, style, tone = "default", testID }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const accent = tone === "amber" ? colors.brand : colors.onSurfaceSecondary;
  return (
    <View style={[styles.panel, style]} testID={testID}>
      {(title || right) && (
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {icon && <Icon name={icon} size={14} color={accent} />}
            {title && (
              <Txt variant="display" weight={600} size={13} uppercase color={accent} letterSpacing={1.5}>
                {title}
              </Txt>
            )}
          </View>
          {right}
        </View>
      )}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  // Old-PC bevel: light top-left edge, dark bottom-right edge.
  panel: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderTopColor: colors.bevelLight,
    borderLeftColor: colors.bevelLight,
    borderRightColor: colors.bevelDark,
    borderBottomColor: colors.bevelDark,
    borderRadius: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surfaceTertiary,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  body: {
    padding: spacing.md,
  },
}));
