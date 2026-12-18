// The locker: the banner and its paint, the icon and its emblem colour, the
// title and the frame on your card, plus the handle of your rubber stamp. Your
// card shows on every leaderboard you post to (it rides along in the score's
// tag); the stamp is just for you, in runs.
import React, { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon } from "@/src/components/Icon";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { PlayerBanner, Emblem } from "@/src/components/PlayerBanner";
import { StampBody } from "@/src/components/RubberStamp";
import { usePlayer } from "@/src/state/player";
import { haptic } from "@/src/haptics";
import {
  BANNERS,
  Card,
  effectiveCard,
  effectiveStamp,
  EMBLEMS,
  FRAMES,
  ICONS,
  PAINTS,
  STAMPS,
  stampById,
  TITLES,
  Unlock,
  unlockedSet,
  unlockLabel,
} from "@/src/game/locker";
import { COMMENDATIONS, earnedIds } from "@/src/game/commendations";

type Tab = "banner" | "paint" | "icon" | "emblem" | "frame" | "title" | "stamp";
const TABS: { id: Tab; label: string }[] = [
  { id: "banner", label: "BANNER" },
  { id: "paint", label: "PAINT" },
  { id: "icon", label: "ICON" },
  { id: "emblem", label: "EMBLEM" },
  { id: "frame", label: "FRAME" },
  { id: "title", label: "TITLE" },
  { id: "stamp", label: "STAMP" },
];

// How soon a locked item opens: levels first (lowest first), then Ranked
// tiers, nations, commendations and the Supporter pack.
function soon(u: Unlock): number {
  switch (u.kind) {
    case "level":
      return u.level;
    case "tier":
      return 100 + u.tier;
    case "season":
      return 150 + u.tier;
    case "nation":
      return 200;
    case "commendation":
      return 300;
    case "supporter":
      return 400;
    default:
      return 0;
  }
}

/** What you own first (in the list's order), then what's still to earn, soonest first. */
function arrange<T extends { id: string; unlock: Unlock }>(list: T[], open: Set<string>): { owned: T[]; locked: T[] } {
  const owned = list.filter((x) => open.has(x.id));
  const locked = list.filter((x) => !open.has(x.id)).sort((a, b) => soon(a.unlock) - soon(b.unlock));
  return { owned, locked };
}

function pickRandom<T extends { id: string }>(list: T[], open: Set<string>): string | undefined {
  const ok = list.filter((x) => open.has(x.id));
  return ok.length ? ok[Math.floor(Math.random() * ok.length)].id : undefined;
}

