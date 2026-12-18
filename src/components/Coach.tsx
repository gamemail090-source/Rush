// The guided first shift: short coach cards over the real game, moving on as
// the player actually does each thing (flag a field, stamp, read the report).
import React from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon, MdiName } from "./Icon";
import type { CoachStep } from "@/src/game/coach";
export { COACH_STEPS } from "@/src/game/coach";

export function Coach({
  step,
  index,
  total,
  onNext,
  onSkip,
}: {
  step: CoachStep;
  index: number;
  total: number;
  onNext: () => void;
  onSkip: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const pos = step.at === "top" ? { top: 96 } : step.at === "bottom" ? { bottom: 150 } : { top: "38%" as const };
  return (
    <View pointerEvents="box-none" style={styles.layer} testID="coach">
      <Animated.View key={index} entering={FadeInDown.duration(220)} style={[styles.card, pos]}>
        <View style={styles.head}>
          <View style={styles.badge}>
            <Icon name={step.icon as MdiName} size={18} color={colors.onBrand} />
          </View>
          <Txt variant="poster" weight={700} size={16} uppercase color={colors.posterInk} letterSpacing={1.2} style={{ flex: 1 }}>
            {step.title}
          </Txt>
          <Txt variant="mono" weight={700} size={10} color={colors.onSurfaceTertiary}>
            {index + 1}/{total}
          </Txt>
        </View>
        <Txt variant="type" weight={400} size={13} color={colors.posterInk} style={{ lineHeight: 19 }}>
          {step.body}
        </Txt>
        <View style={styles.actions}>
          <Pressable testID="coach-skip" onPress={onSkip} hitSlop={8}>
            <Txt variant="mono" weight={700} size={11} color={colors.onSurfaceTertiary} letterSpacing={1}>
              SKIP TUTORIAL
            </Txt>
          </Pressable>
          {step.waitFor === "stamp" ? (
            <View style={styles.waiting}>
              <Icon name="arrow-down-bold" size={14} color={colors.brand} />
              <Txt variant="mono" weight={700} size={11} color={colors.brand}>
                STAMP THE PAPERS
              </Txt>
            </View>
          ) : (
            <Pressable testID="coach-next" onPress={onNext} style={styles.next}>
              <Txt variant="poster" weight={700} size={13} uppercase color={colors.posterCream} letterSpacing={1.5}>
                {step.button ?? "NEXT"}
              </Txt>
            </Pressable>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  layer: { ...({ position: "absolute" } as const), left: 0, right: 0, top: 0, bottom: 0, zIndex: 50 },
  card: {
    ...({ position: "absolute" } as const),
    left: spacing.lg,
    right: spacing.lg,
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.posterCream, // 1.0: a typed Ministry slip
    borderWidth: 2,
    borderColor: colors.posterRed,
    borderRadius: radius.md,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  badge: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.posterRed, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  next: { backgroundColor: colors.posterInk, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.sm, minHeight: 44, justifyContent: "center" },
  waiting: { flexDirection: "row", alignItems: "center", gap: 4 },
}));
