import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon } from "@/src/components/Icon";
import { PaperDoc } from "@/src/components/PaperDoc";
import { Stamp } from "@/src/components/Stamp";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { trainingCases } from "@/src/game/generator";
import { Decision } from "@/src/game/types";
import { judge } from "@/src/game/scoring";
import { usePlayer } from "@/src/state/player";
import { haptic } from "@/src/haptics";
import { playSfx } from "@/src/sound";

type Step = "intro" | "bulletin" | "case0" | "case1" | "case2";
const STEPS: Step[] = ["intro", "bulletin", "case0", "case1", "case2"];
const CASE_INDEX: Record<string, number> = { case0: 0, case1: 1, case2: 2 };

const COACH: Record<string, string> = {
  case0: "This traveller from KORVENIA has a valid, unexpired passport. No rule is broken — stamp CLEAR.",
  case1: "ZALOVIA is banned today — a paperwork fault. Tap the NATION field, then stamp HOLD (do NOT detain for paperwork).",
  case2: "VOLKOV is on the detain watch-list — an obvious crime. Flag the NAME and stamp DETAIN for the biggest reward (HOLD still counts, for fewer points).",
};

export default function Training() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { markTrainingDone, settings } = usePlayer();

  const { bulletin, cases } = useMemo(() => trainingCases(), []);
  const [stepIdx, setStepIdx] = useState(0);
  const [flagged, setFlagged] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<null | { ok: boolean; msg: string; reveal?: string | null }>(null);

  const step = STEPS[stepIdx];

  const advance = () => {
    setFlagged(null);
    setVerdict(null);
    if (stepIdx >= STEPS.length - 1) {
      markTrainingDone();
      router.replace("/home");
      return;
    }
    setStepIdx((i) => i + 1);
  };

  const finish = () => {
    markTrainingDone();
    router.replace("/home");
  };

  const onFlag = (key: string) => {
    if (verdict) return;
    setFlagged((prev) => (prev === key ? null : key));
    playSfx("tap", settings.sound);
    haptic("medium", settings.haptics);
  };

  const onStamp = (decision: Decision, caseIdx: number) => {
    if (verdict) return;
    const gc = cases[caseIdx];
    const outcome = judge(gc.severity, decision);
    playSfx("stamp", settings.sound);
    if (outcome === "correct") {
      const flaggedRight = gc.issueFieldKey && flagged === gc.issueFieldKey;
      const extra = gc.issueFieldKey && !flaggedRight ? " Tip: flag the exact field for a citation bonus." : "";
      setVerdict({ ok: true, msg: `Correct call.${extra}` });
      playSfx("correct", settings.sound);
      haptic("success", settings.haptics);
    } else if (outcome === "partial") {
      setVerdict({ ok: true, msg: "A HOLD works, but DETAIN was the stronger call here for more points." });
      playSfx("correct", settings.sound);
      haptic("success", settings.haptics);
    } else {
      const msg =
        outcome === "wrongful"
          ? "Too far — never DETAIN for paperwork. HOLD was correct. Try again."
          : caseIdx === 0
            ? "Nothing breaks a rule — CLEAR this traveller. Try again."
            : caseIdx === 1
              ? "ZALOVIA is banned — this must be HOLD. Try again."
              : "A watch-listed criminal must be stopped — DETAIN (or HOLD). Try again.";
      setVerdict({ ok: false, msg, reveal: gc.issueFieldKey });
      playSfx("wrong", settings.sound);
      haptic("error", settings.haptics);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader
        title="TRAINING"
        subtitle="INDUCTION · DESK 7"
        right={<Txt variant="mono" weight={700} size={11} color={colors.onSurfaceTertiary}>{stepIdx + 1}/{STEPS.length}</Txt>}
        onBack={finish}
      />

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }} showsVerticalScrollIndicator={false}>
        {step === "intro" && (
          <Animated.View entering={FadeIn} style={styles.card}>
            <Icon name="shield-account" size={40} color={colors.brand} />
            <Txt variant="display" weight={700} size={22} uppercase color={colors.onSurface} letterSpacing={1}>
              WELCOME, INSPECTOR
            </Txt>
            <Txt variant="mono" weight={400} size={13} color={colors.onSurfaceSecondary} style={{ lineHeight: 20, textAlign: "center" }}>
              Compare each document to the day's rules, then stamp one of three verdicts: CLEAR valid cases, HOLD
              paperwork faults, and DETAIN obvious crimes. Detaining a criminal scores big — detaining the innocent is
              heavily penalised.
            </Txt>
            <PrimaryButton testID="training-next" label="BEGIN INDUCTION" icon="arrow-right-bold" size="lg" onPress={advance} style={{ alignSelf: "stretch" }} />
          </Animated.View>
        )}

        {step === "bulletin" && (
          <Animated.View entering={FadeIn} style={{ gap: spacing.lg }}>
            <Coach text="Read the RULE BULLETIN. Today ZALOVIA is banned and VOLKOV is on the watch-list. Every verdict is judged against these rules." />
            <View style={styles.bulletin}>
              <Txt variant="display" weight={700} size={14} uppercase color={colors.brand} letterSpacing={2}>
                BULLETIN · {bulletin.dateLabel}
              </Txt>
              {bulletin.passport.map((r, i) => (
                <View key={i} style={styles.ruleLine}>
                  <Txt variant="mono" weight={700} size={12} color={colors.brand}>{String(i + 1).padStart(2, "0")}</Txt>
                  <Txt variant="mono" weight={400} size={12} color={colors.onSurface} style={{ flex: 1, lineHeight: 18 }}>{r}</Txt>
                </View>
              ))}
            </View>
            <PrimaryButton testID="training-next" label="FIRST CASE" icon="arrow-right-bold" size="lg" onPress={advance} />
          </Animated.View>
        )}

        {(step === "case0" || step === "case1" || step === "case2") && (
          <Animated.View key={step} entering={FadeInDown} style={{ gap: spacing.md }}>
            <Coach text={COACH[step]} />
            <PaperDoc
              gameCase={cases[CASE_INDEX[step]]}
              flaggedKey={flagged}
              onFlag={onFlag}
              colorblind={settings.colorblind}
              revealKey={verdict && !verdict.ok ? verdict.reveal ?? null : null}
            />

            {verdict && (
              <Animated.View entering={FadeIn} style={[styles.verdict, { borderColor: verdict.ok ? colors.success : colors.error }]}>
                <Icon name={verdict.ok ? "check-decagram" : "alert"} size={18} color={verdict.ok ? colors.success : colors.error} />
                <Txt variant="mono" weight={400} size={12} color={colors.onSurface} style={{ flex: 1, lineHeight: 18 }}>
                  {verdict.msg}
                </Txt>
              </Animated.View>
            )}

            {verdict?.ok ? (
              <PrimaryButton
                testID="training-next"
                label={step === "case2" ? "FINISH TRAINING" : "NEXT CASE"}
                icon={step === "case2" ? "flag-checkered" : "arrow-right-bold"}
                size="lg"
                onPress={advance}
              />
            ) : (
              <View style={styles.stampsRow}>
                <Stamp kind="clear" testID="training-clear" onPress={() => onStamp("clear", CASE_INDEX[step])} />
                <Stamp kind="hold" testID="training-hold" onPress={() => onStamp("hold", CASE_INDEX[step])} />
                <Stamp kind="detain" testID="training-detain" onPress={() => onStamp("detain", CASE_INDEX[step])} />
              </View>
            )}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

function Coach({ text }: { text: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.coach}>
      <Icon name="account-tie-voice" size={18} color={colors.brand} />
      <Txt variant="mono" weight={400} size={12} color={colors.onSurfaceSecondary} style={{ flex: 1, lineHeight: 19 }}>
        {text}
      </Txt>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  card: {
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.xl,
  },
  coach: {
    flexDirection: "row",
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.brand,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  bulletin: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  ruleLine: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  verdict: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "flex-start",
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
    backgroundColor: colors.surfaceSecondary,
  },
  stampsRow: { flexDirection: "row", gap: spacing.sm },
}));
