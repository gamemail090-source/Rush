// 0.5: today's three contracts on the home screen, and the ones a run
// completed on the results screen.
import React from "react";
import { View } from "react-native";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon, MdiName } from "./Icon";
import { Panel } from "./Panel";
import { ALL_CONTRACTS_XP, CONTRACT_XP, contractDef, contractsFor, contractsOn, type ContractState } from "@/src/game/contracts";

export function DailyContracts({ state, day }: { state: ContractState | undefined; day: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const today = contractsOn(state, day);
  const list = contractsFor(day);
  const doneCount = list.filter((c) => today.done.includes(c.id)).length;
  return (
    <Panel
      title="TODAY'S CONTRACTS"
      icon="clipboard-check-outline"
      tone="amber"
      testID="contracts"
      right={
        <Txt variant="mono" weight={700} size={11} color={doneCount === 3 ? colors.success : colors.onSurfaceTertiary}>
          {doneCount}/3
        </Txt>
      }
    >
      <View style={{ gap: spacing.sm }}>
        {list.map((c) => {
          const def = contractDef(c.id);
          if (!def) return null;
          const done = today.done.includes(c.id);
          const got = Math.min(c.target, today.got[c.id] ?? 0);
          return (
            <View key={c.id} style={styles.row} testID={`contract-${c.id}`}>
              <Icon name={(done ? "check-circle" : def.icon) as MdiName} size={20} color={done ? colors.success : colors.brand} />
              <View style={{ flex: 1, gap: 3 }}>
                <Txt variant="mono" weight={700} size={12} color={done ? colors.onSurfaceTertiary : colors.onSurface} style={done ? { textDecorationLine: "line-through" } : undefined}>
                  {def.text(c.target)}
                </Txt>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${(got / c.target) * 100}%`, backgroundColor: done ? colors.success : colors.brand }]} />
                </View>
              </View>
              <Txt variant="mono" weight={700} size={11} color={done ? colors.success : colors.onSurfaceTertiary} style={{ minWidth: 44, textAlign: "right" }}>
                {done ? `+${CONTRACT_XP}` : `${got}/${c.target}`}
              </Txt>
            </View>
          );
        })}
        <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
          {today.bonus
            ? "ALL THREE DONE · NEW CONTRACTS AT MIDNIGHT (PACIFIC)"
            : `${CONTRACT_XP} XP EACH · ALL THREE +${ALL_CONTRACTS_XP} XP · PRACTICE DOESN'T COUNT`}
        </Txt>
      </View>
    </Panel>
  );
}

/** On the results screen: what this run completed. */
export function ContractsCompleted({ ids, xp, allDone, day }: { ids: string[]; xp: number; allDone: boolean; day: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  if (!ids.length) return null;
  return (
    <View style={styles.done} testID="contracts-completed">
      <Txt variant="mono" weight={700} size={10} color={colors.onSurfaceTertiary} letterSpacing={1.5}>
        CONTRACT{ids.length > 1 ? "S" : ""} COMPLETE · +{xp} XP
      </Txt>
      {ids.map((id) => {
        const def = contractDef(id);
        const c = contractsFor(day).find((x) => x.id === id);
        if (!def) return null;
        return (
          <View key={id} style={styles.row}>
            <Icon name="check-circle" size={18} color={colors.success} />
            <Txt variant="mono" weight={700} size={12} color={colors.onSurface} style={{ flex: 1 }}>
              {def.text(c?.target ?? def.targets[0])}
            </Txt>
          </View>
        );
      })}
      {allDone && (
        <Txt variant="display" weight={700} size={13} uppercase color={colors.success} letterSpacing={1}>
          ALL THREE DONE TODAY · BONUS +{ALL_CONTRACTS_XP} XP
        </Txt>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.surfaceTertiary, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2 },
  done: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.success,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
}));
