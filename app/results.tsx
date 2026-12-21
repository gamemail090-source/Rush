import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon } from "@/src/components/Icon";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { getLastCases, getLastRun } from "@/src/game/runStore";
import { MistakeReplay } from "@/src/components/MistakeReplay";
import { FERRYMAN_CAUGHT_LINE, LEDGER_PAGES, newLedgerPages } from "@/src/game/ferryman";
import { rankedTier, tierIndex } from "@/src/game/scoring";
import { nearMiss } from "@/src/game/nearMiss";
import { ContractsCompleted } from "@/src/components/Contracts";
import { CONTRACT_XP } from "@/src/game/contracts";
import { COMPETITIVE, MODES } from "@/src/game/modes";
import { usePlayer } from "@/src/state/player";
import { boardsConfigured, isSignedIn, reportAchievements, signIn, standing, submitScore } from "@/src/leaderboard";
import { betterThanPercent, liveStreak, medalFor, nextMedal } from "@/src/game/daily";
import { todayKey } from "@/src/game/rng";
import { achievementsFor } from "@/src/leaderboard/achievements";
import { CAREER_DAYS, CAREER_LENGTH, careerMonth, MONTH_LENGTH } from "@/src/game/career";
import { seasonKey } from "@/src/state/progress";
import { seasonName } from "@/src/game/season";
import { WEEKEND_EVENTS } from "@/src/game/generator";
import { FORGER_CARDS, LAST_JOB_AFTER, newCards } from "@/src/game/forger";
import { effectiveCard, encodeTag, lockerItem } from "@/src/game/locker";
import { COMMENDATIONS } from "@/src/game/commendations";
import { maybeAskForReview } from "@/src/review";
import { shouldAskNow } from "@/src/game/reviewPolicy";
import { Face } from "@/src/components/Face";
import { FORGER_SEED, FORGER_UNMASKED_SEED } from "@/src/game/faces";
import { queryClient } from "@/src/query-client";
import { haptic } from "@/src/haptics";
import { shouldShowInterstitial } from "@/src/monetize/schedule";
import { showInterstitial } from "@/src/monetize/ads";
import { ShareCard } from "@/src/components/ShareCard";
import { DeskSurface } from "@/src/fx/DeskSurface";
import { useGraphics } from "@/src/fx/useGraphics";
import { shareRun } from "@/src/shareRun";
import { applyReminder, REMINDER_LABEL, ReminderTime, remindersAvailable } from "@/src/reminders";

type PostState = "idle" | "posting" | "posted" | "signedout" | "failed" | "offline";

function grade(accuracy: number, hadPerfect: boolean): { g: string; label: string } {
  if (hadPerfect) return { g: "S", label: "FLAWLESS SHIFT" };
  if (accuracy >= 0.95) return { g: "A", label: "EXEMPLARY" };
  if (accuracy >= 0.8) return { g: "B", label: "COMMENDABLE" };
  if (accuracy >= 0.6) return { g: "C", label: "ADEQUATE" };
  if (accuracy >= 0.4) return { g: "D", label: "DEFICIENT" };
  return { g: "F", label: "DISMISSED" };
}

