import React, { useEffect, useRef } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { Panel } from "@/src/components/Panel";
import { usePlayer } from "@/src/state/player";
import { MODES, MODE_ORDER } from "@/src/game/modes";
import { levelInfo, rankedTier, tierIndex } from "@/src/game/scoring";
import { TierBadge } from "@/src/components/TierBadge";
import { todayKey } from "@/src/game/rng";
import { haptic } from "@/src/haptics";
import { DailyBonuses } from "@/src/components/DailyBonuses";
import { DailyContracts } from "@/src/components/Contracts";
import { liveStreak, medalFor } from "@/src/game/daily";
import { WEEKEND_EVENTS, weekendEvent } from "@/src/game/generator";
import { holidayCrossers, holidayDaysLeft, holidayKey, isHoliday } from "@/src/game/holiday";
import { careerMonth, careerNext, CAREER_LENGTH } from "@/src/game/career";
import { weeklyDirectiveInfo } from "@/src/game/directive";
import { seasonKey } from "@/src/state/progress";
import { seasonDaysLeft, seasonShort } from "@/src/game/season";
import { pagesAt } from "@/src/game/book";
import { cardsFound, lastJobOpen } from "@/src/game/forger";
import { showRateButton } from "@/src/game/reviewPolicy";
import { openStorePage, shareApp } from "@/src/review";
import { PlayerBanner } from "@/src/components/PlayerBanner";
import { effectiveCard } from "@/src/game/locker";
import { NATIONS } from "@/src/game/data";

