// The player's card: banner pattern (in its paint), icon emblem, name, title
// and frame. Used on the leaderboard rows, the home screen, the locker and the
// results.
import React from "react";
import { View, ViewStyle } from "react-native";
import { Txt } from "./Txt";
import { Icon, MdiName } from "./Icon";
import { Flag } from "./Flag";
import { BannerItem, Card, emblemById, frameById, FrameItem, iconById, paintedBanner, titleById } from "@/src/game/locker";

const abs: ViewStyle = { position: "absolute" };
const fill: ViewStyle = { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 };
// Patterns repeat across the widest card we draw (tablets are capped at 560dp).
const MAX_W = 560;

// Patterns that would sit under the name live in a zone on the right that
// fades in from nothing, so the emblem, name and title always sit on the plain
// base colour. ZONE is that zone's width in card heights.
const ZONE = 4.2;
const ramp = (x: number) => Math.max(0, Math.min(1, x)); // 0..1 across the fade

function RightZone({ h, children, w = ZONE }: { h: number; children: React.ReactNode; w?: number }) {
  return <View style={[abs, { right: 0, top: 0, bottom: 0, width: h * w, overflow: "hidden" }]}>{children}</View>;
}

function Pattern({ b, h }: { b: BannerItem; h: number }) {
  const [base, accent = base, third] = b.colors;
  const zw = h * ZONE;
  switch (b.pattern) {
    case "bands": {
      // The other colours run as stripes along the bottom, so the name and
      // title always sit on the main colour and stay readable.
      const rest = b.colors.slice(1);
      const t = Math.max(3, Math.round(h * 0.09));
      return (
        <View style={[abs, { left: 0, right: 0, bottom: 0 }]}>
          {rest.map((c, i) => (
            <View key={i} style={{ height: t, backgroundColor: c }} />
          ))}
        </View>
      );
    }
    case "hazard": {
      // a strip of hazard tape across the right-hand end
      const w = h * 1.5;
      return (
        <View style={[abs, { right: 0, top: 0, bottom: 0, width: w, overflow: "hidden", backgroundColor: third ?? base }]}>
          {Array.from({ length: 9 }).map((_, i) => (
            <View key={i} style={[abs, { left: i * (h / 3.2) - h * 0.6, top: -h, width: h / 6.4, height: h * 3, backgroundColor: accent, transform: [{ rotate: "35deg" }] }]} />
          ))}
          <View style={[abs, { left: 0, top: 0, bottom: 0, width: 3, backgroundColor: accent }]} />
        </View>
      );
    }
    case "chevron": {
      // three chevrons pointing on, at the right-hand end
      const c = h * 0.46;
      return (
        <RightZone h={h} w={2.2}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[
                abs,
                {
                  right: h * 0.35 + (2 - i) * c * 0.62,
                  top: (h - c) / 2,
                  width: c,
                  height: c,
                  borderTopWidth: Math.max(3, h * 0.08),
                  borderRightWidth: Math.max(3, h * 0.08),
                  borderColor: i === 2 ? third ?? accent : accent,
                  opacity: 0.45 + i * 0.25,
                  transform: [{ rotate: "45deg" }],
                },
              ]}
            />
          ))}
        </RightZone>
      );
    }
    case "border":
      return <View style={[abs, { left: 3, right: 3, top: 3, bottom: 3, borderWidth: 1.5, borderColor: accent, borderRadius: 2 }]} />;
    case "dots": {
      // a starfield that thickens towards the right
      const step = Math.max(7, h / 5);
      const cols = Math.ceil(zw / step);
      const rows = Math.ceil(h / step);
      return (
        <RightZone h={h}>
          {Array.from({ length: rows }).map((_, r) => (
            <View key={r} style={{ flexDirection: "row", height: step, alignItems: "center", marginLeft: r % 2 ? step / 2 : 0 }}>
              {Array.from({ length: cols }).map((_, i) => {
                const big = (i * 7 + r * 3) % 5 === 0;
                const d = big ? 2.6 : 1.5;
                return <View key={i} style={{ width: step, alignItems: "center" }}><View style={{ width: d, height: d, borderRadius: 2, backgroundColor: accent, opacity: 0.85 * ramp(i / (cols * 0.45)) }} /></View>;
              })}
            </View>
          ))}
        </RightZone>
      );
    }
    case "split":
      return <View style={[abs, { right: -h * 0.6, top: -h, width: h * 2.2, height: h * 3, backgroundColor: accent, transform: [{ rotate: "25deg" }] }]} />;
    case "flag": {
      // the nation's own flag on the right, on a dark plate, with a slanted
      // edge; the name stays on the plate
      const fw = h * 1.9;
      return (
        <View style={[abs, { right: 0, top: 0, bottom: 0, width: fw + h * 0.5, overflow: "hidden" }]}>
          <View style={[abs, { right: 0, top: 0 }]}>
            <Flag nation={b.name} width={fw} height={h} />
          </View>
          {/* slanted edge, in the plate colour */}
          <View style={[abs, { left: -h * 0.05, top: -h, width: h * 0.55, height: h * 3, backgroundColor: base, transform: [{ rotate: "14deg" }] }]} />
          <View style={[abs, { left: h * 0.42, top: -h, width: 2, height: h * 3, backgroundColor: accent, opacity: 0.8, transform: [{ rotate: "14deg" }] }]} />
        </View>
      );
    }
    case "rays": {
      // a sunburst rising from the right-hand end
      return (
        <RightZone h={h} w={3}>
          {[-60, -40, -20, 0, 20, 40, 60].map((deg, i) => (
            <View
              key={i}
              style={[abs, { right: -h * 1.6, top: h / 2 - 2, width: h * 3.4, height: i % 2 ? 3 : 5, backgroundColor: third ?? accent, opacity: i % 2 ? 0.35 : 0.55, transform: [{ rotate: `${deg}deg` }] }]}
            />
          ))}
          <View style={[abs, { right: -h * 0.35, top: h * 0.15, width: h * 0.7, height: h * 0.7, borderRadius: h, backgroundColor: third ?? accent, opacity: 0.8 }]} />
        </RightZone>
      );
    }
    case "checker": {
      const c = Math.round(h / 3);
      const cols = Math.ceil(zw / c);
      return (
        <RightZone h={h}>
          {[0, 1, 2, 3].map((r) => (
            <View key={r} style={{ flexDirection: "row", height: c }}>
              {Array.from({ length: cols }).map((_, i) => (
                <View key={i} style={{ width: c, height: c, backgroundColor: (i + r) % 2 ? accent : "transparent", opacity: 0.55 * ramp(i / (cols * 0.5)) }} />
              ))}
            </View>
          ))}
        </RightZone>
      );
    }
    case "pinstripe": {
      const cols = Math.ceil(zw / 7);
      return (
        <RightZone h={h}>
          <View style={[fill, { flexDirection: "row", gap: 6, paddingLeft: 3 }]}>
            {Array.from({ length: cols }).map((_, i) => (
              <View key={i} style={{ width: i % 4 === 3 ? 2 : 1, backgroundColor: accent, opacity: 0.6 * ramp(i / (cols * 0.45)) }} />
            ))}
          </View>
        </RightZone>
      );
    }
    case "lines":
      return (
        <View style={[fill, { justifyContent: "space-evenly", opacity: 0.4 }]}>
          {Array.from({ length: Math.max(4, Math.round(h / 5)) }).map((_, i) => (
            <View key={i} style={{ height: 1, backgroundColor: accent, marginLeft: i % 2 ? h * 0.6 : 0 }} />
          ))}
        </View>
      );
    case "barcode": {
      const bars = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 2, 3, 1, 2, 4, 1, 1, 2, 1, 3, 2, 1, 1];
      return (
        <View style={[abs, { right: h * 0.2, top: h * 0.15, bottom: h * 0.15, flexDirection: "row", gap: 2, opacity: 0.55 }]}>
          {bars.map((w, i) => (
            <View key={i} style={{ width: w, backgroundColor: accent }} />
          ))}
        </View>
      );
    }
    case "diamond": {
      const d = Math.round(h / 4.5);
      const cols = Math.ceil(zw / (d * 1.6));
      return (
        <RightZone h={h}>
          {[0, 1, 2, 3, 4].map((r) => (
            <View key={r} style={{ flexDirection: "row", height: d * 1.1, marginLeft: r % 2 ? d * 0.8 : 0 }}>
              {Array.from({ length: cols }).map((_, i) => (
                <View key={i} style={{ width: d * 0.6, height: d * 0.6, marginRight: d, backgroundColor: accent, opacity: 0.5 * ramp(i / (cols * 0.5)), transform: [{ rotate: "45deg" }] }} />
              ))}
            </View>
          ))}
        </RightZone>
      );
    }
    case "seal":
      return (
        <View style={[abs, { right: -h * 0.25, top: -h * 0.2, width: h * 1.4, height: h * 1.4, borderRadius: h, backgroundColor: accent, opacity: 0.85, alignItems: "center", justifyContent: "center" }]}>
          <View style={{ width: h * 1.05, height: h * 1.05, borderRadius: h, borderWidth: 2, borderColor: base, opacity: 0.6, borderStyle: "dashed" }} />
        </View>
      );
    case "corner":
      return <View style={[abs, { right: -h * 0.45, top: -h * 0.45, width: h * 0.9, height: h * 0.9, backgroundColor: accent, transform: [{ rotate: "45deg" }] }]} />;
    default:
      return null;
  }
}