export default function Results() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { settings, setSetting, progress, ads, supporter, noteAdShown, syncNow, cosmetics, setCosmetics, review, noteReview } = usePlayer();
  const gfx = useGraphics();

  const summary = useMemo(() => getLastRun(), []);
  // 0.7 mistake replay: the papers behind each missed call.
  const replayCases = useMemo(() => getLastCases(), []);
  const [replay, setReplay] = useState<number | null>(null);
  const [earnedOpen, setEarnedOpen] = useState(false);
  // 0.7: share card, and the one-time offer of a daily reminder after a Daily Rush.
  const [shareOpen, setShareOpen] = useState(false);
  const shareRef = useRef<View>(null);
  const [offerReminder] = useState(
    () => !!summary && summary.mode === "daily" && remindersAvailable() && settings.reminder === "off" && !settings.reminderOffered,
  );
  const [reminderAnswer, setReminderAnswer] = useState<string | null>(null);
  const answerReminder = async (t: ReminderTime) => {
    setSetting("reminderOffered", true);
    if (t === "off") {
      setReminderAnswer("No reminders. You can turn them on any time in Settings.");
      return;
    }
    const got = await applyReminder(t, summary?.dayKey ?? progress.lastDailyDay, true);
    setSetting("reminder", got);
    setReminderAnswer(got === "off" ? "Notifications are off for Rush. You can allow them in your phone's settings." : `Done: a reminder at ${REMINDER_LABEL[got]} when a new Daily Rush opens.`);
  };
  const competitive = !!summary && COMPETITIVE.includes(summary.mode);
  const [post, setPost] = useState<PostState>("idle");
  const [place, setPlace] = useState<{ rank: number; total: number } | null>(null);

  // Competitive runs post to Google Play Games automatically.
  const postScore = useCallback(async () => {
    if (!summary || !competitive) return;
    if (!boardsConfigured(summary.mode)) {
      setPost("offline");
      return;
    }
    setPost("posting");
    if (!(await isSignedIn())) {
      setPost("signedout");
      return;
    }
    const ok = await submitScore(summary.mode, summary.score, encodeTag(effectiveCard(cosmetics, { progress, supporter })));
    setPost(ok ? "posted" : "failed");
    if (ok) {
      queryClient.invalidateQueries({ queryKey: ["board"] });
      haptic("success", settings.haptics);
      // Where today's score sits among everyone's (no sharing, just a number).
      standing(summary.mode, "daily").then((st) => st && setPlace(st));
    }
  }, [summary, competitive, settings.haptics]);

  useEffect(() => {
    postScore();
  }, [postScore]);

  // Achievements go to Play whenever the player is signed in (even for Shift/Practice,
  // since lifetime totals count every run). Runs once per results screen.
  useEffect(() => {
    if (!summary) return;
    reportAchievements(
      achievementsFor(summary, { processed: progress.processed, detains: progress.detains, dailyDays: progress.dailyDays }, progress),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary]);

  // Google's in-app review card, now and then, right after a good run
  // (policy in src/game/reviewPolicy.ts; Google also rate-limits it).
  useEffect(() => {
    if (!summary) return;
    const good = summary.accuracy >= 0.85 || summary.score > summary.prevBest || (summary.earned?.length ?? 0) > 0;
    if (!shouldAskNow(review, progress.runs ?? 0, good, Date.now())) return;
    const t = setTimeout(() => {
      maybeAskForReview().then((started) => started && noteReview("asked"));
    }, 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary]);

  // Interstitials only ever appear here, between runs, as the player leaves
  // the report (every 2-5 runs from the 8th; never for Supporters, after a
  // promotion, or after the First Month's first week of shifts).
  const [leaving, setLeaving] = useState(false);
  // A promotion is a higher tier than the player had before (players who kept Obsidian can't be promoted to it again).
  const keptTier = progress.obsidianKept ? 4 : -1;
  const promoted =
    !!summary && summary.mode === "ranked" && Math.max(tierIndex(summary.score), keptTier) > Math.max(tierIndex(summary.prevBest), keptTier);
  const leave = async (to: string) => {
    if (leaving) return;
    setLeaving(true);
    if (shouldShowInterstitial(ads, { supporter, promoted, careerDay: summary?.careerDay })) {
      if (await showInterstitial()) noteAdShown();
    }
    router.replace(to as any);
  };

  const onSignIn = async () => {
    if (await signIn()) {
      postScore();
      syncNow();
    }
  };

  if (!summary) {
    return (
      <View style={[styles.root, styles.center, { paddingTop: insets.top }]}>
        <Txt variant="mono" weight={400} size={13} color={colors.onSurfaceTertiary}>
          No shift data found.
        </Txt>
        <PrimaryButton label="RETURN TO DESK" onPress={() => router.replace("/home")} style={{ marginTop: spacing.lg }} />
      </View>
    );
  }

  const cfg = MODES[summary.mode];
  const gr = grade(summary.accuracy, summary.perfectShift);
  const accuracyPct = Math.round(summary.accuracy * 100);

  const isCount = cfg.scoring === "count";

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.md }]}>
      {/* 1.0: the report lies on the wooden desk */}
      <DeskSurface level={gfx} lamp={false} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Txt variant="poster" weight={700} size={26} uppercase color={colors.posterCream} letterSpacing={2}>
            {isCount ? "RUSH REPORT" : "SHIFT REPORT"}
          </Txt>
          <Txt variant="type" weight={700} size={11} color={colors.posterCream}>
            FORM 7-R · {cfg.label}
          </Txt>
        </View>

        {/* 0.5: how close it was (a new best, so near the best, the next tier) */}
        {(() => {
          const lines = nearMiss({ mode: summary.mode, score: summary.score, prevBest: summary.prevBest });
          if (!lines.length) return null;
          return (
            <View style={styles.nearMiss} testID="near-miss">
              {lines.map((l, i) => (
                <View key={i} style={styles.nearRow}>
                  <Icon
                    name={l.kind === "best" ? "trophy" : l.kind === "tier" ? "arrow-up-bold-circle-outline" : "target"}
                    size={18}
                    color={l.kind === "best" ? colors.success : colors.amber}
                  />
                  <Txt variant="display" weight={700} size={14} uppercase color={l.kind === "best" ? colors.success : colors.onSurface} letterSpacing={1} style={{ flex: 1 }}>
                    {l.text}
                  </Txt>
                </View>
              ))}
            </View>
          );
        })()}

        {summary.mode === "ranked" &&
          (() => {
            // 0 processed = unranked, the same line the Ranks screen draws (tierIndex)
            const tier = summary.score > 0 ? rankedTier(summary.score) : { name: "UNRANKED", color: colors.muted, icon: "shield-off-outline" };
            return (
              <View style={[styles.tierBanner, { borderColor: tier.color }]} testID="ranked-tier">
                <Icon name={tier.icon as any} size={26} color={tier.color} />
                <View style={{ flex: 1 }}>
                  <Txt variant="display" weight={600} size={10} uppercase color={colors.onSurfaceTertiary} letterSpacing={1}>
                    RANKED TIER
                  </Txt>
                  <Txt variant="display" weight={700} size={22} uppercase color={tier.color} letterSpacing={2}>
                    {tier.name}
                  </Txt>
                </View>
                <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
                  {summary.processed} PROCESSED
                </Txt>
              </View>
            );
          })()}

        {promoted &&
          (() => {
            const tier = rankedTier(summary.score);
            return (
              <Pressable onPress={() => router.push("/customize")} style={[styles.promo, { backgroundColor: tier.color }]} testID="promotion">
                <Icon name="arrow-up-bold-circle" size={22} color="#FFFFFF" />
                <View style={{ flex: 1 }}>
                  <Txt variant="display" weight={700} size={18} uppercase color="#FFFFFF" letterSpacing={2}>
                    PROMOTED TO {tier.name}
                  </Txt>
                  <Txt variant="mono" weight={700} size={10} color="#FFFFFF">
                    NEW DESK AND CRT COLOUR UNLOCKED · TAP TO CUSTOMISE
                  </Txt>
                </View>
              </Pressable>
            );
          })()}

        {summary.careerDay &&
          (() => {
            const st = summary.stars ?? 0;
            const d = CAREER_DAYS[summary.careerDay - 1];
            const nextDay = summary.careerDay < CAREER_LENGTH ? summary.careerDay + 1 : null;
            return (
              <View style={styles.careerCard} testID="career-result">
                <Txt variant="mono" weight={700} size={10} color={colors.onSurfaceTertiary} letterSpacing={1.5}>
                  THE {careerMonth(d.day).name} · DAY {careerMonth(d.day).day} · {d.title}
                </Txt>
                <View style={styles.starsBig}>
                  {[0, 1, 2].map((k) => (
                    <Icon key={k} name={k < st ? "star" : "star-outline"} size={34} color={k < st ? colors.amber : colors.onSurfaceTertiary} />
                  ))}
                </View>
                <Txt variant="display" weight={700} size={16} uppercase color={st > 0 ? colors.onSurface : colors.error} letterSpacing={1.5}>
                  {st === 3 ? "NOT A SINGLE MISTAKE" : st > 0 ? (summary.careerDay === MONTH_LENGTH ? "FIRST MONTH COMPLETE · THE SECOND MONTH IS OPEN" : nextDay ? `DAY ${careerMonth(nextDay).day} IS OPEN` : "SECOND MONTH COMPLETE") : "THE MINISTRY WANTS A RE-RUN · 70% FOR A STAR"}
                </Txt>
                {st > 0 && nextDay && (
                  <PrimaryButton
                    testID="career-next"
                    label={`${nextDay === MONTH_LENGTH + 1 ? "SECOND MONTH · " : ""}DAY ${careerMonth(nextDay).day} · ${CAREER_DAYS[nextDay - 1].title}`}
                    icon="arrow-right-bold"
                    onPress={() => leave(`/game?mode=career&day=${nextDay}`)}
                  />
                )}
              </View>
            );
          })()}

        {summary.mode === "showdown" && (
          <View style={[styles.careerCard, { borderColor: summary.finale ? colors.success : colors.error }]} testID="finale-result">
            <Face seed={summary.finale ? FORGER_UNMASKED_SEED : FORGER_SEED} size={64} reaction={summary.finale ? "shock" : null} />
            <Txt variant="display" weight={700} size={18} uppercase color={summary.finale ? colors.success : colors.error} letterSpacing={1.5} style={{ textAlign: "center" }}>
              {summary.finale ? "THE FORGER IS CAUGHT FOR GOOD" : "HE GOT AWAY"}
            </Txt>
            <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary} style={{ textAlign: "center", lineHeight: 16 }}>
              {summary.finale
                ? "Glasses off, hat off: just a tired man with ink on his fingers. His file is closed in your nation book."
                : `You caught ${summary.caught?.forger ?? 0} of his three attempts. He'll be back in your queue whenever you are.`}
            </Txt>
          </View>
        )}

        <ContractsCompleted
          ids={summary.contracts ?? []}
          xp={summary.contractXp ?? 0}
          allDone={(summary.contractXp ?? 0) > (summary.contracts?.length ?? 0) * CONTRACT_XP}
          day={todayKey()}
        />

        {(summary.earned?.length ?? 0) > 0 && (
          <View style={styles.earnedCard} testID="commendations-earned">
            <Txt variant="mono" weight={700} size={10} color={colors.onSurfaceTertiary} letterSpacing={1.5}>
              COMMENDATION{summary.earned!.length > 1 ? "S" : ""} EARNED
            </Txt>
            {/* 0.7: a big run shows its first three, the rest one tap away; each reward can be equipped here */}
            {(earnedOpen ? summary.earned! : summary.earned!.slice(0, 3)).map((id) => {
              const c = COMMENDATIONS.find((x) => x.id === id);
              const r = c ? lockerItem(c.reward) : null;
              if (!c) return null;
              const slot = r ? (r.kind as keyof typeof cosmetics) : null;
              const equipped = !!slot && (cosmetics as any)[slot] === c.reward;
              return (
                <View key={id} style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                  <Icon name={c.icon as any} size={20} color={colors.brand} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="display" weight={700} size={14} uppercase color={colors.onSurface} letterSpacing={1}>
                      {c.name}
                    </Txt>
                    {r && (
                      <Txt variant="mono" weight={700} size={10} color={colors.success}>
                        NEW {r.kind.toUpperCase()}: {r.name}
                      </Txt>
                    )}
                  </View>
                  {r && slot && (
                    <Pressable
                      testID={`equip-${id}`}
                      disabled={equipped}
                      onPress={() => setCosmetics({ [slot]: c.reward } as any)}
                      style={[styles.equipBtn, equipped && { opacity: 0.6 }]}
                    >
                      <Txt variant="display" weight={700} size={10} uppercase color={equipped ? colors.success : colors.brand} letterSpacing={1}>
                        {equipped ? "EQUIPPED" : "EQUIP"}
                      </Txt>
                    </Pressable>
                  )}
                </View>
              );
            })}
            {!earnedOpen && summary.earned!.length > 3 && (
              <Pressable testID="earned-more" onPress={() => setEarnedOpen(true)} style={{ paddingVertical: spacing.xs }}>
                <Txt variant="mono" weight={700} size={11} color={colors.brand}>
                  + {summary.earned!.length - 3} MORE COMMENDATIONS ›
                </Txt>
              </Pressable>
            )}
            <PrimaryButton testID="open-locker" label="OPEN LOCKER" icon="wardrobe-outline" variant="ghost" onPress={() => leave("/locker")} />
          </View>
        )}

        {/* 0.7: a page of the Ferryman's ledger for each RIVER MARK manifest stopped */}
        {(() => {
          const got = summary.caught?.ring ?? 0;
          const caughtHim = (summary.caught?.ferryman ?? 0) > 0;
          if (!got && !caughtHim) return null;
          const total = progress.ringCaught ?? 0;
          const pages = newLedgerPages(total - got, total);
          if (!caughtHim && !pages.length) return null; // a replay, or every page already found
          return (
            <View style={styles.callingCard} testID="ledger-page">
              <Txt variant="mono" weight={700} size={10} color="#7A1E14" letterSpacing={1.5}>
                {caughtHim ? "THE FERRYMAN · CASE CLOSED" : `THE FERRYMAN'S LEDGER · PAGE ${Math.min(total, LEDGER_PAGES.length)} OF ${LEDGER_PAGES.length}`}
              </Txt>
              {caughtHim ? (
                <Txt variant="mono" weight={400} size={12} color="#2B211C" style={{ lineHeight: 18, fontStyle: "italic" }}>
                  {FERRYMAN_CAUGHT_LINE}
                </Txt>
              ) : (
                pages.map((t, i) => (
                  <Txt key={i} variant="mono" weight={400} size={12} color="#2B211C" style={{ lineHeight: 18, fontStyle: "italic" }}>
                    {t}
                  </Txt>
                ))
              )}
            </View>
          );
        })()}

        {/* 0.7: the regulars you met this run, and this week's line of their story */}
        {(() => {
          const met = summary.results.filter((r) => r.regular && r.decision !== "timeout").map((r) => replayCases[r.index]).filter((c) => c?.regular);
          if (!met.length) return null;
          return (
            <View style={styles.earnedCard} testID="regulars-met">
              <Txt variant="mono" weight={700} size={10} color={colors.onSurfaceTertiary} letterSpacing={1.5}>
                FAMILIAR FACES AT THE WINDOW
              </Txt>
              {met.map((c) => (
                <View key={c!.id} style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                  <Face seed={c!.photoSeed} size={34} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="display" weight={700} size={13} uppercase color={colors.onSurface} letterSpacing={1}>
                      {c!.regular!.name}
                    </Txt>
                    <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary} style={{ lineHeight: 16 }}>
                      {c!.regular!.note}
                    </Txt>
                  </View>
                </View>
              ))}
              <Txt variant="mono" weight={500} size={9} color={colors.onSurfaceTertiary}>
                THEIR STORIES ARE IN THE NATION BOOK · A NEW LINE EACH WEEK
              </Txt>
            </View>
          );
        })()}

        {(() => {
          const got = summary.caught?.forger ?? 0;
          if (!got || summary.mode === "showdown") return null;
          const found = newCards(progress.forgersCaught - got, progress.forgersCaught);
          if (!found.length) return null;
          const opened = found.includes(LAST_JOB_AFTER);
          return (
            <View style={styles.callingCard} testID="calling-card">
              {found.map((n) => (
                <View key={n} style={{ gap: 2 }}>
                  <Txt variant="mono" weight={700} size={10} color="#7A1E14" letterSpacing={1.5}>
                    CALLING CARD {n} OF {FORGER_CARDS.length} · LEFT IN HIS PAPERS
                  </Txt>
                  <Txt variant="mono" weight={400} size={12} color="#2B211C" style={{ lineHeight: 18, fontStyle: "italic" }}>
                    {FORGER_CARDS[n - 1]}
                  </Txt>
                </View>
              ))}
              {opened && (
                <PrimaryButton testID="open-last-job" label="THE FORGER'S LAST JOB" icon="incognito" onPress={() => leave("/game?mode=showdown")} />
              )}
            </View>
          );
        })()}

        {summary.event && (
          <View style={styles.eventLine} testID="results-event">
            <Icon name={WEEKEND_EVENTS[summary.event].icon as any} size={16} color={colors.posterRed} />
            <Txt variant="display" weight={700} size={12} uppercase color={colors.posterInk} letterSpacing={1}>
              WEEKEND EVENT · {WEEKEND_EVENTS[summary.event].name}
            </Txt>
          </View>
        )}

        {summary.mode === "ranked" && (
          <View style={styles.eventLine} testID="season-best">
            <Icon name="calendar-star" size={16} color={colors.posterRed} />
            <Txt variant="display" weight={700} size={12} uppercase color={colors.posterInk} letterSpacing={1}>
              {(() => {
                const k = seasonKey(todayKey());
                const best = progress.seasons[k] ?? summary.score;
                if (summary.score > 0 && summary.score >= best) return `NEW SEASON BEST · ${seasonName(k)}`;
                return best > 0 ? `SEASON BEST ${best} · ${seasonName(k)}` : `NO SEASON SCORE YET · ${seasonName(k)}`;
              })()}
            </Txt>
          </View>
        )}

        {summary.mode === "daily" &&
          (() => {
            const m = medalFor(summary.score);
            const nx = nextMedal(summary.score);
            const today = todayKey();
            const best = progress.dailyBest && progress.dailyBest.date === today ? progress.dailyBest.score : summary.score;
            const bestMedal = medalFor(best);
            const streak = liveStreak(progress.lastDailyDay, progress.dailyStreak ?? 0, today);
            return (
              <View style={[styles.medalCard, { borderColor: m ? m.color : colors.border }]} testID="daily-medal">
                <Icon name={(m ? m.icon : "medal-outline") as any} size={34} color={m ? m.color : colors.onSurfaceTertiary} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="display" weight={700} size={20} uppercase color={m ? m.color : colors.onSurfaceSecondary} letterSpacing={2}>
                    {m ? `${m.label} MEDAL` : "NO MEDAL YET"}
                  </Txt>
                  <Txt variant="mono" weight={500} size={10} color={colors.onSurfaceTertiary}>
                    {nx ? `${nx.label} AT ${nx.min} CROSSERS · ${nx.min - summary.score} TO GO` : "TOP MEDAL · THE MINISTRY IS IMPRESSED"}
                    {bestMedal && bestMedal.id !== m?.id ? ` · TODAY'S BEST: ${bestMedal.label}` : ""}
                  </Txt>
                  {streak > 0 && (
                    <View style={styles.streakRow}>
                      <Icon name="fire" size={13} color={colors.amber} />
                      <Txt variant="mono" weight={700} size={11} color={colors.amber}>
                        {streak}-DAY STREAK{(progress.bestDailyStreak ?? 0) > streak ? ` · BEST ${progress.bestDailyStreak}` : ""}
                      </Txt>
                    </View>
                  )}
                </View>
              </View>
            );
          })()}

        {/* Receipt */}
        <View style={styles.receipt} testID="receipt">
          <View style={styles.formHead}>
            <Txt variant="poster" weight={600} size={11} color={colors.posterCream} letterSpacing={2}>
              MINISTRY OF ADMISSION
            </Txt>
            <Txt variant="type" weight={700} size={10} color={colors.posterCream}>
              FORM 7-R
            </Txt>
          </View>
          <View style={styles.gradeBox}>
            <View style={styles.gradeRing}>
              <Txt variant="poster" weight={700} size={58} color={colors.posterRed} style={{ lineHeight: 66 }}>
                {gr.g}
              </Txt>
            </View>
            <Txt variant="poster" weight={700} size={15} uppercase color={colors.posterRed} letterSpacing={2}>
              {gr.label}
            </Txt>
          </View>

          <View style={styles.receiptStamps}>
            <View style={styles.receiptStamp}>
              <Txt variant="display" weight={700} size={13} uppercase color={colors.paperStamp} letterSpacing={2}>
                FILED
              </Txt>
            </View>
            <View style={[styles.receiptStamp, { transform: [{ rotate: "5deg" }] }]}>
              <Icon name="check-decagram" size={14} color={colors.paperStamp} />
              <Txt variant="display" weight={700} size={10} uppercase color={colors.paperStamp} letterSpacing={1}>
                MINISTRY SEAL
              </Txt>
            </View>
          </View>

          <DottedRule />
          {isCount ? (
            <>
              <ReceiptLine label="CROSSERS PROCESSED" value={`${summary.processed}`} big />
              <ReceiptLine label="INSPECTED" value={`${summary.totalCases}`} />
              {summary.processed > summary.correctCases && (summary.rushHours ?? 0) > 0 && (
                <ReceiptLine label="RUSH HOUR BONUS (×2)" value={`+${summary.processed - summary.correctCases}`} />
              )}
              <ReceiptLine label="MISTAKES" value={`${summary.totalCases - summary.correctCases}`} />
              {summary.rushHours > 0 && <ReceiptLine label="RUSH HOURS" value={`${summary.rushHours}`} />}
              <ReceiptLine label="POINTS" value={`${summary.points}`} />
            </>
          ) : (
            <>
              <ReceiptLine label="FINAL SCORE" value={`${summary.points}`} big />
              <ReceiptLine label="CORRECT CALLS" value={`${summary.correctCases}/${summary.totalCases}`} />
            </>
          )}
          {summary.cleanCases !== undefined && summary.correctCases - summary.cleanCases > 0 && (
            <ReceiptLine label="HELD, NOT DETAINED" value={`${summary.correctCases - summary.cleanCases}`} />
          )}
          <ReceiptLine label="ACCURACY" value={`${accuracyPct}%`} />
          <ReceiptLine label="BEST STREAK" value={`${summary.maxStreak}`} />
          {summary.detains > 0 && <ReceiptLine label="CRIMINALS DETAINED" value={`${summary.detains}`} />}
          {(summary.caught?.wanted ?? 0) > 0 && <ReceiptLine label="WANTED CAUGHT" value={`${summary.caught!.wanted}`} />}
          {(summary.caught?.bribes ?? 0) > 0 && <ReceiptLine label="BRIBES REFUSED" value={`${summary.caught!.bribes}`} />}
          {(summary.caught?.forger ?? 0) > 0 && <ReceiptLine label="THE FORGER CAUGHT" value={`${summary.caught!.forger}`} />}
          {(summary.caught?.impostors ?? 0) > 0 && <ReceiptLine label="IMPOSTORS CAUGHT" value={`${summary.caught!.impostors}`} />}
          {(summary.caught?.ring ?? 0) > 0 && <ReceiptLine label="RIVER MARK MANIFESTS" value={`${summary.caught!.ring}`} />}
          {(summary.caught?.ferryman ?? 0) > 0 && <ReceiptLine label="THE FERRYMAN" value="CAUGHT" />}
          {(summary.caught?.micro ?? 0) > 0 && <ReceiptLine label="MICROPRINT FORGERIES" value={`${summary.caught!.micro}`} />}
          {(summary.caught?.prints ?? 0) > 0 && <ReceiptLine label="PRINT MISMATCHES" value={`${summary.caught!.prints}`} />}
          {(summary.snaps ?? 0) > 0 && <ReceiptLine label="SNAP CALLS" value={`${summary.snaps}`} />}
          {summary.perfectBonus > 0 && <ReceiptLine label="PERFECT BONUS" value={`+${summary.perfectBonus}`} />}
          <DottedRule />
          <ReceiptLine
            label={["XP EARNED", summary.xpStreakBonus && "DAY 7 ×2", summary.xpBoosted && "OVERTIME ×2"].filter(Boolean).join(" · ")}
            value={`+${summary.xpEarned}`}
          />
          {(summary.contractXp ?? 0) > 0 && <ReceiptLine label="CONTRACTS" value={`+${summary.contractXp}`} />}
          <DottedRule />
          <Txt variant="mono" weight={400} size={9} color={colors.onSurfaceInverse} style={{ opacity: 0.6, textAlign: "center", marginTop: spacing.xs }}>
            MINISTRY OF ADMISSION · {summary.dayKey ?? todayKey()}
          </Txt>
        </View>

        {/* Decisions log */}
        <MistakeReplay
          result={replay !== null ? summary.results.find((x) => x.index === replay) ?? null : null}
          gameCase={replay !== null ? replayCases[replay] ?? null : null}
          onClose={() => setReplay(null)}
        />
        <View style={styles.logBox} testID="decisions-log">
          <View style={styles.logHead}>
            <Icon name="format-list-checks" size={15} color={colors.brand} />
            <Txt variant="display" weight={600} size={12} uppercase color={colors.brand} letterSpacing={1.5}>
              DECISIONS LOG
            </Txt>
            {summary.results.some((x) => x.outcome !== "correct" && !!replayCases[x.index]) && (
              <Txt variant="mono" weight={500} size={9} color={colors.onSurfaceTertiary} style={{ marginLeft: "auto" }}>
                TAP A MISS TO SEE THE PAPERS
              </Txt>
            )}
          </View>
          {summary.results.map((r) => {
            const meta =
              r.outcome === "correct"
                ? { c: colors.success, t: "CORRECT" }
                : r.outcome === "partial"
                  ? { c: colors.warning, t: "PARTIAL" }
                  : r.outcome === "wrongful"
                    ? { c: colors.error, t: "WRONGFUL" }
                    : { c: colors.error, t: "MISS" };
            const dec = r.decision === "timeout" ? "TIMEOUT" : r.decision.toUpperCase();
            const missed = r.outcome !== "correct" && !!replayCases[r.index];
            return (
              <Pressable key={r.index} style={styles.logRow} testID={`log-row-${r.index}`} disabled={!missed} onPress={() => setReplay(r.index)}>
                <Txt variant="mono" weight={700} size={11} color={colors.onSurfaceTertiary} style={{ width: 24 }}>
                  {String(r.index + 1).padStart(2, "0")}
                </Txt>
                <View style={{ flex: 1 }}>
                  <Txt variant="mono" weight={500} size={11} color={colors.onSurface} numberOfLines={1}>
                    {r.type.toUpperCase()} · {dec}
                  </Txt>
                  <Txt variant="mono" weight={400} size={9} color={colors.onSurfaceTertiary} numberOfLines={r.outcome === "correct" ? 2 : 3}>
                    {r.outcome === "correct" ? "" : `RIGHT CALL: ${r.bestDecision.toUpperCase()} · `}
                    {r.reason}
                  </Txt>
                </View>
                <View style={{ alignItems: "flex-end", gap: 1 }}>
                  <Txt variant="display" weight={700} size={10} uppercase color={meta.c} letterSpacing={0.5}>
                    {meta.t}
                  </Txt>
                  <Txt variant="mono" weight={700} size={11} color={r.points >= 0 ? colors.onSurface : colors.error}>
                    {r.points >= 0 ? "+" : ""}{r.points}
                  </Txt>
                  {missed && (
                    <Txt variant="mono" weight={700} size={9} color={colors.brand} testID={`log-replay-${r.index}`}>
                      SEE PAPERS ›
                    </Txt>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Online leaderboard (Google Play Games) */}
        {competitive ? (
          <View style={styles.postBox} testID="post-box">
            {post === "signedout" ? (
              <>
                <PrimaryButton testID="play-games-signin" label="SIGN IN TO PLAY GAMES" icon="google-play" onPress={onSignIn} />
                <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} style={{ textAlign: "center" }}>
                  Sign in to put this run on the global board.
                </Txt>
              </>
            ) : (
              <View style={styles.postedRow}>
                <Icon
                  name={post === "posted" ? "check-circle" : post === "failed" ? "alert-circle-outline" : "trophy-outline"}
                  size={18}
                  color={post === "posted" ? colors.success : post === "failed" ? colors.error : colors.onSurfaceTertiary}
                />
                <Txt
                  variant="mono"
                  weight={700}
                  size={12}
                  color={post === "posted" ? colors.success : post === "failed" ? colors.error : colors.onSurfaceTertiary}
                >
                  {post === "posted"
                    ? "POSTED TO THE GLOBAL BOARD"
                    : post === "posting"
                      ? "POSTING…"
                      : post === "failed"
                        ? "COULDN'T POST · CHECK YOUR CONNECTION"
                        : "SAVED ON THIS DEVICE"}
                </Txt>
              </View>
            )}
            {post === "posted" && place && (
              <Txt variant="display" weight={700} size={14} uppercase color={colors.brand} letterSpacing={1} style={{ textAlign: "center" }} testID="standing">
                {(() => {
                  const pct = betterThanPercent(place.rank, place.total);
                  return pct !== null ? `BETTER THAN ${pct}% OF INSPECTORS TODAY` : `#${place.rank} OF ${place.total} TODAY`;
                })()}
              </Txt>
            )}
            {post === "failed" && (
              <PrimaryButton testID="post-retry" label="TRY AGAIN" icon="refresh" variant="ghost" onPress={postScore} />
            )}
          </View>
        ) : (
          <View style={styles.practiceNote}>
            <Icon name="school-outline" size={16} color={colors.posterInk} />
            <Txt variant="mono" weight={400} size={11} color={colors.posterInk} style={{ flexShrink: 1 }}>
              {summary.mode === "practice"
                ? "Practice runs stay off the boards."
                : summary.mode === "career"
                  ? "Career stars are saved to your file (and the cloud)."
                  : summary.mode === "showdown"
                    ? "The Last Job stays off the boards. Replay it any time from the nation book."
                  : "Shift scores are kept on this device."}
            </Txt>
          </View>
        )}

        {offerReminder && (
          <View style={styles.reminderCard} testID="reminder-offer">
            <Txt variant="display" weight={700} size={13} uppercase color={colors.onSurface} letterSpacing={1}>
              {reminderAnswer ? "DAILY REMINDER" : "REMIND YOU TOMORROW?"}
            </Txt>
            <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary}>
              {reminderAnswer ?? "A nudge when the next Daily Rush opens, only on days you haven't played. It stops after a week away."}
            </Txt>
            {!reminderAnswer && (
              <View style={styles.actions}>
                <PrimaryButton testID="reminder-offer-morning" label="9 AM" variant="ghost" onPress={() => answerReminder("morning")} style={{ flex: 1 }} />
                <PrimaryButton testID="reminder-offer-evening" label="6 PM" variant="ghost" onPress={() => answerReminder("evening")} style={{ flex: 1 }} />
                <PrimaryButton testID="reminder-offer-no" label="NOT NOW" variant="ghost" onPress={() => answerReminder("off")} style={{ flex: 1 }} />
              </View>
            )}
          </View>
        )}

        <PrimaryButton testID="share-run" label="SHARE YOUR RUN" icon="share-variant-outline" variant="ghost" onPress={() => setShareOpen(true)} />

        <View style={styles.actions}>
          <PrimaryButton
            testID="play-again"
            label="PLAY AGAIN"
            icon="refresh"
            variant="ghost"
            onPress={() => leave(summary.careerDay ? `/game?mode=career&day=${summary.careerDay}` : `/game?mode=${summary.mode}`)}
            style={{ flex: 1 }}
          />
          <PrimaryButton testID="go-home" label="DESK" icon="home-outline" onPress={() => leave("/home")} style={{ flex: 1 }} />
        </View>
      </ScrollView>

      <Modal visible={shareOpen} transparent animationType="fade" onRequestClose={() => setShareOpen(false)}>
        <View style={styles.shareBackdrop}>
          <ShareCard ref={shareRef} summary={summary} />
          <View style={[styles.actions, { width: 320 }]}>
            <PrimaryButton testID="share-close" label="CLOSE" variant="ghost" onPress={() => setShareOpen(false)} style={{ flex: 1 }} />
            <PrimaryButton
              testID="share-send"
              label="SHARE"
              icon="share-variant-outline"
              onPress={async () => {
                haptic("select", settings.haptics);
                await shareRun(shareRef.current, summary);
              }}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ReceiptLine({ label, value, big }: { label: string; value: string; big?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.receiptLine}>
      <Txt variant="mono" weight={500} size={big ? 14 : 12} color={colors.onSurfaceInverse} style={{ opacity: 0.8 }}>
        {label}
      </Txt>
      <Txt variant="type" weight={700} size={big ? 21 : 14} color={colors.onSurfaceInverse}>
        {value}
      </Txt>
    </View>
  );
}

function DottedRule() {
  const styles = useStyles();
  return <View style={styles.dotted} />;
}

const useStyles = makeStyles((colors) => ({
  nearMiss: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  nearRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  root: { flex: 1, backgroundColor: colors.wood },
  center: { alignItems: "center", justifyContent: "center" },
  headerRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  medalCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  streakRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  careerCard: {
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderColor: colors.brand,
    borderRadius: radius.md,
  },
  starsBig: { flexDirection: "row", gap: spacing.sm },
  equipBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  earnedCard: {
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderColor: colors.success,
    borderRadius: radius.md,
  },
  callingCard: {
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: "#E8DCC0",
    borderWidth: 1,
    borderColor: "#B9A27A",
    borderRadius: 2,
    transform: [{ rotate: "-1deg" }],
  },
  // on the wooden desk: a cream chip, so the line reads on every finish
  eventLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    justifyContent: "center",
    alignSelf: "center",
    backgroundColor: colors.posterCream,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 3,
  },
  promo: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  tierBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  formHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.posterRed,
    marginHorizontal: -spacing.lg,
    marginTop: -spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
  },
  gradeRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 4,
    borderColor: colors.posterRed,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-8deg" }],
    opacity: 0.92,
  },
  receipt: {
    backgroundColor: colors.surfaceInverse,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  gradeBox: { alignItems: "center", paddingVertical: spacing.sm },
  receiptStamps: { flexDirection: "row", justifyContent: "center", gap: spacing.lg, marginBottom: spacing.xs },
  receiptStamp: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1.5,
    borderColor: colors.paperStamp,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.sm,
    transform: [{ rotate: "-6deg" }],
  },
  logBox: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  logHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.xs },
  logRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  receiptLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 2 },
  dotted: {
    height: 1,
    borderBottomWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.onSurfaceInverse,
    opacity: 0.4,
    marginVertical: spacing.sm,
  },
  postBox: {
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  postedRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, paddingVertical: spacing.sm },
  practiceNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    justifyContent: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.posterCream,
    borderRadius: radius.md,
  },
  actions: { flexDirection: "row", gap: spacing.md },
  reminderCard: { gap: spacing.sm, padding: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md },
  shareBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.lg, padding: spacing.lg, backgroundColor: "rgba(10,10,12,0.9)" },
  overlay: {
    ...({ position: "absolute" } as const),
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
    justifyContent: "center",
  },
  kav: { justifyContent: "center" },
  handleCard: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: spacing.xl,
    margin: spacing.lg,
    gap: spacing.md,
    alignItems: "center",
  },
  input: {
    alignSelf: "stretch",
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.onSurface,
    fontFamily: "PlexMono-Medium",
    fontSize: 16,
    letterSpacing: 1,
    textAlign: "center",
  },
  handleRow: { flexDirection: "row", gap: spacing.md, alignSelf: "stretch" },
}));