export default function Locker() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { progress, cosmetics, setCosmetics, supporter, settings, setSetting } = usePlayer();
  const [tab, setTab] = useState<Tab>("banner");
  const access = { progress, supporter };
  const card = effectiveCard(cosmetics, access);
  const stamp = stampById(effectiveStamp(cosmetics.stamp, access));
  const open = unlockedSet(access);
  // 1.0: opening the locker clears the NEW tag on home
  React.useEffect(() => {
    if ((settings.seenLocker ?? -1) !== open.size) setSetting("seenLocker", open.size);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open.size]);
  const earned = earnedIds(progress).size;
  const all = [...ICONS, ...BANNERS, ...TITLES, ...PAINTS, ...EMBLEMS, ...FRAMES, ...STAMPS];

  const choose = (u: Unlock, isOpen: boolean, apply: () => void) => {
    if (!isOpen) {
      if (u.kind === "supporter") router.push("/supporter");
      else if (u.kind === "commendation") router.push("/commendations");
      return;
    }
    haptic("select", settings.haptics);
    apply();
  };

  const shuffle = () => {
    haptic("medium", settings.haptics);
    // Paint and emblem colour stay "own" about half the time, so shuffles don't all look repainted.
    setCosmetics({
      banner: pickRandom(BANNERS, open) ?? card.banner,
      icon: pickRandom(ICONS, open) ?? card.icon,
      title: pickRandom(TITLES, open) ?? card.title,
      paint: Math.random() < 0.5 ? "p_own" : pickRandom(PAINTS, open) ?? "p_own",
      emblem: Math.random() < 0.5 ? "e_own" : pickRandom(EMBLEMS, open) ?? "e_own",
      frame: pickRandom(FRAMES, open) ?? "f_none",
    });
  };

  const Lock = ({ u }: { u: Unlock }) => (
    <View style={styles.lockRow}>
      <Icon name="lock" size={10} color={colors.onSurfaceTertiary} />
      <Txt variant="mono" weight={700} size={8} color={colors.onSurfaceTertiary} numberOfLines={2} style={{ flex: 1 }}>
        {unlockLabel(u)}
      </Txt>
    </View>
  );
  const Check = ({ on, locked }: { on: boolean; locked: boolean }) =>
    on ? <Icon name="check-circle" size={20} color="#FFFFFF" /> : locked ? <Icon name="lock" size={16} color="#FFFFFF" /> : null;

  // A row that shows the whole card with one part swapped (banners, paints, frames).
  const CardRow = ({ id, name, u, on, preview, testID }: { id: string; name: string; u: Unlock; on: boolean; preview: Card; testID: string }) => {
    const isOpen = open.has(id);
    return (
      <Pressable testID={testID} onPress={() => choose(u, isOpen, () => setPart(id))} style={!isOpen && styles.locked}>
        <PlayerBanner card={preview} name={name} highlight={on ? colors.brand : undefined} right={<Check on={on} locked={!isOpen} />} />
        {!isOpen && <Lock u={u} />}
      </Pressable>
    );
  };

  // Owned items, then a divider and the ones still to earn (soonest first).
  function sorted<T extends { id: string; unlock: Unlock }>(list: T[], wrap: any, render: (x: T) => React.ReactNode) {
    const { owned, locked } = arrange(list, open);
    return (
      <View style={{ gap: spacing.sm }}>
        {owned.length > 0 && <View style={wrap}>{owned.map(render)}</View>}
        {locked.length > 0 && (
          <View style={styles.divider} testID="locker-to-earn">
            <View style={styles.dividerLine} />
            <Txt variant="display" weight={700} size={10} uppercase color={colors.onSurfaceTertiary} letterSpacing={1.4}>
              STILL TO EARN · {locked.length}
            </Txt>
            <View style={styles.dividerLine} />
          </View>
        )}
        {locked.length > 0 && <View style={wrap}>{locked.map(render)}</View>}
      </View>
    );
  }

  const setPart = (id: string) => {
    if (id.startsWith("b_")) setCosmetics({ banner: id });
    else if (id.startsWith("p_")) setCosmetics({ paint: id });
    else if (id.startsWith("f_")) setCosmetics({ frame: id });
    else if (id.startsWith("i_")) setCosmetics({ icon: id });
    else if (id.startsWith("e_")) setCosmetics({ emblem: id });
    else if (id.startsWith("t_")) setCosmetics({ title: id });
    else if (id.startsWith("s_")) setCosmetics({ stamp: id });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader title="LOCKER" subtitle={`${all.filter((x) => open.has(x.id)).length} / ${all.length} UNLOCKED`} />
      <ScrollView stickyHeaderIndices={[0]} contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        {/* pinned: the card as it is now, and the tabs */}
        <View style={styles.pinned}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <PlayerBanner card={card} name="YOUR CARD" size="card" testID="locker-preview" />
            </View>
            {tab === "stamp" && (
              <View testID="stamp-preview">
                <StampBody verdict="clear" color={colors.success} handle={stamp} compact />
              </View>
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {TABS.map((t) => (
              <Pressable key={t.id} testID={`locker-tab-${t.id}`} onPress={() => setTab(t.id)} style={[styles.tab, tab === t.id && styles.tabOn]}>
                <Txt variant="display" weight={700} size={11} uppercase color={tab === t.id ? colors.onBrand : colors.onSurface} letterSpacing={1.2}>
                  {t.label}
                </Txt>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingTop: spacing.sm }}>
          <View style={styles.links}>
            <Pressable testID="locker-shuffle" onPress={shuffle} style={styles.link}>
              <Icon name="shuffle-variant" size={16} color={colors.brand} />
              <Txt variant="display" weight={700} size={12} uppercase color={colors.onSurface} letterSpacing={1}>
                SHUFFLE
              </Txt>
            </Pressable>
            <Pressable testID="open-commendations" onPress={() => router.push("/commendations")} style={styles.link}>
              <Icon name="medal-outline" size={16} color={colors.brand} />
              <Txt variant="display" weight={700} size={12} uppercase color={colors.onSurface} letterSpacing={1}>
                {earned}/{COMMENDATIONS.length}
              </Txt>
            </Pressable>
            <Pressable testID="open-desk" onPress={() => router.push("/customize")} style={styles.link}>
              <Icon name="desk" size={16} color={colors.brand} />
              <Txt variant="display" weight={700} size={12} uppercase color={colors.onSurface} letterSpacing={1}>
                DESK
              </Txt>
            </Pressable>
          </View>

          <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} style={{ lineHeight: 15 }}>
            {tab === "stamp"
              ? "The handle of the stamp you swing in runs. Only you see it."
              : tab === "paint"
                ? "Paint recolours whichever banner you choose."
                : tab === "emblem"
                  ? "The colour behind your icon. Ranked tiers add metal rings."
                  : "Your card shows on the leaderboards. On a board it updates the next time you post a new best there."}
          </Txt>

          {tab === "banner" && (
            sorted(BANNERS, { gap: spacing.sm }, (b) => (
              <CardRow key={b.id} id={b.id} name={b.name} u={b.unlock} on={card.banner === b.id} preview={{ ...card, banner: b.id, paint: "p_own" }} testID={`banner-${b.id}`} />
            ))
          )}

          {tab === "paint" && (
            sorted(PAINTS, { gap: spacing.sm }, (p) => (
              <CardRow key={p.id} id={p.id} name={p.name} u={p.unlock} on={card.paint === p.id} preview={{ ...card, paint: p.id }} testID={`paint-${p.id}`} />
            ))
          )}

          {tab === "frame" && (
            sorted(FRAMES, { gap: spacing.sm }, (f) => (
              <CardRow key={f.id} id={f.id} name={f.name} u={f.unlock} on={card.frame === f.id} preview={{ ...card, frame: f.id }} testID={`frame-${f.id}`} />
            ))
          )}

          {tab === "icon" && (
            sorted(ICONS, styles.grid, (i) => {
                const isOpen = open.has(i.id);
                const on = card.icon === i.id;
                return (
                  <Pressable
                    key={i.id}
                    testID={`icon-${i.id}`}
                    onPress={() => choose(i.unlock, isOpen, () => setPart(i.id))}
                    style={[styles.cell, on && styles.cellOn, !isOpen && styles.locked]}
                  >
                    <Emblem id={i.id} emblem={card.emblem} size={40} />
                    <Txt variant="display" weight={700} size={9} uppercase color={colors.onSurface} letterSpacing={0.5} numberOfLines={1}>
                      {i.name}
                    </Txt>
                    {!isOpen && <Lock u={i.unlock} />}
                  </Pressable>
                );
            })
          )}

          {tab === "emblem" && (
            sorted(EMBLEMS, styles.grid, (e) => {
                const isOpen = open.has(e.id);
                const on = card.emblem === e.id;
                return (
                  <Pressable
                    key={e.id}
                    testID={`emblem-${e.id}`}
                    onPress={() => choose(e.unlock, isOpen, () => setPart(e.id))}
                    style={[styles.cell, on && styles.cellOn, !isOpen && styles.locked]}
                  >
                    <Emblem id={card.icon} emblem={e.id} size={40} />
                    <Txt variant="display" weight={700} size={9} uppercase color={colors.onSurface} letterSpacing={0.5} numberOfLines={1}>
                      {e.name}
                    </Txt>
                    {!isOpen && <Lock u={e.unlock} />}
                  </Pressable>
                );
            })
          )}

          {tab === "stamp" && (
            sorted(STAMPS, styles.grid, (st) => {
                const isOpen = open.has(st.id);
                const on = stamp.id === st.id;
                return (
                  <Pressable
                    key={st.id}
                    testID={`stamp-${st.id}`}
                    onPress={() => choose(st.unlock, isOpen, () => setPart(st.id))}
                    style={[styles.cell, on && styles.cellOn, !isOpen && styles.locked]}
                  >
                    <StampBody verdict="clear" color={colors.success} handle={st} compact />
                    <Txt variant="display" weight={700} size={9} uppercase color={colors.onSurface} letterSpacing={0.5} numberOfLines={1}>
                      {st.name}
                    </Txt>
                    {!isOpen && <Lock u={st.unlock} />}
                  </Pressable>
                );
            })
          )}

          {tab === "title" && (
            sorted(TITLES, { gap: spacing.xs }, (t) => {
                const isOpen = open.has(t.id);
                const on = card.title === t.id;
                return (
                  <Pressable
                    key={t.id}
                    testID={`title-${t.id}`}
                    onPress={() => choose(t.unlock, isOpen, () => setPart(t.id))}
                    style={[styles.titleRow, on && styles.cellOn, !isOpen && styles.locked]}
                  >
                    <View style={{ flex: 1 }}>
                      <Txt variant="display" weight={700} size={13} uppercase color={colors.onSurface} letterSpacing={1.2}>
                        {t.text}
                      </Txt>
                      {!isOpen && <Lock u={t.unlock} />}
                    </View>
                    {on && <Icon name="check-circle" size={18} color={colors.brand} />}
                  </Pressable>
                );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  pinned: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  links: { flexDirection: "row", gap: spacing.sm },
  link: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
  },
  tabs: { flexDirection: "row", gap: spacing.xs },
  tab: {
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  tabOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  divider: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.xs },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.surfaceTertiary },
  cell: {
    width: "31%",
    alignItems: "center",
    gap: 4,
    padding: spacing.sm,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  cellOn: { borderColor: colors.brand },
  locked: { opacity: 0.5 },
  lockRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
}));
