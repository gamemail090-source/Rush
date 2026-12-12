import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Panel } from "@/src/components/Panel";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { usePlayer } from "@/src/state/player";
import { DEFAULT_SHIFT_RULES, ShiftRules } from "@/src/game/types";
import { haptic } from "@/src/haptics";

// SHIFT: build your own rule book. Saved on the device; values (dates, names,
// nations) are fresh every shift. Practice for Ranked, or play it easy.
const PRESETS: { label: string; rules: ShiftRules }[] = [
  {
    label: "EASY",
    rules: { cases: 10, timer: 0, denied: 1, watch: 1, embargo: 1, idFormat: false, age: false, crate: false, flags: false, issueDate: false, uv: false, specials: false },
  },
  { label: "STANDARD", rules: DEFAULT_SHIFT_RULES },
  {
    label: "RANKED-LIKE",
    rules: { cases: 20, timer: 15, denied: 4, watch: 2, embargo: 3, idFormat: true, age: true, crate: true, flags: true, issueDate: true, uv: true, specials: true },
  },
];

const TIMERS = [0, 30, 25, 20, 15, 10];

export default function ShiftSetup() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { shiftRules: r, setShiftRules, settings } = usePlayer();

  const set = (patch: Partial<ShiftRules>) => {
    haptic("select", settings.haptics);
    setShiftRules({ ...r, ...patch });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader title="SHIFT RULES" subtitle="WRITE YOUR OWN RULE BOOK" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }}>
        <View style={styles.presetRow}>
          {PRESETS.map((p) => (
            <Pressable key={p.label} testID={`preset-${p.label}`} onPress={() => set(p.rules)} style={styles.preset}>
              <Txt variant="display" weight={700} size={13} uppercase color={colors.onSurface} letterSpacing={1}>
                {p.label}
              </Txt>
            </Pressable>
          ))}
        </View>

        <Panel title="SHIFT" icon="clipboard-text-outline">
          <Choice label="CASES" options={[10, 20]} value={r.cases} onPick={(v) => set({ cases: v })} />
          <Choice label="TIME PER CASE" options={TIMERS} value={r.timer} fmt={(v) => (v === 0 ? "OFF" : `${v}s`)} onPick={(v) => set({ timer: v })} />
        </Panel>

        <Panel title="LISTS" icon="format-list-bulleted">
          <Choice label="DENIED NATIONS" options={[0, 1, 2, 3, 4, 5]} value={r.denied} onPick={(v) => set({ denied: v })} />
          <Choice label="WATCH-LIST NAMES" options={[0, 1, 2]} value={r.watch} onPick={(v) => set({ watch: v })} />
          <Choice label="EMBARGOED DISTRICTS" options={[0, 1, 2, 3]} value={r.embargo} onPick={(v) => set({ embargo: v })} />
        </Panel>

        <Panel title="CHECKS" icon="magnify-scan">
          <Toggle icon="numeric" label="PASSPORT No. FORMAT" value={r.idFormat} onToggle={() => set({ idFormat: !r.idFormat })} />
          <Toggle icon="cake-variant-outline" label="MINIMUM AGE" value={r.age} onToggle={() => set({ age: !r.age })} />
          <Toggle icon="package-variant" label="PER-CRATE WEIGHT" value={r.crate} onToggle={() => set({ crate: !r.crate })} />
          <Toggle icon="flag-outline" label="FLAG MUST MATCH NATION" value={r.flags} onToggle={() => set({ flags: !r.flags })} />
          <Toggle icon="calendar-alert" label="OLDEST ISSUE DATE" value={r.issueDate} onToggle={() => set({ issueDate: !r.issueDate })} />
          <Toggle icon="lightbulb-on-outline" label="UV SEAL CHECKS" value={!!r.uv} onToggle={() => set({ uv: !r.uv })} />
          <Toggle icon="account-search-outline" label="WANTED, IMPOSTORS, BRIBES, THE FORGER" value={r.specials !== false} onToggle={() => set({ specials: r.specials === false })} />
        </Panel>

        <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceTertiary} style={{ lineHeight: 16 }}>
          Expired papers, anything marked NONE / MISSING / PENDING, contraband, escapees and forgeries always apply.
          Shift scores stay on this device and don't affect your rank.
        </Txt>

        <PrimaryButton testID="start-shift" label="START SHIFT" icon="stamper" size="lg" onPress={() => router.replace("/game?mode=shift")} />
      </ScrollView>
    </View>
  );
}

function Choice({
  label,
  options,
  value,
  onPick,
  fmt = (v) => `${v}`,
}: {
  label: string;
  options: number[];
  value: number;
  onPick: (v: number) => void;
  fmt?: (v: number) => string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.choice}>
      <Txt variant="display" weight={600} size={12} uppercase color={colors.onSurfaceSecondary} letterSpacing={1}>
        {label}
      </Txt>
      <View style={styles.chips}>
        {options.map((o) => {
          const on = o === value;
          return (
            <Pressable key={o} onPress={() => onPick(o)} style={[styles.chip, on && styles.chipOn]}>
              <Txt variant="mono" weight={700} size={12} color={on ? colors.onBrand : colors.onSurface}>
                {fmt(o)}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Toggle({ icon, label, value, onToggle }: { icon: MdiName; label: string; value: boolean; onToggle: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable onPress={onToggle} style={styles.toggle}>
      <Icon name={icon} size={18} color={colors.onSurfaceSecondary} />
      <Txt variant="display" weight={600} size={13} uppercase color={colors.onSurface} letterSpacing={1} style={{ flex: 1 }}>
        {label}
      </Txt>
      <View style={[styles.switch, value && styles.switchOn]}>
        <Txt variant="mono" weight={700} size={10} color={value ? colors.onBrand : colors.onSurfaceTertiary}>
          {value ? "ON" : "OFF"}
        </Txt>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  presetRow: { flexDirection: "row", gap: spacing.sm },
  preset: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderTopColor: colors.bevelLight,
    borderLeftColor: colors.bevelLight,
    borderRightColor: colors.bevelDark,
    borderBottomColor: colors.bevelDark,
    borderRadius: radius.sm,
  },
  choice: { gap: spacing.xs, paddingVertical: spacing.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  chip: {
    minWidth: 42,
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  chipOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  toggle: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  switch: {
    width: 46,
    alignItems: "center",
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceTertiary,
  },
  switchOn: { backgroundColor: colors.success, borderColor: colors.success },
}));
