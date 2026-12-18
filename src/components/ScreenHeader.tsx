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
        <Icon name="chevron-left" size={24} color={colors.posterInk} />
      </Pressable>
      <View style={styles.titleWrap}>
        <Txt variant="poster" weight={700} size={21} uppercase color={colors.posterCream} letterSpacing={2}>
          {title}
        </Txt>
        {subtitle && (
          <Txt variant="type" weight={700} size={10} color={colors.posterCream} letterSpacing={1} style={{ opacity: 0.85 }}>
            {subtitle}
          </Txt>
        )}
      </View>
      <View style={styles.rightWrap}>{right}</View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  // 1.0: a red Ministry banner across the top, with a brass back plate
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginTop: -spacing.sm,
    gap: spacing.sm,
    backgroundColor: colors.posterRed,
    borderBottomWidth: 3,
    borderBottomColor: colors.posterInk,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    backgroundColor: colors.brass,
    borderWidth: 1,
    borderColor: colors.brassDark,
  },
  titleWrap: { flex: 1 },
  rightWrap: { minWidth: 36, alignItems: "flex-end" },
}));
