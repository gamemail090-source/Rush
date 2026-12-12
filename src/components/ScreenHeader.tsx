import React from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { makeStyles, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon } from "./Icon";

interface Props {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}

export function ScreenHeader({ title, subtitle, onBack, right }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const back = onBack ?? (() => router.back());
  return (
    <View style={styles.wrap}>
      <Pressable testID="header-back" onPress={back} style={styles.backBtn}>
        <Icon name="chevron-left" size={24} color={colors.onSurface} />
      </Pressable>
      <View style={styles.titleWrap}>
        <Txt variant="display" weight={700} size={20} uppercase color={colors.onSurface} letterSpacing={2}>
          {title}
        </Txt>
        {subtitle && (
          <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} letterSpacing={1}>
            {subtitle}
          </Txt>
        )}
      </View>
      <View style={styles.rightWrap}>{right}</View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  titleWrap: { flex: 1 },
  rightWrap: { minWidth: 36, alignItems: "flex-end" },
}));
