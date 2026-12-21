import React, { useEffect, useRef } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon } from "@/src/components/Icon";
import { Panel } from "@/src/components/Panel";
import { usePlayer } from "@/src/state/player";
import { levelInfo, playerTier } from "@/src/game/scoring";
import { TierBadge } from "@/src/components/TierBadge";
import { todayKey } from "@/src/game/rng";
import { haptic } from "@/src/haptics";
import { playSfx } from "@/src/sound";
import { DailyBonuses } from "@/src/components/DailyBonuses";
import { DailyContracts } from "@/src/components/Contracts";
import { FERRYMAN_SEED, weekendEvent } from "@/src/game/generator";
import { holidayCrossers, holidayDaysLeft, holidayKey, isHoliday } from "@/src/game/holiday";
import { careerMonth, careerNext } from "@/src/game/career";
import { weeklyDirectiveInfo } from "@/src/game/directive";
import { seasonKey } from "@/src/state/progress";
import { seasonDaysLeft, seasonShort } from "@/src/game/season";
import { pagesAt } from "@/src/game/book";
import { cardsFound, lastJobOpen } from "@/src/game/forger";
import { showRateButton } from "@/src/game/reviewPolicy";
import { openStorePage, shareApp } from "@/src/review";
import { NATIONS } from "@/src/game/data";
import { useGraphics } from "@/src/fx/useGraphics";
import { useReduceMotion } from "@/src/graphics";
import { wireItems } from "@/src/game/wire";
import { postcardFor } from "@/src/game/postcards";
import { ledgerPagesFound } from "@/src/game/ferryman";
import { FORGER_SEED } from "@/src/game/faces";
import { MinistryWire } from "@/src/components/home/MinistryWire";
import { DailyPoster } from "@/src/components/home/DailyPoster";
import { BrassNav, CareerCard, EventPoster, ModePoster, PostcardCard, RadioSet, RankedLadder } from "@/src/components/home/HomeCards";
import { hasMusic } from "@/src/musicTracks";
import { eventPoster } from "@/src/game/eventPoster";
import { nextSeasonReward, unlockedSet } from "@/src/game/locker";