/** The frame round the card, drawn on top of the banner. */
function Frame({ f }: { f: FrameItem }) {
  const c = f.color;
  switch (f.style) {
    case "line":
      return <View pointerEvents="none" style={[fill, { borderWidth: 1.5, borderColor: c, borderRadius: 4 }]} />;
    case "thick":
      return <View pointerEvents="none" style={[fill, { borderWidth: 3, borderColor: c, borderRadius: 4 }]} />;
    case "dashed":
      return <View pointerEvents="none" style={[fill, { borderWidth: 2, borderColor: c, borderStyle: "dashed", borderRadius: 4 }]} />;
    case "dotted":
      return <View pointerEvents="none" style={[fill, { borderWidth: 2, borderColor: c, borderStyle: "dotted", borderRadius: 4 }]} />;
    case "double":
      return (
        <View pointerEvents="none" style={[fill, { borderWidth: 1.5, borderColor: c, borderRadius: 4 }]}>
          <View style={[abs, { left: 2, right: 2, top: 2, bottom: 2, borderWidth: 1, borderColor: c, borderRadius: 2 }]} />
        </View>
      );
    case "corners": {
      const L = 11;
      const t = 3;
      const at: ViewStyle[] = [
        { left: 0, top: 0, borderLeftWidth: t, borderTopWidth: t },
        { right: 0, top: 0, borderRightWidth: t, borderTopWidth: t },
        { left: 0, bottom: 0, borderLeftWidth: t, borderBottomWidth: t },
        { right: 0, bottom: 0, borderRightWidth: t, borderBottomWidth: t },
      ];
      return (
        <View pointerEvents="none" style={fill}>
          {at.map((s, i) => (
            <View key={i} style={[abs, { width: L, height: L, borderColor: c }, s]} />
          ))}
        </View>
      );
    }
    case "rivets": {
      const spots: ViewStyle[] = [
        { left: 3, top: 3 },
        { right: 3, top: 3 },
        { left: 3, bottom: 3 },
        { right: 3, bottom: 3 },
        { left: "50%", top: 3 },
        { left: "50%", bottom: 3 },
      ];
      return (
        <View pointerEvents="none" style={[fill, { borderWidth: 2, borderColor: c, borderRadius: 4 }]}>
          {spots.map((s, i) => (
            <View key={i} style={[abs, { width: 4, height: 4, borderRadius: 2, backgroundColor: c }, s]} />
          ))}
        </View>
      );
    }
    case "tape": {
      // yellow-and-black hazard tape round the edge
      const t = 4;
      const stripes = (n: number, vertical: boolean) => (
        <View style={{ flex: 1, flexDirection: vertical ? "column" : "row", overflow: "hidden" }}>
          {Array.from({ length: n }).map((_, i) => (
            <View key={i} style={{ [vertical ? "height" : "width"]: 7, backgroundColor: i % 2 ? "#1C1C20" : c }} />
          ))}
        </View>
      );
      return (
        <View pointerEvents="none" style={fill}>
          <View style={[abs, { left: 0, right: 0, top: 0, height: t, transform: [{ skewX: "-30deg" }] }]}>{stripes(90, false)}</View>
          <View style={[abs, { left: 0, right: 0, bottom: 0, height: t, transform: [{ skewX: "-30deg" }] }]}>{stripes(90, false)}</View>
          <View style={[abs, { left: 0, top: 0, bottom: 0, width: t }]}>{stripes(14, true)}</View>
          <View style={[abs, { right: 0, top: 0, bottom: 0, width: t }]}>{stripes(14, true)}</View>
        </View>
      );
    }
    case "wax":
      // a red rule with a pressed wax seal on the top-right corner
      return (
        <View pointerEvents="none" style={[fill, { borderWidth: 2, borderColor: c, borderRadius: 4 }]}>
          <View style={[abs, { right: 6, top: -2, width: 20, height: 22, alignItems: "center" }]}>
            <View style={{ position: "absolute", top: 12, left: 3, width: 6, height: 10, backgroundColor: c, transform: [{ rotate: "12deg" }] }} />
            <View style={{ position: "absolute", top: 12, right: 3, width: 6, height: 10, backgroundColor: c, transform: [{ rotate: "-12deg" }] }} />
            <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(0,0,0,0.25)" }}>
              <View style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 1.2, borderColor: "rgba(255,220,200,0.55)" }} />
            </View>
          </View>
        </View>
      );
    case "ceremonial":
      // a double gold rule with a star at the top and bottom
      return (
        <View pointerEvents="none" style={[fill, { borderWidth: 1.5, borderColor: c, borderRadius: 4 }]}>
          <View style={[abs, { left: 3, right: 3, top: 3, bottom: 3, borderWidth: 1, borderColor: c, borderRadius: 2, opacity: 0.8 }]} />
          {[{ top: -2 }, { bottom: -2 }].map((pos, i) => (
            <View key={i} style={[abs, pos, { left: 0, right: 0, alignItems: "center" }]}>
              <Icon name="star-four-points" size={10} color={c} />
            </View>
          ))}
        </View>
      );
    case "notched":
      return (
        <View pointerEvents="none" style={[fill, { borderWidth: 1, borderColor: c, borderStyle: "dashed", borderRadius: 4 }]}>
          <View style={[abs, { left: -6, top: "50%", marginTop: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: c }]} />
          <View style={[abs, { right: -6, top: "50%", marginTop: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: c }]} />
        </View>
      );
    default:
      return null;
  }
}

