import React, { useState } from "react";
import { ActivityIndicator, AppState, FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { usePlayer } from "@/src/state/player";
import { todayKey } from "@/src/game/rng";
import { playerTier, rankedTier, TIER_LIST, TIER_MIN, tierIndex } from "@/src/game/scoring";
import { seasonKey } from "@/src/state/progress";
import { pastSeasons, seasonDaysLeft, seasonName, seasonShort } from "@/src/game/season";
import { TierBadge } from "@/src/components/TierBadge";
import { PlayerBanner } from "@/src/components/PlayerBanner";
import { Card, decodeTag, DEFAULT_CARD, effectiveCard } from "@/src/game/locker";
import { useRouter } from "expo-router";
import { Mode } from "@/src/game/types";
import { BoardEntry, Span, achievementsConfigured, askFriendsConsent, boardsConfigured, isSignedIn, loadFriends, loadTop, profilesAvailable, showAchievements, showBoard, showProfile, signIn } from "@/src/leaderboard";
import { shareApp } from "@/src/review";

type Tab = "rush" | "daily" | "ranked";

// Ranked first: it's the only board that decides your rank.
const TABS: { key: Tab; label: string; icon: MdiName }[] = [
  { key: "ranked", label: "RANKED", icon: "shield-star-outline" },
  { key: "rush", label: "RUSH", icon: "timer-sand" },
  { key: "daily", label: "DAILY", icon: "calendar-today" },
];

const SPANS: { key: Span; label: string }[] = [
  { key: "daily", label: "TODAY" },
  { key: "weekly", label: "WEEK" },
  { key: "all", label: "ALL TIME" },
];

export default function Leaderboard() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { progress, cosmetics, supporter } = usePlayer();
  const myCard = effectiveCard(cosmetics, { progress, supporter });
  const [tab, setTab] = useState<Tab>("ranked");
  const router = useRouter();
  const [span, setSpan] = useState<Span>("all");

  // Daily Rush is a new set of crossers each day, so only today's view makes sense.
  const effSpan: Span = tab === "daily" ? "daily" : span;
  const online = boardsConfigured(tab);

  const auth = useQuery({ queryKey: ["board-auth"], queryFn: isSignedIn, enabled: online });
  // 1.0: everyone, or just your Play Games friends
  const [who, setWho] = useState<"all" | "friends">("all");
  const board = useQuery({
    queryKey: ["board", tab, effSpan],
    queryFn: () => loadTop(tab, effSpan),
    enabled: online && auth.data === true && who === "all",
    staleTime: 15_000,
  });
  const friends = useQuery({
    queryKey: ["friends-board", tab, effSpan],
    queryFn: () => loadFriends(tab, effSpan),
    enabled: online && auth.data === true && who === "friends",
    staleTime: 15_000,
  });
  const active = who === "friends" ? friends : board;
  const data: BoardEntry[] = (who === "friends" ? friends.data?.scores : board.data) ?? [];
  const onAskFriends = async () => {
    await askFriendsConsent();
    // Google's consent screen is on top now; look again whenever the player comes back
    setTimeout(() => friends.refetch(), 1500);
  };
  React.useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active" && who === "friends") friends.refetch();
    });
    return () => sub.remove();
  }, [who, friends]);
  const myBest = progress.best[tab as Mode] ?? 0;

  // Set when Google's full board or achievements screen couldn't be opened.
  const [openError, setOpenError] = useState(false);
  const openPlay = async (open: () => Promise<boolean>) => {
    setOpenError(false);
    const ok = await open();
    if (!ok) setOpenError(true);
    auth.refetch();
  };

  const onSignIn = async () => {
    await signIn();
    auth.refetch();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader title="RANKINGS" subtitle="CROSSERS PROCESSED · GOOGLE PLAY GAMES" />
      <Pressable testID="my-card" onPress={() => router.push("/locker")} style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <PlayerBanner
          card={myCard}
          name="YOUR CARD"
          right={
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,0.45)", borderRadius: 3, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Icon name="pencil" size={12} color="#FFFFFF" />
              <Txt variant="mono" weight={700} size={10} color="#FFFFFF">
                EDIT
              </Txt>
            </View>
          }
        />
      </Pressable>

      <View style={styles.tabs}>
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <Pressable key={t.key} testID={`tab-${t.key}`} onPress={() => setTab(t.key)} style={[styles.tab, active && styles.tabActive]}>
              <Icon name={t.icon} size={14} color={active ? colors.onBrand : colors.onSurfaceSecondary} />
              <Txt variant="display" weight={700} size={12} uppercase color={active ? colors.onBrand : colors.onSurfaceSecondary} letterSpacing={0.5}>
                {t.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      {tab !== "daily" ? (
        <View style={styles.spans}>
          {SPANS.map((s) => {
            const active = span === s.key;
            return (
              <Pressable key={s.key} testID={`span-${s.key}`} onPress={() => setSpan(s.key)} style={[styles.span, active && styles.spanActive]}>
                <Txt variant="mono" weight={700} size={10} color={active ? colors.brand : colors.onSurfaceTertiary}>
                  {s.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} style={styles.note}>
          TODAY&apos;S CROSSERS · {todayKey()} · RESETS AT MIDNIGHT PACIFIC
        </Txt>
      )}

      <View style={styles.spans}>
        {(["all", "friends"] as const).map((w) => {
          const on = who === w;
          return (
            <Pressable key={w} testID={`who-${w}`} onPress={() => setWho(w)} style={[styles.span, on && styles.spanActive]}>
              <Txt variant="mono" weight={700} size={10} color={on ? colors.brand : colors.onSurfaceTertiary}>
                {w === "all" ? "EVERYONE" : "FRIENDS"}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      {tab === "ranked" ? (
        <RankCard best={myBest} idx={playerTier(progress)} onCustomize={() => router.push("/customize")} />
      ) : (
        <View style={styles.myBest}>
          <Txt variant="display" weight={600} size={11} uppercase color={colors.onSurfaceTertiary} letterSpacing={1}>
            YOUR BEST · CASUAL BOARD, DOESN&apos;T AFFECT RANK
          </Txt>
          <Txt variant="mono" weight={700} size={16} color={colors.brand}>
            {myBest}
          </Txt>
        </View>
      )}

      {!online ? (
        <Empty
          icon="cloud-off-outline"
          title="GLOBAL BOARDS OPENING SOON"
          body="Your best runs are saved on this device. The Ministry's global boards open in a coming update."
        />
      ) : auth.isLoading ? (
        <Loading />
      ) : auth.data !== true ? (
        <View style={styles.center}>
          <Icon name="google-play" size={30} color={colors.brand} />
          <Txt variant="mono" weight={400} size={12} color={colors.onSurfaceSecondary} style={{ textAlign: "center", marginVertical: spacing.md }}>
            Sign in to Google Play Games to see the global board and post your runs.
          </Txt>
          <PrimaryButton testID="board-signin" label="SIGN IN" icon="login" onPress={onSignIn} />
        </View>
      ) : active.isLoading ? (
        <Loading />
      ) : who === "friends" && friends.data?.status === "update" ? (
        <Empty icon="update" title="FRIENDS BOARDS COME WITH 1.0" body="Update Checkpoint: Rush from Google Play to race your friends." />
      ) : who === "friends" && friends.data?.status === "consent" ? (
        <View style={styles.center} testID="friends-consent">
          <Icon name="account-multiple-outline" size={30} color={colors.brand} />
          <Txt variant="mono" weight={400} size={12} color={colors.onSurfaceSecondary} style={{ textAlign: "center", marginVertical: spacing.md }}>
            See how your Play Games friends score. Google asks you once whether Rush may see your friends list; you can change it any time in Play Games.
          </Txt>
          <PrimaryButton testID="friends-allow" label="SHOW MY FRIENDS" icon="account-multiple-check" onPress={onAskFriends} />
        </View>
      ) : who === "friends" && friends.data?.status === "error" ? (
        <Empty icon="cloud-alert" title="FRIENDS BOARD UNAVAILABLE" body="Google Play Games couldn't load your friends just now. Switch to EVERYONE and back to try again." />
      ) : who === "friends" && data.filter((d) => !d.me).length === 0 ? (
        <View style={styles.center} testID="friends-empty">
          <Icon name="account-plus-outline" size={30} color={colors.brand} />
          <Txt variant="mono" weight={400} size={12} color={colors.onSurfaceSecondary} style={{ textAlign: "center", marginVertical: spacing.md }}>
            None of your Play Games friends are on this board yet. Send them the game, or tap a name on the EVERYONE board to add a rival as a friend.
          </Txt>
          <PrimaryButton testID="friends-invite" label="SEND THE GAME" icon="share-variant-outline" onPress={shareApp} />
        </View>
      ) : data.length === 0 ? (
        <Empty icon="inbox-outline" title="NO RECORDS FILED YET" body="Finish a run to put the first name on the board." />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => `${item.rank}-${item.name}`}
          contentContainerStyle={{ paddingBottom: spacing.lg }}
          refreshControl={<RefreshControl refreshing={active.isFetching} onRefresh={() => active.refetch()} tintColor={colors.brand} />}
          ListHeaderComponent={<TableHead />}
          ListFooterComponent={
            profilesAvailable() ? (
              <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} style={{ textAlign: "center", marginTop: spacing.sm }}>
                TAP A NAME TO SEE THEIR PLAY GAMES PROFILE AND ADD A FRIEND
              </Txt>
            ) : null
          }
          renderItem={({ item }) => (
            <Pressable disabled={item.me || !item.playerId || !profilesAvailable()} onPress={() => showProfile(item.playerId)}>
              <Row entry={item} ranked={tab === "ranked"} myCard={myCard} />
            </Pressable>
          )}
        />
      )}

      {online && auth.data === true && (
        <View style={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing.md }}>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <PrimaryButton testID="board-open" label="FULL BOARD" icon="open-in-new" variant="ghost" onPress={() => openPlay(() => showBoard(tab))} style={{ flex: 1 }} />
            {achievementsConfigured() && (
              <PrimaryButton testID="achievements-open" label="ACHIEVEMENTS" icon="trophy-award" variant="ghost" onPress={() => openPlay(() => showAchievements())} style={{ flex: 1 }} />
            )}
          </View>
          {openError && (
            <Txt testID="play-open-error" variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary} style={{ textAlign: "center", marginTop: spacing.sm }}>
              Google Play Games couldn&apos;t open that screen. Check the Play Games sign-in on this phone, then try again.
            </Txt>
          )}
        </View>
      )}
    </View>
  );
}

// Your Ranked tier, the colour ladder, and what the next tier needs.
function RankCard({ best, idx, onCustomize }: { best: number; idx: number; onCustomize: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const next = idx + 1 < TIER_LIST.length ? idx + 1 : null;
  return (
    <View style={styles.rankCard}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <TierBadge index={idx} size="lg" />
        <Pressable onPress={onCustomize} testID="rank-customize" style={styles.customizeBtn}>
          <Icon name="palette-outline" size={14} color={colors.brand} />
          <Txt variant="display" weight={700} size={11} uppercase color={colors.brand} letterSpacing={1}>UNLOCKS</Txt>
        </Pressable>
      </View>
      <View style={styles.ladder}>
        {TIER_LIST.map((t, i) => (
          <View key={t.name} style={[styles.rung, { backgroundColor: t.color, opacity: i <= idx ? 1 : 0.28 }]}>
            <Txt variant="mono" weight={700} size={9} color="#FFFFFF">{Math.max(1, TIER_MIN[i])}+</Txt>
          </View>
        ))}
      </View>
      <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
        {next === 0
          ? `NO RANKED SCORE YET · PLAY A RANKED RUN TO EARN ${TIER_LIST[0].name}`
          : next !== null
          ? `BEST ${best} · ${TIER_LIST[next].name} AT ${TIER_MIN[next]} PROCESSED IN ONE RANKED RUN`
          : `BEST ${best} · TOP TIER REACHED`}
      </Txt>
      <SeasonStrip />
    </View>
  );
}

// Monthly Ranked seasons: this month's best and the last few months' tiers.
function SeasonStrip() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { progress } = usePlayer();
  const today = todayKey();
  const cur = seasonKey(today);
  const best = progress.seasons?.[cur] ?? 0;
  const tier = best > 0 ? rankedTier(best) : null;
  const past = pastSeasons(progress.seasons ?? {}, cur, 5);
  return (
    <View style={styles.season} testID="season-strip">
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Icon name="calendar-star" size={14} color={colors.brand} />
        <Txt variant="display" weight={700} size={12} uppercase color={colors.onSurface} letterSpacing={1} style={{ flex: 1 }}>
          SEASON · {seasonName(cur)}
        </Txt>
        <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
          {seasonDaysLeft(today)} DAYS LEFT
        </Txt>
      </View>
      <Txt variant="mono" weight={700} size={11} color={tier ? tier.color : colors.onSurfaceTertiary}>
        {tier ? `SEASON BEST ${best} · ${tier.name}` : "NO RANKED RUN THIS SEASON YET"}
      </Txt>
      {past.length > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
          {past.map((p) => {
            const t = rankedTier(p.best);
            return (
              <View key={p.key} style={[styles.seasonChip, { borderColor: t.color }]}>
                <Icon name={t.icon as MdiName} size={10} color={t.color} />
                <Txt variant="mono" weight={700} size={9} color={t.color}>
                  {seasonShort(p.key)} · {p.best}
                </Txt>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function TableHead() {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.thead}>
      <Txt variant="display" weight={600} size={10} uppercase color={colors.onSurfaceTertiary} letterSpacing={1} style={{ width: 44 }}>
        RANK
      </Txt>
      <Txt variant="display" weight={600} size={10} uppercase color={colors.onSurfaceTertiary} letterSpacing={1} style={{ flex: 1 }}>
        INSPECTOR
      </Txt>
      <Txt variant="display" weight={600} size={10} uppercase color={colors.onSurfaceTertiary} letterSpacing={1}>
        PROCESSED
      </Txt>
    </View>
  );
}

function Loading() {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.brand} />
      <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceTertiary} style={{ marginTop: spacing.sm }}>
        FETCHING ARCHIVES…
      </Txt>
    </View>
  );
}

function Empty({ icon, title, body }: { icon: MdiName; title: string; body: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.center}>
      <Icon name={icon} size={28} color={colors.onSurfaceTertiary} />
      <Txt variant="mono" weight={700} size={12} color={colors.onSurfaceSecondary} style={{ marginTop: spacing.sm }}>
        {title}
      </Txt>
      <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceTertiary} style={{ marginTop: 4, textAlign: "center" }}>
        {body}
      </Txt>
    </View>
  );
}

// Each row shows the player's card (banner, icon, title) from their score's
// tag. Your own row always shows your current card.
function Row({ entry, ranked, myCard }: { entry: BoardEntry; ranked: boolean; myCard: Card }) {
  const { colors } = useTheme();
  const rank = entry.rank;
  const medal = rank <= 3;
  const medalColor = rank === 1 ? colors.amber : rank === 2 ? "#C0C0C0" : "#CD7F32";
  const tier = ranked ? rankedTier(entry.score) : null;
  const card = entry.me ? myCard : decodeTag(entry.tag) ?? DEFAULT_CARD;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.lg, paddingVertical: 3 }} testID={`rank-row-${rank}`}>
      <View style={{ width: 34, alignItems: "center" }}>
        {medal && <Icon name="medal" size={14} color={medalColor} />}
        <Txt variant="mono" weight={700} size={13} color={medal ? medalColor : colors.onSurfaceSecondary}>
          {rank}
        </Txt>
      </View>
      <View style={{ flex: 1 }}>
        <PlayerBanner
          card={card}
          name={entry.me ? `${entry.name} ‹ YOU` : entry.name}
          highlight={entry.me ? colors.brand : tier ? tier.color : undefined}
          right={
            <View style={{ alignItems: "flex-end", gap: 2 }}>
              <View style={{ backgroundColor: "rgba(0,0,0,0.45)", borderRadius: 3, paddingHorizontal: 6, paddingVertical: 1 }}>
                <Txt variant="mono" weight={700} size={15} color="#FFFFFF">
                  {entry.score}
                </Txt>
              </View>
              {tier && <TierBadge index={tierIndex(entry.score)} size="sm" />}
            </View>
          }
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  tabs: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary,
  },
  tabActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  spans: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  span: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  spanActive: { borderColor: colors.brand },
  note: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  myBest: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  rankCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderTopColor: colors.bevelLight,
    borderLeftColor: colors.bevelLight,
    borderRightColor: colors.bevelDark,
    borderBottomColor: colors.bevelDark,
    borderRadius: radius.sm,
  },
  customizeBtn: { flexDirection: "row", alignItems: "center", gap: 4, padding: 6 },
  ladder: { flexDirection: "row", gap: 3 },
  season: { gap: 4, marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  seasonChip: { flexDirection: "row", alignItems: "center", gap: 3, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 5, paddingVertical: 1 },
  rung: { flex: 1, height: 18, alignItems: "center", justifyContent: "center", borderRadius: 2 },
  thead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    backgroundColor: colors.surfaceSecondary,
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  rowAlt: { backgroundColor: colors.surfaceSecondary },
  rowMe: { borderLeftWidth: 3, borderLeftColor: colors.brand, backgroundColor: colors.surfaceTertiary },
  tierRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 1 },
}));