export default function Home() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { ready, progress, trainingDone, settings, setSetting, supporter, review, noteReview } = usePlayer();
  const showRate = showRateButton(review, progress.runs ?? 0, Date.now());
  const routedTraining = useRef(false);

  useEffect(() => {
    if (ready && !trainingDone && !routedTraining.current) {
      routedTraining.current = true;
      // New players start with the guided first shift (career day 1 with coach cards).
      router.push("/game?mode=career&day=1&guided=1");
    }
  }, [ready, trainingDone, router]);

  const lvl = levelInfo(progress.xp);
  const today = todayKey();
  const event = weekendEvent(today);
  const holiday = isHoliday(today);
  const holidayNow = holiday ? progress.holiday?.[holidayKey(today)] ?? 0 : 0;
  const holidayAll = holidayCrossers(progress.holiday);
  const holidayNext = [25, 100, 250, 500].find((n) => holidayAll < n);
  const season = seasonKey(today);
  const seasonBest = progress.seasons[season] ?? 0;
  const careerDone = progress.career.every((x) => x > 0);
  const stamps = pagesAt(progress.nations, NATIONS, 0);

  const openMode = (mode: string) => {
    haptic("light", settings.haptics);
    playSfx("pin", settings.sound, 0.7);
    router.push(mode === "shift" ? "/shift-setup" : `/game?mode=${mode}`);
  };

  const gfx = useGraphics();
  const still = useReduceMotion();
  const wire = wireItems(progress, today);
  const postcard = postcardFor(progress.regulars, today);
  const month = careerMonth(careerNext(progress.career));
  const secondMonth = month.index >= 1;
  const todays = progress.dailyBest && progress.dailyBest.date === today ? progress.dailyBest.score : null;
  const directive = weeklyDirectiveInfo(today);
  const tierI = playerTier(progress);
  const poster = eventPoster(today);
  const unlockedNow = unlockedSet({ progress, supporter }).size;
  // first launch of 1.0: count what's already unlocked, so only later unlocks show NEW
  useEffect(() => {
    if (ready && settings.seenLocker === undefined) setSetting("seenLocker", unlockedNow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, settings.seenLocker === undefined]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl, gap: 16 }} showsVerticalScrollIndicator={false}>
        {/* Masthead and the inspector's card */}
        <View style={styles.masthead}>
          <View style={{ flex: 1 }}>
            <Txt variant="type" weight={700} size={12} color={colors.brass} letterSpacing={4}>
              CHECKPOINT
            </Txt>
            <Txt variant="poster" weight={700} size={52} color={colors.posterCream} letterSpacing={2} style={{ lineHeight: 56 }}>
              RUSH
            </Txt>
            <View style={{ flexDirection: "row", gap: 3, marginTop: 2 }}>
              {["#D4483C", "#EFE7D3", "#C08A2B", "#3F7A4A", "#2B4C7E"].map((c) => (
                <View key={c} style={{ width: 20, height: 5, backgroundColor: c }} />
              ))}
            </View>
            <Txt variant="type" weight={400} size={9} color={colors.screenDim} letterSpacing={1} style={{ marginTop: 6 }}>
              MINISTRY OF ADMISSION · KESTRIAN BORDER
            </Txt>
          </View>
          <Pressable testID="home-card" onPress={() => router.push("/locker")} style={styles.idCard}>
            <View testID="inspector-panel" style={{ gap: 5 }}>
              <Txt variant="poster" weight={700} size={12} color={colors.posterInk} letterSpacing={1} numberOfLines={1}>
                {lvl.title.toUpperCase()}
              </Txt>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <TierBadge index={tierI} size="sm" />
                {supporter && (
                  <View style={styles.supporterChip} testID="supporter-chip">
                    <Icon name="seal-variant" size={10} color={colors.onBrand} />
                  </View>
                )}
              </View>
              <Txt variant="type" weight={700} size={10} color={colors.posterInk}>
                SERVICE LV {lvl.level}
              </Txt>
              <View style={styles.xpTrack}>
                <View style={[styles.xpFill, { width: `${Math.round(lvl.progress * 100)}%` }]} />
              </View>
              <Txt variant="type" weight={400} size={9} color="#5B4A2E">
                {lvl.into}/{lvl.span} XP
              </Txt>
              <Txt variant="type" weight={700} size={9} color={colors.posterRed}>
                YOUR CARD ›
              </Txt>
            </View>
          </Pressable>
        </View>

        <MinistryWire items={wire} moving={gfx === "full" && !still} />

        <View style={{ paddingHorizontal: spacing.lg, gap: 18 }}>
          {/* Holiday Rush (Dec 18 to Jan 2) */}
          {holiday && (
            <Pressable testID="holiday-card" onPress={() => router.push("/commendations")}>
              <Panel title="HOLIDAY RUSH" icon="pine-tree" tone="amber">
                <Txt variant="display" weight={700} size={15} color={colors.onSurface}>
                  Snow at Greygate. Lights on the booth.
                </Txt>
                <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary} style={{ marginTop: 4 }}>
                  Every crosser you process until Jan 2 counts toward four holiday rewards for your card.
                </Txt>
                <Txt variant="mono" weight={700} size={11} color={colors.brand} style={{ marginTop: 6 }}>
                  {holidayNow} PROCESSED THIS SEASON{holidayNext ? ` · NEXT REWARD AT ${holidayNext}` : " · ALL REWARDS EARNED"} · {holidayDaysLeft(today)} DAYS LEFT
                </Txt>
              </Panel>
            </Pressable>
          )}

          {poster && <EventPoster info={poster} onPress={() => openMode(poster.id === "season-end" ? "ranked" : "daily")} />}

          <DailyPoster
            today={today}
            best={progress.best.daily ?? 0}
            todayScore={todays}
            lastDailyDay={progress.lastDailyDay}
            streak={progress.dailyStreak ?? 0}
            event={event}
            onPress={() => openMode("daily")}
          />

          <View style={{ flexDirection: "row", gap: 14 }}>
            <CareerCard
              title={secondMonth ? "THE FERRYMAN" : "THE FORGER"}
              line={careerDone ? `${month.name.toUpperCase()} · COMPLETE` : `${month.name.toUpperCase()} · DAY ${month.day}`}
              sub={
                secondMonth
                  ? progress.ferrymanCaught
                    ? "Caught. Senior Inspector."
                    : `Ledger · ${ledgerPagesFound(progress.ringCaught ?? 0)} of 8 pages`
                  : progress.forgerFinale
                    ? "Caught. Case closed."
                    : lastJobOpen(progress.forgersCaught)
                      ? "His Last Job is open"
                      : `Calling cards · ${cardsFound(progress.forgersCaught)} of 5`
              }
              faceSeed={secondMonth ? FERRYMAN_SEED : FORGER_SEED}
              onPress={() => router.push("/career")}
            />
            <View style={{ flex: 1, gap: 12 }}>
              <ModePoster
                testID="mode-rush"
                kicker="90 SECONDS"
                title="RUSH"
                note={(progress.best.rush ?? 0) > 0 ? `Best · ${progress.best.rush}` : "New rules every day"}
                tone="cream"
                tilt={1.5}
                onPress={() => openMode("rush")}
              >
                <View testID="directive-tag" style={{ marginTop: 4 }}>
                  <Txt variant="type" weight={700} size={9} color={colors.posterRed} numberOfLines={2}>
                    THIS WEEK · {directive.title}
                  </Txt>
                </View>
              </ModePoster>
              <ModePoster
                testID="mode-shift"
                kicker="YOUR RULES"
                title="SHIFT"
                note={(progress.best.shift ?? 0) > 0 ? `Best · ${progress.best.shift}` : "Ten cases, your settings"}
                tone="green"
                tilt={-1}
                onPress={() => openMode("shift")}
              />
            </View>
          </View>

          <RankedLadder
            best={progress.best.ranked ?? 0}
            reward={(() => {
              const r = nextSeasonReward(progress, today);
              return r ? `finish a season at ${["Bronze", "Iron", "Silver", "Gold", "Obsidian"][r.tier]}: ${r.name}` : null;
            })()}
            seasonLine={`${seasonShort(season)} SEASON · ${seasonDaysLeft(today)} DAYS LEFT${seasonBest > 0 ? ` · BEST ${seasonBest}` : ""}`}
            onPress={() => openMode("ranked")}
          />

          <View style={{ flexDirection: "row", gap: 12 }}>
            <ModePoster
              testID="mode-practice"
              kicker="NO CLOCK"
              title="PRACTICE"
              note="Answers on request"
              tone="blue"
              tilt={-0.8}
              onPress={() => openMode("practice")}
            />
            <Pressable testID="nav-book" onPress={() => router.push("/book")} style={styles.bookCard}>
              <Icon name="book-account-outline" size={22} color={colors.posterInk} />
              <Txt variant="poster" weight={700} size={17} color={colors.posterInk} letterSpacing={1}>
                NATION BOOK
              </Txt>
              <Txt variant="type" weight={700} size={10} color="#5B4A2E">
                {stamps}/{NATIONS.length} STAMPED
              </Txt>
            </Pressable>
          </View>

          {postcard && <PostcardCard card={postcard} />}

          {/* 1.0: the radio (menu station + music on/off) */}
          {hasMusic() && (
            <RadioSet
              station={settings.radio}
              on={settings.music}
              onStation={(st) => {
                setSetting("radio", st);
                if (!settings.music) setSetting("music", true);
              }}
              onPower={() => setSetting("music", !settings.music)}
            />
          )}

          {/* 0.5: today's contracts */}
          <DailyContracts state={progress.contracts} day={today} />

          <DailyBonuses />

          {showRate && (
            <View style={styles.rateRow} testID="rate-prompt">
              <Pressable
                testID="rate-app"
                onPress={() => {
                  noteReview("rated");
                  openStorePage();
                }}
                style={styles.rateBtn}
              >
                <Icon name="star" size={18} color={colors.amber} />
                <Txt variant="display" weight={700} size={13} uppercase color={colors.onSurface} letterSpacing={1}>
                  RATE CHECKPOINT: RUSH
                </Txt>
              </Pressable>
              <Pressable testID="rate-hide" onPress={() => noteReview("hidden")} hitSlop={10} style={{ padding: 6 }}>
                <Icon name="close" size={16} color={colors.onSurfaceTertiary} />
              </Pressable>
            </View>
          )}

          <View style={styles.smallLinks}>
            <Pressable testID="nav-tutorial" onPress={() => router.push("/game?mode=career&day=1&guided=1")} hitSlop={8}>
              <Txt variant="type" weight={700} size={11} color={colors.posterCream}>▸ GUIDED FIRST SHIFT</Txt>
            </Pressable>
            <Pressable testID="nav-share" onPress={shareApp} hitSlop={8}>
              <Txt variant="type" weight={700} size={11} color={colors.posterCream}>▸ SHARE THE GAME</Txt>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom, backgroundColor: colors.brassDark }}>
        <BrassNav
          items={[
            {
              icon: "wardrobe-outline",
              label: "LOCKER",
              onPress: () => router.push("/locker"),
              testID: "nav-locker",
              // NEW when something unlocked since the locker was last opened (first launch: nothing is "new")
              tag: settings.seenLocker !== undefined && unlockedNow > settings.seenLocker ? "NEW" : undefined,
            },
            { icon: "trophy-outline", label: "RANKS", onPress: () => router.push("/leaderboard"), testID: "nav-leaderboard" },
            { icon: "calendar-month-outline", label: "MONTH", onPress: () => router.push("/career"), testID: "nav-month" },
            { icon: "cog-outline", label: "SETTINGS", onPress: () => router.push("/settings"), testID: "nav-settings" },
          ]}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.wall },
  masthead: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  idCard: {
    width: 148,
    backgroundColor: colors.posterCream,
    padding: 9,
    transform: [{ rotate: "2deg" }],
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  bookCard: {
    flex: 1,
    backgroundColor: "#E6D7B4",
    padding: 11,
    gap: 4,
    justifyContent: "center",
    transform: [{ rotate: "1.2deg" }],
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  smallLinks: { flexDirection: "row", justifyContent: "space-between", paddingTop: spacing.xs },
  titleBlock: { alignItems: "flex-start", marginTop: spacing.sm },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  subBadge: {
    marginTop: spacing.xs,
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  badgeRow: { flexDirection: "row", gap: spacing.lg, alignItems: "center" },
  levelBox: {
    width: 64,
    height: 64,
    borderWidth: 2,
    borderColor: colors.brand,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceTertiary,
  },
  badgeMeta: { flex: 1, gap: spacing.xs },
  badgeLine: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  supporterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.brand,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  xpTrack: {
    height: 8,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: 4,
    overflow: "hidden",
  },
  xpFill: { height: "100%", backgroundColor: colors.brand, borderRadius: 4 },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  statCell: { alignItems: "center", flex: 1, gap: 2 },
  modeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  heroCard: {
    borderColor: colors.brand,
    borderWidth: 2,
    paddingVertical: spacing.lg,
  },
  heroIcon: { width: 58, height: 58 },
  modeIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceTertiary,
  },
  modeBody: { flex: 1, gap: 2 },
  tierTag: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  modeRight: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  footerRow: { flexDirection: "row", gap: spacing.sm },
  extraRow: { flexDirection: "row", gap: spacing.sm },
  extraCard: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  rateRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rateBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderColor: colors.amber,
    borderRadius: radius.md,
  },
  footerBtn: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
}));
