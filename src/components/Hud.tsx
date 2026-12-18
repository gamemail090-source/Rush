import React from "react";
import { Pressable, View } from "react-native";
import { makeStyles, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon } from "./Icon";

interface Props {
  caseLabel: string; // "03/10" or "CROSSER #12"
  scoreLabel?: string; // "SCORE" or "PROCESSED"
  score: number;
  streak: number;
  multiplier: number;
  timed: boolean;
  timeLeft: number;
  timeLimit: number;
  strikes: number;
  maxStrikes: number;
  onRules: () => void;
  onQuit: () => void;
  best?: number; // 0.5: the personal best to chase (shown beside the score)
  compact?: boolean; // 0.5.1: timed runs: one row, so the papers fit on screen
}

export function Hud({
  caseLabel,
  scoreLabel = "SCORE",
  score,
  streak,
  multiplier,
  timed,
  timeLeft,
  timeLimit,
  strikes,
  maxStrikes,
  onRules,
  onQuit,
  best,
  compact,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const pct = timeLimit > 0 ? Math.max(0, Math.min(1, timeLeft / timeLimit)) : 1;
  const low = timed && timeLeft <= Math.min(10, Math.max(3, timeLimit * 0.15));
  const barColor = low ? colors.screenBad : pct > 0.4 ? colors.screenGood : colors.screenAccent;

  const quitBtn = (
    <Pressable testID="hud-quit" onPress={onQuit} style={styles.iconBtn} hitSlop={6}>
      <Icon name="close" size={18} color={colors.screenDim} />
    </Pressable>
  );
  const rulesBtn = (
    <Pressable testID="hud-rules" onPress={onRules} style={styles.iconBtn} hitSlop={6}>
      <Icon name="file-document-outline" size={18} color={colors.screenAccent} />
    </Pressable>
  );
  const strikeIcons = maxStrikes > 0 && (
    <View style={styles.strikes} testID="hud-strikes">
      {Array.from({ length: maxStrikes }).map((_, i) => (
        <Icon key={i} name={i < strikes ? "close-octagon" : "octagon-outline"} size={15} color={i < strikes ? colors.screenBad : colors.screenDim} />
      ))}
    </View>
  );

  if (compact) {
    return (
      <View style={[styles.wrap, styles.wrapCompact]}>
        <View style={styles.compactRow}>
          {quitBtn}
          <View style={styles.stat}>
            <Txt variant="display" weight={600} size={9} uppercase color={colors.screenDim} letterSpacing={1}>
              {scoreLabel}
            </Txt>
            <View style={styles.streakRow}>
              <Txt variant="poster" weight={700} size={20} color={best && score > best ? colors.screenGood : colors.screenText} testID="hud-score">
                {score}
              </Txt>
              {!!best && best > 0 && (
                <Txt variant="mono" weight={700} size={10} color={score > best ? colors.screenGood : colors.screenDim} testID="hud-best">
                  {score > best ? "NEW BEST" : `/ ${best}`}
                </Txt>
              )}
            </View>
          </View>
          <View style={styles.stat}>
            <Txt variant="display" weight={600} size={9} uppercase color={colors.screenDim} letterSpacing={1}>
              STREAK
            </Txt>
            <View style={styles.streakRow}>
              <Icon name="fire" size={14} color={streak > 0 ? colors.screenAccent : colors.screenDim} />
              <Txt variant="poster" weight={700} size={20} color={streak > 0 ? colors.screenAccent : colors.screenText} testID="hud-streak">
                {streak}
              </Txt>
              {multiplier > 1 && (
                <Txt variant="mono" weight={700} size={11} color={colors.screenGood}>
                  ×{multiplier.toFixed(multiplier % 1 ? 1 : 0)}
                </Txt>
              )}
            </View>
          </View>
          {strikeIcons}
          <View style={[styles.stat, { alignItems: "flex-end" }]}>
            <Txt variant="display" weight={600} size={9} uppercase color={colors.screenDim} letterSpacing={1}>
              TIME
            </Txt>
            <Txt variant="poster" weight={700} size={20} color={low ? colors.screenBad : colors.screenText} testID="hud-time">
              {`${Math.ceil(Math.max(0, timeLeft))}s`}
            </Txt>
          </View>
          {rulesBtn}
        </View>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pct * 100}%`, backgroundColor: barColor }]} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        {quitBtn}

        <View style={styles.center}>
          <Txt variant="mono" weight={700} size={13} color={colors.screenAccent}>
            {caseLabel}
          </Txt>
        </View>

        <View style={styles.rightGroup}>
          {strikeIcons}
          {rulesBtn}
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Txt variant="display" weight={600} size={10} uppercase color={colors.screenDim} letterSpacing={1}>
            {scoreLabel}
          </Txt>
          <View style={styles.streakRow}>
            <Txt variant="poster" weight={700} size={20} color={best && score > best ? colors.screenGood : colors.screenText} testID="hud-score">
              {score}
            </Txt>
            {!!best && best > 0 && (
              <Txt variant="mono" weight={700} size={10} color={score > best ? colors.screenGood : colors.screenDim} testID="hud-best">
                {score > best ? "NEW BEST" : `/ BEST ${best}`}
              </Txt>
            )}
          </View>
        </View>
        <View style={styles.stat}>
          <Txt variant="display" weight={600} size={10} uppercase color={colors.screenDim} letterSpacing={1}>
            STREAK
          </Txt>
          <View style={styles.streakRow}>
            <Icon name="fire" size={15} color={streak > 0 ? colors.screenAccent : colors.screenDim} />
            <Txt variant="poster" weight={700} size={20} color={streak > 0 ? colors.screenAccent : colors.screenText} testID="hud-streak">
              {streak}
            </Txt>
            {multiplier > 1 && (
              <Txt variant="mono" weight={700} size={12} color={colors.screenGood}>
                ×{multiplier.toFixed(1)}
              </Txt>
            )}
          </View>
        </View>
        <View style={[styles.stat, { alignItems: "flex-end" }]}>
          <Txt variant="display" weight={600} size={10} uppercase color={colors.screenDim} letterSpacing={1}>
            {timed ? "TIME" : "CLOCK"}
          </Txt>
          <Txt variant="poster" weight={700} size={20} color={low ? colors.screenBad : colors.screenText} testID="hud-time">
            {timed ? `${Math.ceil(Math.max(0, timeLeft))}s` : "OFF"}
          </Txt>
        </View>
      </View>

      {timed && (
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pct * 100}%`, backgroundColor: barColor }]} />
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: {
    backgroundColor: colors.screen,
    borderWidth: 2,
    borderColor: colors.brass, // 1.0: brass-rimmed plate on the desk
    borderRadius: 6,
    padding: spacing.md,
    gap: spacing.sm,
  },
  wrapCompact: { paddingVertical: 6, paddingHorizontal: spacing.sm, gap: 5 },
  compactRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  center: { flex: 1, alignItems: "center" },
  rightGroup: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  iconBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    backgroundColor: colors.screenWell,
  },
  strikes: { flexDirection: "row", gap: 3 },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  stat: { gap: 1 },
  streakRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  barTrack: {
    height: 6,
    backgroundColor: colors.screenWell,
    borderRadius: 3,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 3,
  },
}));
