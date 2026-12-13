// 0.7: the run card shown in the SHARE sheet and saved as the shared picture.
// Fixed paper colours (not the theme) so the picture looks the same for everyone.
import React, { forwardRef } from "react";
import { View } from "react-native";
import { Txt } from "./Txt";
import { Icon, MdiName } from "./Icon";
import type { CaseResult, RunSummary } from "@/src/game/types";
import { MODES } from "@/src/game/modes";
import { medalFor } from "@/src/game/daily";
import { rankedTier } from "@/src/game/scoring";

const PAPER = "#EFE7D3";
const INK = "#2B2620";
const FAINT = "#7A705E";
const RED = "#A8322A";
const GREEN = "#3F7A4A";
const AMBER = "#C08A2B";
const GREY = "#B9AE95";

export const SHARE_GRID_MAX = 60;

/** Square colours for the run strip: right, half-right, wrong, out of time. */
export function squareColor(r: Pick<CaseResult, "outcome" | "decision">): string {
  if (r.decision === "timeout") return GREY;
  if (r.outcome === "correct") return GREEN;
  if (r.outcome === "partial") return AMBER;
  return RED;
}

export const ShareCard = forwardRef<View, { summary: RunSummary; name?: string }>(function ShareCard({ summary: s, name }, ref) {
  const cfg = MODES[s.mode];
  const count = cfg.scoring === "count";
  const medal = s.mode === "daily" ? medalFor(s.score) : null;
  const tier = s.mode === "ranked" && s.score > 0 ? rankedTier(s.score) : null;
  const shown = s.results.slice(0, SHARE_GRID_MAX);
  const more = s.results.length - shown.length;
  const big = s.mode === "career" && s.careerDay ? `${"★".repeat(s.stars ?? 0)}${"☆".repeat(3 - (s.stars ?? 0))}` : String(count ? s.processed : s.score);
  const unit = s.mode === "career" && s.careerDay ? `FIRST MONTH · DAY ${s.careerDay}` : count ? "CROSSERS PROCESSED" : "POINTS";
  const badge: { label: string; color: string; icon: string } | null = medal
    ? { label: `${medal.label} MEDAL`, color: medal.color, icon: medal.icon }
    : tier
      ? { label: tier.name, color: tier.color, icon: tier.icon }
      : null;

  return (
    <View ref={ref} collapsable={false} style={{ width: 320, backgroundColor: PAPER, padding: 18, borderWidth: 3, borderColor: INK }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt variant="display" weight={700} size={15} color={INK} letterSpacing={2}>CHECKPOINT: RUSH</Txt>
        <Icon name="passport" size={20} color={INK} />
      </View>
      <Txt variant="mono" weight={500} size={10} color={FAINT} letterSpacing={1}>
        GREYGATE · {cfg.label}{s.mode === "daily" && s.dayKey ? ` · ${s.dayKey}` : ""}
      </Txt>
      <View style={{ height: 2, backgroundColor: INK, marginVertical: 12 }} />

      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
        <View>
          <Txt variant="display" weight={700} size={52} color={INK} style={{ lineHeight: 56 }}>{big}</Txt>
          <Txt variant="mono" weight={700} size={10} color={FAINT} letterSpacing={1}>{unit}</Txt>
        </View>
        {badge && (
          <View style={{ alignItems: "center", borderWidth: 2, borderColor: badge.color, paddingHorizontal: 8, paddingVertical: 6, transform: [{ rotate: "-6deg" }] }}>
            <Icon name={badge.icon as MdiName} size={22} color={badge.color} />
            <Txt variant="display" weight={700} size={11} color={badge.color} letterSpacing={1}>{badge.label}</Txt>
          </View>
        )}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 3, marginTop: 14 }}>
        {shown.map((r, i) => (
          <View key={i} style={{ width: 12, height: 12, backgroundColor: squareColor(r) }} />
        ))}
        {more > 0 && <Txt variant="mono" weight={700} size={10} color={FAINT}>+{more}</Txt>}
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 12 }}>
        <Txt variant="mono" weight={700} size={11} color={INK}>{Math.round(s.accuracy * 100)}% RIGHT</Txt>
        <Txt variant="mono" weight={700} size={11} color={INK}>BEST STREAK {s.maxStreak}</Txt>
      </View>
      {name ? (
        <Txt variant="mono" weight={500} size={10} color={FAINT} style={{ marginTop: 4 }}>INSPECTOR {name.toUpperCase()}</Txt>
      ) : null}

      <View style={{ height: 1, backgroundColor: FAINT, marginVertical: 10, opacity: 0.6 }} />
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt variant="mono" weight={500} size={10} color={FAINT}>Free on Google Play</Txt>
        <Txt variant="display" weight={700} size={10} color={RED} letterSpacing={1}>CAN YOU BEAT IT?</Txt>
      </View>
    </View>
  );
});
