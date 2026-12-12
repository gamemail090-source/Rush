// The Supporter pack: a one-time $2.99 purchase (price comes from Google Play
// in the player's currency). Tied to the Google account, so it comes back on
// any device signed in to the same account.
import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Panel } from "@/src/components/Panel";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { usePlayer } from "@/src/state/player";
import { billingAvailable, buySupporter, ownsSupporter, supporterPrice } from "@/src/monetize/billing";
import { haptic } from "@/src/haptics";

const PERKS: { icon: MdiName; title: string; desc: string }[] = [
  { icon: "cancel", title: "NO FORCED ADS", desc: "No ads between runs, ever." },
  { icon: "gift-open-outline", title: "BONUSES WITHOUT ADS", desc: "Claim all three daily bonuses straight away." },
  { icon: "desk", title: "TERRACOTTA DESK", desc: "A Supporter-only desk finish." },
  { icon: "monitor", title: "ALARM RED CRT", desc: "A Supporter-only phosphor colour." },
  { icon: "seal-variant", title: "SUPPORTER SEAL", desc: "A badge on your Inspector File." },
];

export default function Supporter() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { supporter, setSupporter, settings } = usePlayer();
  const [price, setPrice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const available = billingAvailable();

  useEffect(() => {
    supporterPrice().then(setPrice);
  }, []);

  const buy = async () => {
    setBusy(true);
    setNote(null);
    const r = await buySupporter();
    setBusy(false);
    if (r === "purchased" || r === "owned") {
      setSupporter(true);
      haptic("success", settings.haptics);
      setNote(r === "owned" ? "Already yours. Restored." : "Thank you, Inspector.");
    } else if (r === "pending") {
      setNote("Payment pending. The pack unlocks as soon as Google confirms it.");
    } else if (r === "unavailable") {
      setNote("Google Play isn't available right now. Check your connection and try again.");
    } else if (r === "error") {
      setNote("Something went wrong. You haven't been charged.");
    }
  };

  const restore = async () => {
    setBusy(true);
    setNote(null);
    const owned = await ownsSupporter();
    setBusy(false);
    if (owned === null) setNote("Couldn't reach Google Play. Try again in a moment.");
    else {
      setSupporter(owned);
      setNote(owned ? "Supporter pack restored." : "No Supporter pack on this Google account.");
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader title="SUPPORTER PACK" subtitle="ONE-TIME PURCHASE" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }}>
        <View style={styles.hero}>
          <Icon name="seal-variant" size={40} color={colors.brand} />
          <Txt variant="display" weight={700} size={22} uppercase color={colors.onSurface} letterSpacing={2}>
            {supporter ? "YOU'RE A SUPPORTER" : "SUPPORT THE MINISTRY"}
          </Txt>
          <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceTertiary} style={{ textAlign: "center", lineHeight: 17 }}>
            {supporter
              ? "Thank you. Your perks are active on every device signed in to this Google account."
              : "Rush is free. The pack removes ads between runs and adds a few extras. It never changes scores or rank."}
          </Txt>
        </View>

        <Panel title="WHAT YOU GET" icon="format-list-checks">
          {PERKS.map((p, i) => (
            <View key={p.title} style={[styles.perk, i > 0 && styles.perkLine]}>
              <Icon name={p.icon} size={18} color={colors.brand} />
              <View style={{ flex: 1 }}>
                <Txt variant="display" weight={700} size={13} uppercase color={colors.onSurface} letterSpacing={1}>
                  {p.title}
                </Txt>
                <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
                  {p.desc}
                </Txt>
              </View>
              {supporter && <Icon name="check" size={16} color={colors.success} />}
            </View>
          ))}
        </Panel>

        {!supporter && (
          <PrimaryButton
            testID="buy-supporter"
            label={busy ? "…" : price ? `BUY · ${price}` : "BUY"}
            icon="cart-outline"
            size="lg"
            disabled={busy || !available}
            onPress={buy}
          />
        )}
        <PrimaryButton testID="restore-supporter" label="RESTORE PURCHASE" icon="restore" variant="ghost" disabled={busy || !available} onPress={restore} />

        {note && (
          <Txt variant="mono" weight={700} size={11} color={colors.onSurface} style={{ textAlign: "center" }}>
            {note}
          </Txt>
        )}
        {!available && (
          <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary} style={{ textAlign: "center" }}>
            Purchases work in the Google Play version of the game.
          </Txt>
        )}
        <Txt variant="mono" weight={400} size={9} color={colors.onSurfaceTertiary} style={{ textAlign: "center", lineHeight: 14 }}>
          Payment is handled by Google Play. One purchase covers every device on your Google account.
        </Txt>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  hero: {
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderTopColor: colors.bevelLight,
    borderLeftColor: colors.bevelLight,
    borderRightColor: colors.bevelDark,
    borderBottomColor: colors.bevelDark,
    borderRadius: radius.sm,
  },
  perk: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  perkLine: { borderTopWidth: 1, borderTopColor: colors.divider },
}));
