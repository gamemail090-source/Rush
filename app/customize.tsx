import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon } from "@/src/components/Icon";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Panel } from "@/src/components/Panel";
import { TierBadge } from "@/src/components/TierBadge";
import { usePlayer } from "@/src/state/player";
import { TIER_LIST, tierIndex } from "@/src/game/scoring";
import { Access, canUse, DESKS, PHOSPHORS } from "@/src/cosmetics";
import { useRouter } from "expo-router";
import { haptic } from "@/src/haptics";

// Ranked rewards: each tier you reach in Ranked unlocks a desk finish and a CRT colour.
export default function Customize() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { progress, cosmetics, setCosmetics, settings, supporter, boosts } = usePlayer();
  const tier = tierIndex(progress.best.ranked ?? 0);
  const loaner = boosts.loanerUntil > Date.now();
  const access: Access = { tier, supporter, loaner };

  const lockLabel = (item: { tier: number; supporter?: boolean }) =>
    item.supporter ? "SUPPORTER PACK" : item.tier < 0 ? "" : `REACH ${TIER_LIST[item.tier].name}`;
  // Locked Supporter items open the Supporter screen; locked Ranked items do nothing.
  const pick = (item: { supporter?: boolean }, open: boolean, apply: () => void) => {
    if (!open) {
      if (item.supporter) router.push("/supporter");
      return;
    }
    haptic("select", settings.haptics);
    apply();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader title="CUSTOMISE" subtitle="EARNED IN RANKED" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }}>
        <View style={styles.rankCard}>
          <TierBadge index={tier} size="lg" />
          <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceTertiary} style={{ marginTop: spacing.sm }}>
            Your rank comes from your best Ranked run. Each tier unlocks a new desk and CRT colour.
            {loaner ? " Loaner Desk active: every Ranked finish is yours to try today." : ""}
          </Txt>
        </View>

        <Panel title="DESK FINISH" icon="desk">
          <View style={styles.grid}>
            {DESKS.map((d) => {
              const open = canUse(d, access);
              const on = cosmetics.desk === d.id;
              return (
                <Pressable
                  key={d.id}
                  testID={`desk-${d.id}`}
                  disabled={!open && !d.supporter}
                  onPress={() => pick(d, open, () => setCosmetics({ desk: d.id }))}
                  style={[styles.option, on && styles.optionOn, !open && styles.locked]}
                >
                  <View style={[styles.swatch, { backgroundColor: d.swatch }]} />
                  <Txt variant="display" weight={700} size={12} uppercase color={colors.onSurface} letterSpacing={1}>
                    {d.label}
                  </Txt>
                  {!open && (
                    <View style={styles.lockRow}>
                      <Icon name="lock" size={11} color={colors.onSurfaceTertiary} />
                      <Txt variant="mono" weight={700} size={9} color={colors.onSurfaceTertiary}>{lockLabel(d)}</Txt>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </Panel>

        <Panel title="CRT PHOSPHOR" icon="monitor">
          <View style={styles.grid}>
            {PHOSPHORS.map((p) => {
              const open = canUse(p, access);
              const on = cosmetics.phosphor === p.id;
              return (
                <Pressable
                  key={p.id}
                  testID={`phosphor-${p.id}`}
                  disabled={!open && !p.supporter}
                  onPress={() => pick(p, open, () => setCosmetics({ phosphor: p.id }))}
                  style={[styles.option, on && styles.optionOn, !open && styles.locked]}
                >
                  <View style={[styles.screenSwatch]}>
                    <Txt variant="mono" weight={700} size={13} color={p.swatch}>
                      90s
                    </Txt>
                  </View>
                  <Txt variant="display" weight={700} size={12} uppercase color={colors.onSurface} letterSpacing={1}>
                    {p.label}
                  </Txt>
                  {!open && (
                    <View style={styles.lockRow}>
                      <Icon name="lock" size={11} color={colors.onSurfaceTertiary} />
                      <Txt variant="mono" weight={700} size={9} color={colors.onSurfaceTertiary}>{lockLabel(p)}</Txt>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </Panel>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  rankCard: {
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderTopColor: colors.bevelLight,
    borderLeftColor: colors.bevelLight,
    borderRightColor: colors.bevelDark,
    borderBottomColor: colors.bevelDark,
    borderRadius: radius.sm,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  option: {
    width: "48%",
    gap: 6,
    padding: spacing.sm,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  optionOn: { borderColor: colors.brand },
  locked: { opacity: 0.5 },
  swatch: { height: 34, borderRadius: 2, borderWidth: 1, borderColor: colors.borderStrong },
  screenSwatch: {
    height: 34,
    borderRadius: 4,
    backgroundColor: colors.screen,
    borderWidth: 2,
    borderColor: colors.screenEdge,
    alignItems: "center",
    justifyContent: "center",
  },
  lockRow: { flexDirection: "row", alignItems: "center", gap: 4 },
}));
