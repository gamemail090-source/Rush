// 1.0 home: the Daily Rush as a red Ministry poster, with today's date, the
// medal line, this weekend's event, and the week strip: every 7th day of a
// streak pays double XP.
import React from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { DAILY_MEDALS, medalFor, Medal, streakWeek, STREAK_BONUS_EVERY } from "@/src/game/daily";
import { WEEKEND_EVENTS } from "@/src/game/generator";
import type { WeekendEventId } from "@/src/game/types";
import { boothDate } from "@/src/game/data";

interface Props {
  today: string; // "2026-12-17"
  best: number;
  todayScore: number | null; // today's Daily, if played
  lastDailyDay: string | null;
  streak: number;
  event: WeekendEventId | null;
  onPress: () => void;
}

export function DailyPoster({ today, best, todayScore, lastDailyDay, streak, event, onPress }: Props) {
  const { colors } = useTheme();
  const wk = streakWeek(lastDailyDay, streak, today);
  const [y, m, d] = today.split("-").map(Number);
  const date = boothDate({ d, m, y }).long.toUpperCase();
  const gold = DAILY_MEDALS[DAILY_MEDALS.length - 1];
  const medal: Medal | null = todayScore !== null ? medalFor(todayScore) : null;
  const cream = colors.posterCream;

  // the whole streak counts (a 9-day streak is "9-day streak", with day 14 next to pay double)
  const nextBonus = Math.ceil((wk.live + (wk.playedToday ? 0 : 1)) / STREAK_BONUS_EVERY) * STREAK_BONUS_EVERY;
  const line = wk.playedToday
    ? wk.filled === STREAK_BONUS_EVERY
      ? `Day ${wk.live} done. Double XP paid.`
      : `${wk.live}-day streak. Back tomorrow.`
    : wk.todayIsBonus
      ? `Day ${wk.live + 1} today. This Daily pays double XP.`
      : wk.live > 0
        ? `${wk.live}-day streak. Day ${nextBonus} pays double XP.`
        : "Play 7 days in a row: day 7 pays double XP."

  return (
    <Pressable testID="mode-daily" onPress={onPress} accessibilityRole="button" accessibilityLabel={`Daily Rush. ${line}`}>
      <View style={{ backgroundColor: colors.posterRed, padding: 16, paddingBottom: 14, transform: [{ rotate: "-1deg" }], overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.5, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
        {/* the poster's black diagonal band */}
        <View pointerEvents="none" style={{ position: "absolute", left: -60, right: -60, top: 98, height: 54, backgroundColor: colors.posterInk, opacity: 0.88, transform: [{ rotate: "-12deg" }] }} />
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Txt variant="type" weight={700} size={11} color={cream}>{date}</Txt>
          <Txt variant="type" weight={700} size={11} color={cream}>GOLD AT {gold.min}</Txt>
        </View>
        <Txt variant="poster" weight={700} size={46} color={cream} letterSpacing={1} style={{ lineHeight: 50, marginTop: 4 }}>
          DAILY{"\n"}RUSH
        </Txt>
        <Txt variant="poster" weight={500} size={12} color={cream} letterSpacing={3}>
          THE NATION IS WATCHING
        </Txt>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
          {event && (
            <View testID="weekend-tag" style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: cream, paddingHorizontal: 7, paddingVertical: 3 }}>
              <Icon name={WEEKEND_EVENTS[event].icon as MdiName} size={11} color="#7E231C" />
              <Txt variant="type" weight={700} size={11} color="#7E231C">WEEKEND · {WEEKEND_EVENTS[event].name}</Txt>
            </View>
          )}
          {(todayScore !== null || wk.live > 0) && (
            <View testID="daily-status" style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: cream, paddingHorizontal: 7, paddingVertical: 3 }}>
              {todayScore !== null ? (
                <>
                  <Icon name={(medal ? medal.icon : "medal-outline") as MdiName} size={11} color={medal ? medal.color : "#7E231C"} />
                  <Txt variant="type" weight={700} size={11} color="#7E231C">{medal ? `${medal.label} TODAY · ${todayScore}` : `PLAYED TODAY · ${todayScore}`}</Txt>
                </>
              ) : (
                <>
                  <Icon name="fire" size={11} color="#7E231C" />
                  <Txt variant="type" weight={700} size={11} color="#7E231C">{wk.live}-DAY STREAK</Txt>
                </>
              )}
            </View>
          )}
        </View>

        {/* the week strip */}
        <View testID="streak-week" style={{ flexDirection: "row", gap: 5, marginTop: 12 }}>
          {Array.from({ length: STREAK_BONUS_EVERY }, (_, i) => {
            const done = i < wk.filled;
            const isToday = !wk.playedToday && i === wk.filled;
            const bonus = i === STREAK_BONUS_EVERY - 1;
            return (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: 34,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: done ? cream : "rgba(239,231,211,0.14)",
                  borderWidth: isToday ? 2 : 0,
                  borderColor: cream,
                }}
              >
                <Txt variant="type" weight={700} size={10} color={done ? colors.posterRed : cream}>
                  {bonus ? "2×" : `D${i + 1}`}
                </Txt>
                {done && <Icon name="check" size={11} color={colors.posterRed} />}
              </View>
            );
          })}
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12, gap: 10 }}>
          <Txt variant="type" weight={700} size={11} color={cream} style={{ flex: 1 }}>
            {line}
            {best > 0 ? `\nYour best: ${best}` : ""}
          </Txt>
          <View style={{ backgroundColor: colors.posterInk, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Txt variant="poster" weight={600} size={17} color={cream} letterSpacing={2}>
              {wk.playedToday ? "PLAY AGAIN" : "BEGIN SHIFT"}
            </Txt>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
