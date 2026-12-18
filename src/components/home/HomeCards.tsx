// 1.0 home: the smaller posters and cards pinned on the guardroom wall.
import React from "react";
import { Pressable, View, ViewStyle } from "react-native";
import { useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { Face } from "@/src/components/Face";
import { TIER_LIST, TIER_MIN, tierIndex } from "@/src/game/scoring";
import type { Postcard } from "@/src/game/postcards";

const shadow: ViewStyle = { shadowColor: "#000", shadowOpacity: 0.45, shadowRadius: 8, shadowOffset: { width: 0, height: 5 }, elevation: 5 };

/** A drawing pin at the top of a card. */
function Pin({ color }: { color: string }) {
  return <View style={{ position: "absolute", top: -5, alignSelf: "center", width: 12, height: 12, borderRadius: 6, backgroundColor: color, borderBottomWidth: 2, borderBottomColor: "rgba(0,0,0,0.35)" }} />;
}

/** The career (First/Second Month) as a WANTED notice. */
export function CareerCard({ title, sub, line, faceSeed, onPress }: { title: string; sub: string; line: string; faceSeed: number; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable testID="nav-career" onPress={onPress} style={[{ flex: 1.1, backgroundColor: "#E6D7B4", padding: 10, paddingBottom: 12, alignItems: "center", gap: 4, transform: [{ rotate: "-2deg" }] }, shadow]}>
      <Pin color={colors.posterRed} />
      <Txt variant="poster" weight={700} size={22} color="#7A1E14" letterSpacing={3}>WANTED</Txt>
      <View style={{ backgroundColor: "#D2C298", padding: 4 }}>
        <Face seed={faceSeed} size={64} />
      </View>
      <Txt variant="poster" weight={700} size={14} color={colors.posterInk} letterSpacing={1} style={{ textAlign: "center" }}>{title}</Txt>
      <Txt variant="type" weight={700} size={10} color="#5B4A2E" style={{ textAlign: "center" }}>{line}</Txt>
      <Txt variant="type" weight={400} size={10} color="#5B4A2E" style={{ textAlign: "center" }}>{sub}</Txt>
    </Pressable>
  );
}

/** A small duty poster (Rush, Shift, Practice). */
export function ModePoster({ testID, kicker, title, note, tone, tilt, onPress, children }: { testID: string; kicker: string; title: string; note: string; tone: "cream" | "green" | "blue"; tilt: number; onPress: () => void; children?: React.ReactNode }) {
  const { colors } = useTheme();
  const bg = tone === "cream" ? colors.posterCream : tone === "green" ? colors.posterGreen : colors.posterBlue;
  const ink = tone === "cream" ? colors.posterInk : colors.posterCream;
  return (
    <Pressable testID={testID} onPress={onPress} style={[{ flex: 1, backgroundColor: bg, padding: 11, justifyContent: "space-between", transform: [{ rotate: `${tilt}deg` }] }, shadow]}>
      <Txt variant="type" weight={700} size={10} color={tone === "cream" ? colors.posterRed : colors.posterCream} letterSpacing={1}>{kicker}</Txt>
      <Txt variant="poster" weight={700} size={30} color={ink} letterSpacing={1} style={{ lineHeight: 34 }}>{title}</Txt>
      <Txt variant="type" weight={700} size={10} color={ink} style={{ opacity: 0.85 }}>{note}</Txt>
      {children}
    </Pressable>
  );
}

/** Ranked as a ladder of the five tiers, with the player's place marked. */
export function RankedLadder({ best, seasonLine, reward, onPress, children }: { best: number; seasonLine: string; reward?: string | null; onPress: () => void; children?: React.ReactNode }) {
  const { colors } = useTheme();
  const t = tierIndex(best);
  const next = t + 1 < TIER_LIST.length ? TIER_MIN[t + 1] : null;
  return (
    <Pressable testID="mode-ranked" onPress={onPress} style={[{ backgroundColor: colors.posterInk, padding: 12, paddingHorizontal: 14, borderTopWidth: 6, borderTopColor: colors.brass, gap: 8, transform: [{ rotate: "0.6deg" }] }, shadow]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
        <Txt variant="poster" weight={700} size={24} color={colors.posterCream} letterSpacing={3}>RANKED</Txt>
        <Txt variant="type" weight={700} size={10} color={colors.brass} testID="season-tag">{seasonLine}</Txt>
      </View>
      <View style={{ flexDirection: "row", gap: 4 }}>
        {TIER_LIST.map((tier, i) => (
          <View key={tier.name} style={{ flex: 1, height: 10, backgroundColor: tier.color, opacity: i <= t ? 1 : 0.35, borderWidth: i === t ? 2 : 0, borderColor: colors.posterCream }} />
        ))}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {TIER_LIST.map((tier, i) => (
          <Txt key={tier.name} variant="type" weight={700} size={9} color={i === t ? colors.posterCream : colors.screenDim}>
            {i === t ? `${tier.name} · ${best}` : tier.name}
          </Txt>
        ))}
      </View>
      <Txt variant="type" weight={700} size={11} color={colors.posterCream}>
        {t < 0 ? "One shared dossier a day. Three strikes. Your rank comes from here." : next !== null ? `${next - best} more to ${TIER_LIST[t + 1].name}.` : "Top of the ladder. Hold it this season."}
      </Txt>
      {reward && (
        <Txt variant="type" weight={700} size={10} color={colors.brass} testID="season-reward">
          SEASON REWARD · {reward}
        </Txt>
      )}
      {children}
    </Pressable>
  );
}

/** A postcard from a regular. */
export function PostcardCard({ card }: { card: Postcard }) {
  const { colors } = useTheme();
  return (
    <View testID="postcard" style={[{ marginHorizontal: 6, flexDirection: "row", gap: 10, backgroundColor: "#F5EFDF", padding: 12, transform: [{ rotate: "-1.5deg" }] }, shadow]}>
      <View style={{ flex: 1, gap: 4 }}>
        <Txt variant="type" weight={700} size={9} color={colors.posterRed} letterSpacing={1}>POSTCARD · FROM A REGULAR</Txt>
        <Txt variant="type" weight={400} size={13} color={colors.posterInk} style={{ lineHeight: 18 }}>“{card.text}”</Txt>
      </View>
      <View style={{ alignItems: "center", gap: 4 }}>
        <View style={{ width: 54, height: 64, borderWidth: 2, borderStyle: "dashed", borderColor: colors.posterRed, alignItems: "center", justifyContent: "flex-end", backgroundColor: "#E6D7B4", overflow: "hidden" }}>
          <Face seed={card.regular.face} size={48} />
        </View>
        <Txt variant="type" weight={700} size={8} color="#5B4A2E">{card.from}</Txt>
      </View>
    </View>
  );
}

/** The brass bar of main links at the foot of the home screen. */
export function BrassNav({ items }: { items: { icon: MdiName; label: string; onPress: () => void; testID: string; tag?: string }[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", backgroundColor: colors.brassDark, borderTopWidth: 2, borderTopColor: colors.brass, paddingVertical: 6 }}>
      {items.map((it) => (
        <Pressable key={it.testID} testID={it.testID} onPress={it.onPress} style={{ flex: 1, alignItems: "center", gap: 2, paddingVertical: 4 }}>
          <Icon name={it.icon} size={21} color={colors.posterCream} />
          <Txt variant="poster" weight={600} size={11} color={colors.posterCream} letterSpacing={1.5}>{it.label}</Txt>
          {it.tag && (
            <View style={{ position: "absolute", top: 0, right: "18%", backgroundColor: colors.posterRed, paddingHorizontal: 4, borderRadius: 2 }}>
              <Txt variant="type" weight={700} size={8} color={colors.posterCream}>{it.tag}</Txt>
            </View>
          )}
        </Pressable>
      ))}
    </View>
  );
}

/** 1.0: the event poster (weekend event, season end, launch). */
export function EventPoster({ info, onPress }: { info: { kicker: string; title: string; line: string; tone: "red" | "ink" | "teal" | "blue"; icon: string }; onPress: () => void }) {
  const { colors } = useTheme();
  const bg = info.tone === "red" ? colors.posterRed : info.tone === "teal" ? colors.posterTeal : info.tone === "blue" ? colors.posterBlue : colors.posterInk;
  return (
    <Pressable testID="event-poster" onPress={onPress} style={[{ backgroundColor: bg, padding: 14, gap: 6, transform: [{ rotate: "1deg" }], borderTopWidth: 6, borderTopColor: colors.brass }, shadow]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name={info.icon as MdiName} size={18} color={colors.posterCream} />
        <Txt variant="type" weight={700} size={10} color={colors.posterCream} letterSpacing={1}>{info.kicker}</Txt>
      </View>
      <Txt variant="poster" weight={700} size={28} color={colors.posterCream} letterSpacing={1} style={{ lineHeight: 32 }}>{info.title}</Txt>
      <Txt variant="type" weight={700} size={11} color={colors.posterCream} style={{ opacity: 0.9 }}>{info.line}</Txt>
    </Pressable>
  );
}
