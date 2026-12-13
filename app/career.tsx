// The First Month: a calendar of 30 shifts. Each day teaches something new;
// one star opens the next day. Tap a day to read its memo and start.
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon } from "@/src/components/Icon";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { usePlayer } from "@/src/state/player";
import { CAREER_DAYS, careerMonth, careerNext, careerUnlocked, MONTH_LENGTH } from "@/src/game/career";
import { haptic } from "@/src/haptics";

export default function Career() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { progress, settings } = usePlayer();
  const stars = progress.career;
  const next = careerNext(stars);
  const [picked, setPicked] = useState<number>(next);
  // 0.7: two months. The calendar shows one at a time.
  const [month, setMonth] = useState<number>(careerMonth(next).index);
  const first = month * MONTH_LENGTH + 1;
  const monthStars = stars.slice(first - 1, first - 1 + MONTH_LENGTH);
  const total = monthStars.reduce((t, s) => t + (s || 0), 0);
  const done = monthStars.length === MONTH_LENGTH && monthStars.every((s) => s > 0);
  const day = CAREER_DAYS[picked - 1];
  const open = careerUnlocked(stars, picked);

  const weeks = useMemo(() => {
    const rows: number[][] = [];
    for (let i = 0; i < MONTH_LENGTH; i += 6) rows.push(Array.from({ length: 6 }, (_, k) => first + i + k).filter((d) => d < first + MONTH_LENGTH));
    return rows;
  }, [first]);

  const pickMonth = (m: number) => {
    haptic("light", settings.haptics);
    setMonth(m);
    const start = m * MONTH_LENGTH + 1;
    setPicked(careerMonth(next).index === m ? next : start);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader title={month === 0 ? "THE FIRST MONTH" : "THE SECOND MONTH"} subtitle={`${total} / ${MONTH_LENGTH * 3} STARS`} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }}>
        <View style={styles.monthTabs}>
          {["FIRST MONTH · MARCH", "SECOND MONTH · APRIL"].map((label, m) => (
            <Pressable key={m} testID={`career-month-${m + 1}`} onPress={() => pickMonth(m)} style={[styles.monthTab, month === m && styles.monthTabOn]}>
              <Txt variant="display" weight={700} size={11} uppercase color={month === m ? colors.onBrand : colors.onSurfaceSecondary} letterSpacing={1}>
                {label}
              </Txt>
            </Pressable>
          ))}
        </View>
        {done && (
          <View style={styles.certificate} testID="career-certificate">
            <Icon name="certificate-outline" size={30} color={colors.brand} />
            <View style={{ flex: 1 }}>
              <Txt variant="display" weight={700} size={16} uppercase color={colors.onSurfaceInverse} letterSpacing={1.5}>
                {month === 0 ? "FULL INSPECTOR" : "SENIOR INSPECTOR"}
              </Txt>
              <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceInverse}>
                {month === 0 ? "The Ministry confirms your appointment. The Second Month is open." : "The Ferryman is behind bars, and the Ministry has noticed."} Go back for three stars on every day.
              </Txt>
            </View>
          </View>
        )}

        <View style={styles.calendar} testID="career-calendar">
          {weeks.map((row, r) => (
            <View key={r} style={styles.week}>
              {row.map((d) => {
                const s = stars[d - 1] ?? 0;
                const unlocked = careerUnlocked(stars, d);
                const sel = d === picked;
                return (
                  <Pressable
                    key={d}
                    testID={`career-day-${d}`}
                    onPress={() => {
                      haptic("light", settings.haptics);
                      setPicked(d);
                    }}
                    style={[styles.cell, !unlocked && styles.cellLocked, sel && { borderColor: colors.brand, borderWidth: 2 }]}
                  >
                    <Txt variant="mono" weight={700} size={14} color={unlocked ? colors.onSurface : colors.onSurfaceTertiary}>
                      {d - first + 1}
                    </Txt>
                    {unlocked ? (
                      <View style={styles.starRow}>
                        {[0, 1, 2].map((k) => (
                          <Icon key={k} name={k < s ? "star" : "star-outline"} size={9} color={k < s ? colors.amber : colors.onSurfaceTertiary} />
                        ))}
                      </View>
                    ) : (
                      <Icon name="lock-outline" size={11} color={colors.onSurfaceTertiary} />
                    )}
                    {(CAREER_DAYS[d - 1].forgers > 0 || CAREER_DAYS[d - 1].ferryman) && <View style={styles.bossDot} />}
                    {CAREER_DAYS[d - 1].ring > 0 && <View style={styles.ringDot} />}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <Animated.View key={picked} entering={FadeIn.duration(160)} style={styles.memo} testID="career-day-card">
          <Txt variant="mono" weight={700} size={10} color={colors.onSurfaceTertiary} letterSpacing={1.5}>
            {careerMonth(day.day).name} · DAY {careerMonth(day.day).day} · {day.title}
          </Txt>
          <Txt variant="display" weight={700} size={17} uppercase color={colors.onSurfaceInverse} letterSpacing={1}>
            {day.memo[0]}
          </Txt>
          {day.memo.slice(1).map((l, i) => (
            <Txt key={i} variant="mono" weight={400} size={12} color={colors.onSurfaceInverse} style={{ lineHeight: 18 }}>
              {l}
            </Txt>
          ))}
          <Txt variant="mono" weight={500} size={10} color={colors.onSurfaceInverse} style={{ opacity: 0.7, marginTop: 4 }}>
            {day.cases} CROSSERS · {day.timer > 0 ? `${day.timer} S EACH` : "NO CLOCK"}
            {day.forgers > 0 ? " · THE FORGER" : ""}
            {day.ring > 0 ? " · RIVER MARK" : ""}
            {day.ferryman ? " · THE FERRYMAN" : ""}
          </Txt>
        </Animated.View>

        {open ? (
          <PrimaryButton
            testID="career-start"
            label={(stars[picked - 1] ?? 0) > 0 ? `REPLAY DAY ${careerMonth(picked).day}` : `START DAY ${careerMonth(picked).day}`}
            icon="stamper"
            size="lg"
            onPress={() => router.push(`/game?mode=career&day=${picked}`)}
          />
        ) : (
          <View style={styles.lockedNote}>
            <Icon name="lock-outline" size={16} color={colors.onSurfaceTertiary} />
            <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceTertiary} style={{ flex: 1 }}>
              {picked === MONTH_LENGTH + 1 ? "Finish the First Month (a star on day 30) to open the Second Month." : `Earn a star on day ${careerMonth(picked - 1).day} to open this shift.`}
            </Txt>
          </View>
        )}

        <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} style={{ textAlign: "center", lineHeight: 15 }}>
          ★ 70% correct · ★★ 85% · ★★★ no mistakes. Every inspector gets the same shifts.
        </Txt>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  monthTabs: { flexDirection: "row", gap: spacing.sm },
  monthTab: { flex: 1, alignItems: "center", paddingVertical: spacing.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
  monthTabOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  ringDot: { position: "absolute", top: 4, left: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: "#2C5F7C" },
  calendar: {
    gap: 6,
    padding: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderTopColor: colors.bevelLight,
    borderLeftColor: colors.bevelLight,
    borderRightColor: colors.bevelDark,
    borderBottomColor: colors.bevelDark,
    borderRadius: radius.sm,
  },
  week: { flexDirection: "row", gap: 6 },
  cell: {
    flex: 1,
    aspectRatio: 0.9,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    backgroundColor: colors.surfaceInverse,
    borderWidth: 1,
    borderColor: colors.paperLine,
    borderRadius: radius.sm,
  },
  cellLocked: { backgroundColor: colors.surfaceTertiary, borderColor: colors.border },
  starRow: { flexDirection: "row", gap: 1 },
  bossDot: { ...({ position: "absolute" } as const), top: 4, right: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.paperStamp },
  memo: {
    gap: 4,
    padding: spacing.md,
    backgroundColor: colors.surfaceInverse,
    borderWidth: 1,
    borderColor: colors.paperLine,
    borderRadius: radius.sm,
  },
  certificate: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surfaceInverse,
    borderWidth: 2,
    borderColor: colors.brand,
    borderRadius: radius.sm,
  },
  lockedNote: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md },
}));
