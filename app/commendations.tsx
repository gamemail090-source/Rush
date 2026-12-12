// Commendations: every one shows its progress and what it unlocks for your card.
import React from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { usePlayer } from "@/src/state/player";
import { COMMENDATIONS, GROUP_ORDER } from "@/src/game/commendations";
import { isHoliday } from "@/src/game/holiday";
import { todayKey } from "@/src/game/rng";
import { lockerItem } from "@/src/game/locker";

export default function Commendations() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { progress } = usePlayer();
  const rows = COMMENDATIONS.map((c) => {
    const [have, need] = c.progress(progress);
    return { c, have, need, done: have >= need };
  });
  const done = rows.filter((r) => r.done).length;
  // During Holiday Rush its group comes first.
  const order = isHoliday(todayKey()) ? ["HOLIDAY" as const, ...GROUP_ORDER.filter((g) => g !== "HOLIDAY")] : GROUP_ORDER;

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader title="COMMENDATIONS" subtitle={`${done} / ${COMMENDATIONS.length} EARNED`} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }}>
        {order.map((g) => (
          <View key={g} style={{ gap: spacing.xs }}>
            <Txt variant="mono" weight={700} size={11} color={colors.onSurfaceTertiary} letterSpacing={2}>
              {g}
            </Txt>
            {rows
              .filter((r) => r.c.group === g)
              .map(({ c, have, need, done: isDone }) => {
                const reward = lockerItem(c.reward);
                return (
                  <View key={c.id} style={[styles.row, isDone && styles.rowDone]} testID={`commendation-${c.id}`}>
                    <View style={[styles.badge, { backgroundColor: isDone ? colors.brand : colors.surfaceTertiary }]}>
                      <Icon name={c.icon as MdiName} size={18} color={isDone ? colors.onBrand : colors.onSurfaceTertiary} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt variant="display" weight={700} size={13} uppercase color={colors.onSurface} letterSpacing={1}>
                        {c.name}
                      </Txt>
                      <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
                        {c.desc}
                      </Txt>
                      {!isDone && need > 1 && (
                        <View style={styles.track}>
                          <View style={[styles.fill, { width: `${Math.round((have / need) * 100)}%` }]} />
                        </View>
                      )}
                      {reward && (
                        <Txt variant="mono" weight={700} size={9} color={isDone ? colors.success : colors.onSurfaceSecondary}>
                          {isDone ? "✓ " : ""}
                          {reward.kind.toUpperCase()}: {reward.name}
                        </Txt>
                      )}
                    </View>
                    <Txt variant="mono" weight={700} size={10} color={isDone ? colors.success : colors.onSurfaceTertiary}>
                      {isDone ? "DONE" : `${have}/${need}`}
                    </Txt>
                  </View>
                );
              })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
  },
  rowDone: { borderColor: colors.brand },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  track: { height: 5, backgroundColor: colors.surfaceTertiary, borderRadius: 3, overflow: "hidden", marginTop: 2 },
  fill: { height: "100%", backgroundColor: colors.brand },
}));
