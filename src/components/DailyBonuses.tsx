// Three daily bonuses, unlocked by finishing runs today. Watch a short ad to
// claim each one (Supporters claim straight away). Nothing here affects
// scores, rules or rank.
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { Panel } from "@/src/components/Panel";
import { usePlayer } from "@/src/state/player";
import { todayKey } from "@/src/game/rng";
import { Bonus, BONUSES, bonusStatus, forDay } from "@/src/monetize/schedule";
import { adsAvailable, showRewarded } from "@/src/monetize/ads";
import { haptic } from "@/src/haptics";

export function DailyBonuses() {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const { ads, boosts, supporter, claimBonus, noteAdShown, settings } = usePlayer();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const day = todayKey();
  const today = forDay(ads, day);

  const onClaim = async (b: Bonus) => {
    if (busy) return;
    setNote(null);
    // Supporters skip the ad. Builds without the ads module (web, Expo Go) grant directly for testing.
    if (supporter || !adsAvailable()) {
      claimBonus(b.id);
      haptic("success", settings.haptics);
      return;
    }
    setBusy(b.id);
    const r = await showRewarded();
    setBusy(null);
    if (r === "earned") {
      claimBonus(b.id);
      noteAdShown();
      haptic("success", settings.haptics);
    } else if (r === "unavailable") {
      setNote("No ad available right now. Try again in a minute.");
    }
  };

  const now = Date.now();
  const loanerHours = boosts.loanerUntil > now ? Math.ceil((boosts.loanerUntil - now) / 3600000) : 0;

  return (
    <Panel title="DAILY BONUSES" icon="gift-outline" testID="daily-bonuses">
      <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} style={{ marginBottom: spacing.sm }}>
        {today.runsToday} RUN{today.runsToday === 1 ? "" : "S"} TODAY · NEW BONUSES EVERY DAY
      </Txt>
      {BONUSES.map((b, i) => {
        const st = bonusStatus(ads, day, b);
        const left = Math.max(0, b.runs - today.runsToday);
        return (
          <View key={b.id} style={[styles.row, i > 0 && styles.rowLine]} testID={`bonus-${b.id}`}>
            <View style={[styles.iconBox, st === "ready" && { borderColor: colors.brand }]}>
              <Icon name={b.icon as MdiName} size={18} color={st === "locked" ? colors.onSurfaceTertiary : colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="display" weight={700} size={13} uppercase color={st === "locked" ? colors.onSurfaceTertiary : colors.onSurface} letterSpacing={1}>
                {b.title}
              </Txt>
              <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
                {b.desc}
              </Txt>
            </View>
            {st === "claimed" ? (
              <View style={styles.claimed}>
                <Icon name="check" size={14} color={colors.success} />
                <Txt variant="display" weight={700} size={10} uppercase color={colors.success} letterSpacing={1}>
                  CLAIMED
                </Txt>
              </View>
            ) : st === "locked" ? (
              <Txt variant="mono" weight={700} size={9} color={colors.onSurfaceTertiary} style={styles.lockText}>
                {left} MORE RUN{left === 1 ? "" : "S"}
              </Txt>
            ) : (
              <Pressable testID={`claim-${b.id}`} onPress={() => onClaim(b)} style={styles.claimBtn} disabled={!!busy}>
                <Icon name={supporter ? "gift-open-outline" : "play-box-outline"} size={14} color={colors.onBrand} />
                <Txt variant="display" weight={700} size={11} uppercase color={colors.onBrand} letterSpacing={1}>
                  {busy === b.id ? "…" : supporter ? "CLAIM" : "WATCH AD"}
                </Txt>
              </Pressable>
            )}
          </View>
        );
      })}

      {(boosts.doubleXpRuns > 0 || loanerHours > 0) && (
        <View style={styles.active}>
          <Icon name="flash" size={13} color={colors.brand} />
          <Txt variant="mono" weight={700} size={10} color={colors.brand}>
            {[
              boosts.doubleXpRuns > 0 ? `DOUBLE XP · ${boosts.doubleXpRuns} RUN${boosts.doubleXpRuns === 1 ? "" : "S"} LEFT` : null,
              loanerHours > 0 ? `LOANER DESK · ${loanerHours} H LEFT` : null,
            ]
              .filter(Boolean)
              .join("   ")}
          </Txt>
        </View>
      )}

      {note && (
        <Txt variant="mono" weight={400} size={10} color={colors.error} style={{ marginTop: spacing.sm }}>
          {note}
        </Txt>
      )}

      {!supporter && (
        <Pressable testID="open-supporter" onPress={() => router.push("/supporter")} style={styles.supporterLink}>
          <Icon name="seal-variant" size={15} color={colors.brand} />
          <Txt variant="display" weight={700} size={11} uppercase color={colors.brand} letterSpacing={1} style={{ flex: 1 }}>
            SUPPORTER PACK · NO FORCED ADS, BONUSES WITHOUT ADS
          </Txt>
          <Icon name="chevron-right" size={18} color={colors.brand} />
        </Pressable>
      )}
    </Panel>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.divider },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceTertiary,
  },
  claimBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  claimed: { flexDirection: "row", alignItems: "center", gap: 3 },
  lockText: { textAlign: "right", width: 78 },
  active: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  supporterLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.brand,
    borderRadius: radius.sm,
    borderStyle: "dashed",
  },
}));
