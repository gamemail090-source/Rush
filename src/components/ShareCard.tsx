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

const PAPER = "#EFE3C4"; // posterCream
const INK = "#1E1A16"; // posterInk
const FAINT = "#7A705E";
const RED = "#B5302A"; // posterRed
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

  // 1.0: printed as a Ministry run report — red poster band, Oswald numerals,
  // typewritten lines and a rubber-stamped medal or tier.
  return (
    <View ref={ref} collapsable={false} style={{ width: 320, backgroundColor: PAPER, borderWidth: 3, borderColor: INK }}>
      <View style={{ backgroundColor: RED, paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt variant="poster" weight={700} size={17} color={PAPER} letterSpacing={2.5}>CHECKPOINT: RUSH</Txt>
        <Icon name="passport" size={20} color={PAPER} />
      </View>
      <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Txt variant="type" weight={700} size={10} color={FAINT}>FORM 7-R · GREYGATE</Txt>
          <Txt variant="type" weight={700} size={10} color={FAINT}>
            {cfg.label}{s.mode === "daily" && s.dayKey ? ` · ${s.dayKey}` : ""}
          </Txt>
        </View>
        <View style={{ height: 2, backgroundColor: INK, marginVertical: 10 }} />

        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
          <View style={{ flexShrink: 1 }}>
            <Txt variant="poster" weight={700} size={60} color={INK} style={{ lineHeight: 66 }}>{big}</Txt>
            <Txt variant="type" weight={700} size={10} color={FAINT}>{unit}</Txt>
          </View>
          {badge && (
            <View
              style={{
                alignItems: "center",
                justifyContent: "center",
                width: 92,
                height: 92,
                borderRadius: 46,
                borderWidth: 3,
                borderColor: badge.color,
                transform: [{ rotate: "-12deg" }],
                opacity: 0.92,
              }}
            >
              <Icon name={badge.icon as MdiName} size={24} color={badge.color} />
              <Txt variant="poster" weight={700} size={11} color={badge.color} letterSpacing={1} style={{ textAlign: "center" }}>
                {badge.label}
              </Txt>
            </View>
          )}
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 3, marginTop: 14 }}>
          {shown.map((r, i) => (
            <View key={i} style={{ width: 12, height: 12, borderRadius: 2, backgroundColor: squareColor(r) }} />
          ))}
          {more > 0 && <Txt variant="type" weight={700} size={10} color={FAINT}>+{more}</Txt>}
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 12 }}>
          <Txt variant="type" weight={700} size={12} color={INK}>{Math.round(s.accuracy * 100)}% RIGHT</Txt>
          <Txt variant="type" weight={700} size={12} color={INK}>BEST STREAK {s.maxStreak}</Txt>
        </View>
        {name ? (
          <Txt variant="type" weight={400} size={11} color={FAINT} style={{ marginTop: 4 }}>INSPECTOR {name.toUpperCase()}</Txt>
        ) : null}

        <View style={{ height: 1, backgroundColor: FAINT, marginVertical: 10, opacity: 0.6 }} />
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Txt variant="type" weight={400} size={10} color={FAINT}>Free on Google Play</Txt>
          <Txt variant="poster" weight={700} size={13} color={RED} letterSpacing={1.5}>CAN YOU BEAT IT?</Txt>
        </View>
      </View>
    </View>
  );
});
