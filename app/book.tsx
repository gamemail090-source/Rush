// The nation book: a page for each of the ten states, stamped VISITOR,
// RESIDENT and CITIZEN as you process their papers correctly, plus the
// Most Wanted page for special crossers caught.
import React from "react";
import { ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { cardsFound, FORGER_CARDS, lastJobOpen } from "@/src/game/forger";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Flag } from "@/src/components/Flag";
import { Face } from "@/src/components/Face";
import { usePlayer } from "@/src/state/player";
import { NATIONS } from "@/src/game/data";
import { NATION_STYLES } from "@/src/game/nations";
import { BOOK_STAMPS, nextStamp, pagesAt, stampFor } from "@/src/game/book";
import { FORGER_SEED, FORGER_UNMASKED_SEED } from "@/src/game/faces";
import { REGULARS, regularName, seenBeats } from "@/src/game/regulars";
import { FERRYMAN_CAUGHT_LINE, LEDGER_PAGES, ledgerPagesFound } from "@/src/game/ferryman";
import { FERRYMAN_SEED } from "@/src/game/generator";

export default function Book() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { progress } = usePlayer();
  const router = useRouter();
  const cards = cardsFound(progress.forgersCaught);
  const citizen = pagesAt(progress.nations, NATIONS, 2);

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader title="NATION BOOK" subtitle={`${citizen} / ${NATIONS.length} CITIZEN STAMPS`} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.md }}>
        <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceTertiary} style={{ lineHeight: 16 }}>
          Every correct call on a nation's passport, visa, diplomatic passport or minor's papers counts toward its page. Stamps at{" "}
          {BOOK_STAMPS.map((b) => `${b.at} (${b.label})`).join(", ")}.
        </Txt>

        {/* Most Wanted */}
        <View style={styles.wantedPage} testID="book-wanted">
          <View style={styles.wantedHead}>
            <Txt variant="display" weight={700} size={16} uppercase color="#7A1E14" letterSpacing={2}>
              MOST WANTED
            </Txt>
            <Face seed={progress.forgerFinale ? FORGER_UNMASKED_SEED : FORGER_SEED} size={34} />
          </View>
          <View style={styles.wantedGrid}>
            <Tally icon="account-search-outline" label="WANTED CAUGHT" value={progress.wantedCaught} />
            <Tally icon="email-alert-outline" label="BRIBES REFUSED" value={progress.bribesRefused} />
            <Tally icon="incognito" label="THE FORGER CAUGHT" value={progress.forgersCaught} />
            <Tally icon="account-switch-outline" label="IMPOSTORS CAUGHT" value={progress.impostorsCaught} />
            <Tally icon="flash" label="SNAP CALLS" value={progress.snaps} />
          </View>

          {/* The Forger's file */}
          <View style={styles.file} testID="forger-file">
            <Txt variant="display" weight={700} size={12} uppercase color="#7A1E14" letterSpacing={1.5}>
              THE FORGER · {progress.forgerFinale ? "CASE CLOSED" : `CALLING CARDS ${cards}/${FORGER_CARDS.length}`}
            </Txt>
            {FORGER_CARDS.map((t, i) => (
              <Txt key={i} variant="mono" weight={400} size={10} color={i < cards ? "#2B211C" : "#9C8C6E"} style={{ lineHeight: 15, fontStyle: i < cards ? "italic" : "normal" }}>
                {i + 1}. {i < cards ? t : "Catch The Forger to find this card."}
              </Txt>
            ))}
            {lastJobOpen(progress.forgersCaught) && (
              <PrimaryButton
                testID="book-last-job"
                label={progress.forgerFinale ? "REPLAY THE LAST JOB" : "THE FORGER'S LAST JOB"}
                icon="incognito"
                onPress={() => router.push("/game?mode=showdown")}
              />
            )}
          </View>
        </View>

        {/* 0.7: the Ferryman's file (the Second Month) */}
        {((progress.ringCaught ?? 0) > 0 || progress.ferrymanCaught) && (
          <View style={styles.wantedPage} testID="book-ferryman">
            <View style={styles.wantedHead}>
              <Txt variant="display" weight={700} size={16} uppercase color="#7A1E14" letterSpacing={2}>
                THE FERRYMAN
              </Txt>
              <Face seed={FERRYMAN_SEED} size={34} />
            </View>
            <Txt variant="display" weight={700} size={12} uppercase color="#7A1E14" letterSpacing={1.5}>
              {progress.ferrymanCaught ? "CASE CLOSED" : `LEDGER PAGES ${ledgerPagesFound(progress.ringCaught ?? 0)}/${LEDGER_PAGES.length}`}
            </Txt>
            {LEDGER_PAGES.map((t, i) => {
              const found = i < ledgerPagesFound(progress.ringCaught ?? 0);
              return (
                <Txt key={i} variant="mono" weight={400} size={10} color={found ? "#2B211C" : "#9C8C6E"} style={{ lineHeight: 15, fontStyle: found ? "italic" : "normal" }}>
                  {found ? t : `Page ${i + 1}: stop a RIVER MARK manifest to find it.`}
                </Txt>
              );
            })}
            {progress.ferrymanCaught && (
              <Txt variant="mono" weight={700} size={10} color="#2B211C" style={{ lineHeight: 15 }}>
                {FERRYMAN_CAUGHT_LINE}
              </Txt>
            )}
          </View>
        )}

        {/* 0.7: the regulars at the window, and the lines of their stories you've seen */}
        <View style={styles.regularsPage} testID="book-regulars">
          <Txt variant="display" weight={700} size={16} uppercase color={colors.brand} letterSpacing={2}>
            REGULARS AT THE WINDOW
          </Txt>
          <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} style={{ lineHeight: 15 }}>
            Eight people cross at Greygate week after week. Each week brings a new line of their story. Find them in Rush, Daily Rush, Shift and Practice.
          </Txt>
          {REGULARS.map((r) => {
            const met = progress.regulars?.[r.id] ?? 0;
            const seen = seenBeats(progress.regularSeen?.[r.id] ?? 0);
            return (
              <View key={r.id} style={styles.regularRow} testID={`regular-${r.id}`}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                  {seen.length ? <Face seed={r.face} size={34} /> : <Icon name="account-question-outline" size={30} color={colors.muted} />}
                  <View style={{ flex: 1 }}>
                    <Txt variant="display" weight={700} size={13} uppercase color={seen.length ? colors.onSurface : colors.muted} letterSpacing={1}>
                      {seen.length ? regularName(r) : "NOT YET MET"}
                    </Txt>
                    <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
                      {seen.length ? `${r.role} · ${r.nation} · MET ${met}×` : `A regular from ${r.nation}`}
                    </Txt>
                  </View>
                  <Txt variant="mono" weight={700} size={10} color={colors.onSurfaceTertiary}>
                    {seen.length}/{r.beats.length}
                  </Txt>
                </View>
                {seen.map((i) => (
                  <Txt key={i} variant="mono" weight={400} size={10} color={colors.onSurfaceSecondary} style={{ lineHeight: 15, fontStyle: "italic" }}>
                    · {r.beats[i].note}
                  </Txt>
                ))}
              </View>
            );
          })}
        </View>

        {NATIONS.map((n) => {
          const st = NATION_STYLES[n];
          const count = progress.nations[n] ?? 0;
          const got = stampFor(count);
          const nx = nextStamp(count);
          const from = got?.at ?? 0;
          const pct = nx ? Math.min(1, (count - from) / (nx.at - from)) : 1;
          return (
            <View key={n} style={styles.page} testID={`book-${n}`}>
              <View style={[styles.cover, { backgroundColor: st.cover }]}>
                <Flag nation={n} width={34} />
                <Txt variant="display" weight={700} size={8} uppercase color={st.coverInk} letterSpacing={1} numberOfLines={2} style={{ textAlign: "center" }}>
                  {st.state}
                </Txt>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.pageHead}>
                  <Txt variant="display" weight={700} size={16} uppercase color={colors.onSurfaceInverse} letterSpacing={1.5}>
                    {n}
                  </Txt>
                  <Txt variant="mono" weight={700} size={13} color={colors.onSurfaceInverse}>
                    {count}
                  </Txt>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.round(pct * 100)}%`, backgroundColor: nx?.color ?? colors.success }]} />
                </View>
                <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceInverse} style={{ opacity: 0.7 }}>
                  {nx ? `${nx.at - count} MORE FOR ${nx.label}` : "PAGE COMPLETE"}
                </Txt>
              </View>
              <View style={styles.stamps}>
                {BOOK_STAMPS.map((b) => {
                  const on = count >= b.at;
                  return (
                    <View key={b.label} style={[styles.stamp, { borderColor: on ? b.color : colors.paperLine, transform: [{ rotate: on ? "-8deg" : "0deg" }] }]}>
                      <Txt variant="display" weight={700} size={7} uppercase color={on ? b.color : colors.paperLine} letterSpacing={0.5}>
                        {b.label}
                      </Txt>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function Tally({ icon, label, value }: { icon: MdiName; label: string; value: number }) {
  const styles = useStyles();
  return (
    <View style={styles.tally}>
      <Icon name={icon} size={16} color="#7A1E14" />
      <Txt variant="mono" weight={700} size={16} color="#2B211C">
        {value}
      </Txt>
      <Txt variant="display" weight={600} size={8} uppercase color="#5B4A2E" letterSpacing={0.5} style={{ textAlign: "center" }}>
        {label}
      </Txt>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  regularsPage: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
  regularRow: { gap: 4, paddingVertical: spacing.xs, borderTopWidth: 1, borderTopColor: colors.divider },
  root: { flex: 1, backgroundColor: colors.surface },
  wantedPage: {
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: "#E8DCC0",
    borderWidth: 1,
    borderColor: "#B9A27A",
    borderRadius: radius.sm,
  },
  wantedHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  wantedGrid: { flexDirection: "row", flexWrap: "wrap", rowGap: spacing.sm },
  tally: { width: "33%", alignItems: "center", gap: 2 },
  file: { gap: 4, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: "#B9A27A" },
  page: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.sm,
    backgroundColor: colors.surfaceInverse,
    borderWidth: 1,
    borderColor: colors.paperLine,
    borderRadius: radius.sm,
  },
  cover: { width: 56, height: 72, alignItems: "center", justifyContent: "center", gap: 4, padding: 3, borderRadius: 3 },
  pageHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  track: { height: 6, backgroundColor: colors.paperLine, borderRadius: 3, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  stamps: { gap: 3 },
  stamp: { borderWidth: 1.5, borderRadius: 3, paddingHorizontal: 3, paddingVertical: 1, alignItems: "center" },
}));