export default function Home() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { ready, progress, trainingDone, settings, supporter, cosmetics, review, noteReview } = usePlayer();
  const showRate = showRateButton(review, progress.runs ?? 0, Date.now());
  const myCard = effectiveCard(cosmetics, { progress, supporter });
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
  const careerStarsTotal = progress.career.reduce((t, x) => t + (x || 0), 0);
  const careerDone = progress.career.every((x) => x > 0);
  const stamps = pagesAt(progress.nations, NATIONS, 0);

  const openMode = (mode: string) => {
    haptic("light", settings.haptics);
    router.push(mode === "shift" ? "/shift-setup" : `/game?mode=${mode}`);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={styles.titleBlock}>
          <View style={styles.titleRow}>
            <Image source={require("../assets/images/logo-terminal.png")} style={{ width: 38, height: 38 }} accessibilityIgnoresInvertColors />
            <Txt variant="display" weight={700} size={34} uppercase color={colors.onSurface} letterSpacing={2}>
              CHECKPOINT
            </Txt>
          </View>
          <View style={styles.subBadge}>
            <Txt variant="display" weight={700} size={14} uppercase color={colors.onBrand} letterSpacing={3}>
              RUSH
            </Txt>
          </View>
          <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} letterSpacing={1} style={{ marginTop: 4 }}>
            MINISTRY OF ADMISSION · KESTRIAN BORDER
          </Txt>
        </View>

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

        {/* Inspector badge */}
        <Panel title="INSPECTOR FILE" icon="card-account-details-outline" tone="amber" testID="inspector-panel">
          <Pressable testID="home-card" onPress={() => router.push("/locker")} style={{ marginBottom: spacing.sm }}>
            <PlayerBanner card={myCard} name="YOUR CARD" right={<Icon name="chevron-right" size={20} color="#FFFFFF" />} />
          </Pressable>
          <View style={styles.badgeRow}>
            <View style={styles.levelBox}>
              <Txt variant="mono" weight={700} size={26} color={colors.brand}>
                {lvl.level}
              </Txt>
              <Txt variant="display" weight={600} size={9} uppercase color={colors.onSurfaceTertiary} letterSpacing={1}>
                SERVICE
              </Txt>
            </View>
            <View style={styles.badgeMeta}>
              {/* Rank comes from Ranked only */}
              <View style={styles.badgeLine}>
                <TierBadge index={tierIndex(progress.best.ranked ?? 0)} />
                {supporter && (
                  <View style={styles.supporterChip} testID="supporter-chip">
                    <Icon name="seal-variant" size={11} color={colors.onBrand} />
                    <Txt variant="display" weight={700} size={9} uppercase color={colors.onBrand} letterSpacing={1}>
                      SUPPORTER
                    </Txt>
                  </View>
                )}
              </View>
              <View style={styles.xpTrack}>
                <View style={[styles.xpFill, { width: `${Math.round(lvl.progress * 100)}%` }]} />
              </View>
              <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
                {lvl.into}/{lvl.span} XP
              </Txt>
            </View>
          </View>
          <View style={styles.statsRow}>
            <Stat label="BEST RANKED" value={`${progress.best.ranked ?? 0}`} />
            <Stat label="BEST RUSH" value={`${progress.best.rush ?? 0}`} />
            <Stat label="PROCESSED" value={`${progress.processed}`} />
          </View>
        </Panel>

        {/* 0.5: today's contracts */}
        <DailyContracts state={progress.contracts} day={todayKey()} />

        {/* Modes */}
        <View style={{ gap: spacing.sm }}>
          <Txt variant="display" weight={600} size={12} uppercase color={colors.onSurfaceTertiary} letterSpacing={2}>
            SELECT DUTY
          </Txt>
          {MODE_ORDER.map((m) => {
            const cfg = MODES[m];
            const best = progress.best[m] ?? 0;
            const isDaily = m === "daily";
            const isRanked = m === "ranked";
            const isHero = m === "rush";
            const tier = isRanked && best > 0 ? rankedTier(best) : null;
            return (
              <Pressable key={m} testID={`mode-${m}`} onPress={() => openMode(m)} style={[styles.modeCard, isHero && styles.heroCard]}>
                <View style={[styles.modeIcon, (isHero || isDaily || isRanked) && { borderColor: colors.brand }, isHero && styles.heroIcon]}>
                  <Icon name={cfg.icon as MdiName} size={isHero ? 30 : 22} color={isHero || isDaily || isRanked ? colors.brand : colors.onSurface} />
                </View>
                <View style={styles.modeBody}>
                  <Txt variant="display" weight={700} size={isHero ? 28 : 18} uppercase color={isHero ? colors.brand : colors.onSurface} letterSpacing={1}>
                    {cfg.label}
                  </Txt>
                  <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} letterSpacing={0.5}>
                    {isDaily ? `${cfg.desc} · ${today}` : cfg.desc}
                  </Txt>
                  {isDaily && event && (
                    <View style={styles.tierTag} testID="weekend-tag">
                      <Icon name={WEEKEND_EVENTS[event].icon as MdiName} size={11} color={colors.warning} />
                      <Txt variant="display" weight={700} size={10} uppercase color={colors.warning} letterSpacing={1}>
                        WEEKEND · {WEEKEND_EVENTS[event].name}
                      </Txt>
                    </View>
                  )}
                  {m === "rush" && (
                    <View style={styles.tierTag} testID="directive-tag">
                      <Icon name="file-document-alert-outline" size={11} color={colors.warning} />
                      <Txt variant="display" weight={700} size={10} uppercase color={colors.warning} letterSpacing={1} style={{ flexShrink: 1 }}>
                        THIS WEEK · {weeklyDirectiveInfo(today).title}: {weeklyDirectiveInfo(today).text}
                      </Txt>
                    </View>
                  )}
                  {isRanked && (
                    <View style={styles.tierTag} testID="season-tag">
                      <Icon name="calendar-star" size={11} color={colors.onSurfaceTertiary} />
                      <Txt variant="display" weight={700} size={10} uppercase color={colors.onSurfaceTertiary} letterSpacing={1}>
                        SEASON {seasonShort(season)} · BEST {seasonBest} · {seasonDaysLeft(today)} DAYS LEFT
                      </Txt>
                    </View>
                  )}
                  {isDaily &&
                    (() => {
                      const todays = progress.dailyBest && progress.dailyBest.date === today ? progress.dailyBest.score : null;
                      const m = todays !== null ? medalFor(todays) : null;
                      const streak = liveStreak(progress.lastDailyDay, progress.dailyStreak ?? 0, today);
                      if (todays === null && streak === 0) return null;
                      return (
                        <View style={styles.tierTag} testID="daily-status">
                          {todays !== null && (
                            <>
                              <Icon name={(m ? m.icon : "medal-outline") as MdiName} size={11} color={m ? m.color : colors.onSurfaceTertiary} />
                              <Txt variant="display" weight={700} size={10} uppercase color={m ? m.color : colors.onSurfaceTertiary} letterSpacing={1}>
                                {m ? `${m.label} TODAY` : "PLAYED TODAY"}
                              </Txt>
                            </>
                          )}
                          {streak > 0 && (
                            <>
                              <Icon name="fire" size={11} color={colors.amber} />
                              <Txt variant="display" weight={700} size={10} uppercase color={colors.amber} letterSpacing={1}>
                                {streak}-DAY STREAK
                              </Txt>
                            </>
                          )}
                        </View>
                      );
                    })()}
                  {tier && (
                    <View style={styles.tierTag}>
                      <Icon name={tier.icon as MdiName} size={11} color={tier.color} />
                      <Txt variant="display" weight={700} size={10} uppercase color={tier.color} letterSpacing={1}>
                        {tier.name} TIER
                      </Txt>
                    </View>
                  )}
                </View>
                <View style={styles.modeRight}>
                  {best > 0 && (
                    <Txt variant="mono" weight={700} size={13} color={colors.brand}>
                      {best}
                    </Txt>
                  )}
                  <Icon name="chevron-right" size={22} color={colors.onSurfaceTertiary} />
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* The First Month and the nation book */}
        <View style={styles.extraRow}>
          <Pressable testID="nav-career" onPress={() => router.push("/career")} style={styles.extraCard}>
            <Icon name="calendar-month-outline" size={22} color={colors.brand} />
            <Txt variant="display" weight={700} size={15} uppercase color={colors.onSurface} letterSpacing={1}>
              {careerMonth(careerNext(progress.career)).index === 0 ? "THE FIRST MONTH" : "THE SECOND MONTH"}
            </Txt>
            <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
              {careerDone ? `COMPLETE · ${careerStarsTotal}/${CAREER_LENGTH * 3} ★` : `DAY ${careerMonth(careerNext(progress.career)).day} OF 30 · ${careerStarsTotal} ★`}
            </Txt>
          </Pressable>
          <Pressable testID="nav-book" onPress={() => router.push("/book")} style={styles.extraCard}>
            <Icon name="book-account-outline" size={22} color={colors.brand} />
            <Txt variant="display" weight={700} size={15} uppercase color={colors.onSurface} letterSpacing={1}>
              NATION BOOK
            </Txt>
            <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
              {stamps}/{NATIONS.length} STAMPED ·{" "}
              {progress.forgerFinale ? "FORGER CAUGHT" : lastJobOpen(progress.forgersCaught) ? "LAST JOB OPEN" : `CARDS ${cardsFound(progress.forgersCaught)}/5`}
            </Txt>
          </Pressable>
        </View>

        <DailyBonuses />

        {/* Footer links */}
        <View style={styles.footerRow}>
          <FooterBtn icon="trophy-outline" label="RANKS" onPress={() => router.push("/leaderboard")} testID="nav-leaderboard" />
          <FooterBtn icon="wardrobe-outline" label="LOCKER" onPress={() => router.push("/locker")} testID="nav-locker" />
          <FooterBtn icon="school-outline" label="TUTORIAL" onPress={() => router.push("/game?mode=career&day=1&guided=1")} testID="nav-tutorial" />
          <FooterBtn icon="share-variant-outline" label="SHARE" onPress={shareApp} testID="nav-share" />
          <FooterBtn icon="cog-outline" label="SETTINGS" onPress={() => router.push("/settings")} testID="nav-settings" />
        </View>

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

      </ScrollView>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.statCell}>
      <Txt variant="mono" weight={700} size={16} color={colors.onSurface}>
        {value}
      </Txt>
      <Txt variant="display" weight={600} size={9} uppercase color={colors.onSurfaceTertiary} letterSpacing={1}>
        {label}
      </Txt>
    </View>
  );
}

function FooterBtn({ icon, label, onPress, testID }: { icon: MdiName; label: string; onPress: () => void; testID: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable testID={testID} onPress={onPress} style={styles.footerBtn}>
      <Icon name={icon} size={20} color={colors.brand} />
      <Txt variant="display" weight={600} size={11} uppercase color={colors.onSurface} letterSpacing={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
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