// Pick dark or light ink for a glyph on this colour.
function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? "#2B211C" : "#FFFFFF";
}

export function Emblem({ id, size = 30, emblem }: { id: string; size?: number; emblem?: string }) {
  const it = iconById(id);
  const e = emblemById(emblem);
  const own = !e.color;
  const fg = own ? inkOn(it.color) : e.fg;
  const metal = !!e.code && !e.ring.startsWith("rgba"); // Ranked and Supporter rings
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: e.color || it.color,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: e.code ? Math.max(2, size / 14) : 2,
        borderColor: e.ring,
      }}
    >
      {metal && (
        <View
          style={{
            position: "absolute",
            width: size * 0.8,
            height: size * 0.8,
            borderRadius: size,
            borderWidth: Math.max(1, size / 30),
            borderColor: e.ring,
            opacity: 0.5,
          }}
        />
      )}
      <Icon name={it.mdi as MdiName} size={size * 0.56} color={fg} />
    </View>
  );
}

export function PlayerBanner({
  card,
  name,
  size = "row",
  right,
  highlight,
  testID,
}: {
  card: Card;
  name: string;
  size?: "row" | "card";
  right?: React.ReactNode;
  highlight?: string; // outline colour (e.g. "this is you")
  testID?: string;
}) {
  const b = paintedBanner(card.banner, card.paint);
  const t = titleById(card.title);
  const f = frameById(card.frame);
  const h = size === "card" ? 72 : 46;
  return (
    <View testID={testID} style={{ borderRadius: 6, borderWidth: highlight ? 2 : 0, borderColor: highlight, padding: highlight ? 1 : 0 }}>
      <View
        style={{
          height: h,
          borderRadius: 4,
          overflow: "hidden",
          backgroundColor: b.colors[0],
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: f.style === "notched" ? 12 : 8,
          gap: 8,
        }}
      >
        <Pattern b={b} h={h} />
        <Emblem id={card.icon} emblem={card.emblem} size={size === "card" ? 46 : 30} />
        <View style={{ flex: 1 }}>
          <Txt variant="mono" weight={700} size={size === "card" ? 16 : 13} color={b.ink} numberOfLines={1}>
            {name}
          </Txt>
          <Txt variant="display" weight={700} size={size === "card" ? 11 : 9} uppercase color={b.ink} letterSpacing={1.2} numberOfLines={1} style={{ opacity: 0.85 }}>
            {t.text}
          </Txt>
        </View>
        {right}
        <Frame f={f} />
      </View>
    </View>
  );
}
