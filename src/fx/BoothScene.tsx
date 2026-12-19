// 1.0: the view through the booth window at Greygate: sky by the hour, the
// town's roofs, the gate with its banner, a street lamp, the queue waiting in
// the weather. FULL paints it with Skia; LOW draws flat shapes with views.
// Purely decorative: it never changes what a crosser is or how they're judged.

import React, { useEffect, useMemo } from "react";
import { View } from "react-native";
import { cancelAnimation, Easing, useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { Ambience, SKY_COLORS } from "@/src/game/ambience";
import { skia } from "@/src/fx/skia";
import { alpha, shade } from "@/src/fx/color";
import type { GraphicsLevel } from "@/src/graphics";

interface Props {
  width: number;
  height: number;
  level: GraphicsLevel;
  ambience: Ambience;
  queue: number | null; // how many wait behind the crosser (null: none shown)
  restless?: boolean; // a long line shuffles its feet
  still?: boolean; // no weather movement (reduce motion)
}

const STONE = "#2A2630";
const BANNER = "#A8322A";

// The gate sits on the right; its arch is drawn from these, in scene units.
function gateGeom(w: number, h: number) {
  const gx = w * 0.7;
  const gw = Math.min(w * 0.27, 130);
  const top = h * 0.3;
  const pw = Math.max(9, gw * 0.18);
  return { gx, gw, top, pw };
}

export function gateLabelPos(w: number, h: number) {
  const g = gateGeom(w, h);
  return { left: g.gx, width: g.gw, top: g.top - 15 };
}

export function BoothScene(p: Props) {
  const S = p.level === "full" ? skia() : null;
  if (!S || p.width <= 0) return <FlatScene {...p} />;
  return <PaintedScene {...p} />;
}

function queueHeads(n: number, w: number, h: number) {
  // up to six heads and shoulders, either side of the crosser, smaller further back
  const spots = [
    [0.08, 1], [0.9, 1], [0.22, 0.82], [0.8, 0.82], [0.32, 0.68], [0.66, 0.68],
  ];
  return spots.slice(0, Math.min(n, spots.length)).map(([fx, s], i) => {
    const sc = (h / 150) * s;
    return { x: fx * w, base: h - (1 - s) * h * 0.25, sc, i };
  });
}

function PaintedScene({ width: w, height: h, ambience: amb, queue, restless, still }: Props) {
  const S = skia()!;
  const sky = SKY_COLORS[amb.sky];
  const night = amb.sky === "night";
  const dark = night || amb.sky === "dusk";
  const g = gateGeom(w, h);

  // one clock for the weather, one for the queue's shuffle
  const clock = useSharedValue(0);
  const shuffle = useSharedValue(0);
  useEffect(() => {
    if (still || (amb.weather !== "rain" && amb.weather !== "snow" && amb.weather !== "fog")) return;
    clock.value = 0;
    clock.value = withRepeat(withTiming(1, { duration: amb.weather === "rain" ? 650 : amb.weather === "fog" ? 6000 : 5200, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(clock);
  }, [amb.weather, still, clock]);
  useEffect(() => {
    if (still || !restless) {
      shuffle.value = withTiming(0, { duration: 150 });
      return;
    }
    shuffle.value = withRepeat(withSequence(withTiming(1, { duration: 170 }), withTiming(0, { duration: 170 })), -1);
    return () => cancelAnimation(shuffle);
  }, [restless, still, shuffle]);

  const fall = useDerivedValue(() => [{ translateY: clock.value * h }]);
  const drift = useDerivedValue(() => [{ translateY: clock.value * h }, { translateX: Math.sin(clock.value * 6.283) * 4 }]);
  const fogO = useDerivedValue(() => 0.22 + Math.sin(clock.value * 6.283) * 0.08);
  const bob = useDerivedValue(() => [{ translateY: -shuffle.value * 1.5 }]);

  const roofs = useMemo(() => {
    const y0 = h * 0.6;
    const pts: string[] = [`M0 ${h}`, `L0 ${y0}`];
    let x = 0;
    let i = 0;
    while (x < w) {
      const bw = 18 + ((i * 37) % 26);
      const bh = h * (0.05 + ((i * 53) % 9) / 70);
      const peak = i % 3 === 0;
      pts.push(`L${x} ${y0 - bh}`);
      if (peak) pts.push(`L${x + bw / 2} ${y0 - bh - 8}`);
      pts.push(`L${x + bw} ${y0 - bh}`);
      x += bw;
      i++;
    }
    pts.push(`L${w} ${h}`, "Z");
    return pts.join(" ");
  }, [w, h]);

  const windows = useMemo(
    () => Array.from({ length: Math.round(w / 26) }, (_, i) => ({ x: i * 26 + 8 + ((i * 13) % 9), y: h * 0.56 - ((i * 7) % 12), on: (i * 5) % 3 !== 0 })),
    [w, h],
  );

  const rain = useMemo(() => {
    if (amb.weather !== "rain") return "";
    const parts: string[] = [];
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < Math.round(w / 14); i++) {
        const x = (i * 14 + ((i * 37) % 11)) % w;
        const y = ((i * 53) % h) - r * h;
        parts.push(`M${x} ${y} l-3 11`);
      }
    return parts.join(" ");
  }, [amb.weather, w, h]);

  const flakes = useMemo(() => {
    if (amb.weather !== "snow") return [] as { x: number; y: number; r: number }[];
    const out: { x: number; y: number; r: number }[] = [];
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < Math.round(w / 16); i++) out.push({ x: (i * 16 + ((i * 29) % 13)) % w, y: ((i * 41) % h) - r * h, r: 1 + (i % 3) * 0.5 });
    return out;
  }, [amb.weather, w, h]);

  const lampX = w * 0.14;
  const lampTop = h * 0.2;
  const lampOn = dark || amb.weather !== "clear";

  return (
    <S.Canvas style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} pointerEvents="none">
      {/* sky */}
      <S.Rect x={0} y={0} width={w} height={h}>
        <S.LinearGradient start={S.vec(0, 0)} end={S.vec(0, h * 0.7)} colors={[shade(sky.top, -0.15), sky.top, sky.bottom]} positions={[0, 0.45, 1]} />
      </S.Rect>
      {night && amb.weather === "clear" && (
        <>
          <S.Circle cx={w * 0.42} cy={h * 0.16} r={7} color="#E8E2C6" />
          <S.Circle cx={w * 0.42} cy={h * 0.16} r={16} color="rgba(232,226,198,0.12)" />
          {[[0.08, 0.1], [0.27, 0.22], [0.55, 0.08], [0.63, 0.2], [0.33, 0.06]].map(([fx, fy], i) => (
            <S.Circle key={i} cx={fx * w} cy={fy * h} r={0.9} color="#D8D2B8" />
          ))}
        </>
      )}

      {/* the town */}
      <S.Path path={roofs} color={night ? "#141822" : shade(sky.bottom, -0.55)} />
      {dark && windows.filter((x) => x.on).map((wd, i) => <S.Rect key={i} x={wd.x} y={wd.y} width={2.5} height={3} color={i % 2 ? "#E8C35A" : "#C9A24A"} />)}

      {/* the gate */}
      <S.Rect x={g.gx} y={g.top} width={g.pw} height={h - g.top} color={STONE} />
      <S.Rect x={g.gx + g.gw - g.pw} y={g.top} width={g.pw} height={h - g.top} color={STONE} />
      <S.Path
        path={`M${g.gx - 4} ${g.top + 6} Q${g.gx + g.gw / 2} ${g.top - h * 0.16} ${g.gx + g.gw + 4} ${g.top + 6} L${g.gx + g.gw + 4} ${g.top + 14} Q${g.gx + g.gw / 2} ${g.top - h * 0.08} ${g.gx - 4} ${g.top + 14} Z`}
        color={STONE}
      />
      <S.Path
        path={`M${g.gx + g.gw / 2 - 9} ${g.top + 10} h18 v26 l-9 -5 l-9 5 Z`}
        color={BANNER}
      />
      <S.Circle cx={g.gx + g.gw / 2} cy={g.top + 20} r={4} style="stroke" strokeWidth={1.4} color="#EFE7D3" />

      {/* Holiday Rush: a wreath on each pillar */}
      {amb.holiday &&
        [g.gx + g.pw / 2, g.gx + g.gw - g.pw / 2].map((cx, i) => {
          const cy = g.top + (h - g.top) * 0.32;
          const r = Math.max(5, g.pw * 0.62);
          return (
            <S.Group key={`wreath-${i}`}>
              <S.Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={r * 0.55} color="#2F5E36" />
              <S.Circle cx={cx - r * 0.5} cy={cy - r * 0.55} r={1.4} color="#E0592A" />
              <S.Circle cx={cx + r * 0.6} cy={cy + r * 0.2} r={1.4} color="#F2C14E" />
              <S.Path path={`M${cx - 4} ${cy + r - 1} l4 3 l4 -3 l-2 6 l-2 -3 l-2 3 Z`} color={BANNER} />
            </S.Group>
          );
        })}

      {/* the street lamp */}
      <S.Rect x={lampX - 2} y={lampTop} width={4} height={h - lampTop} color="#22202A" />
      <S.Rect x={lampX - 8} y={lampTop - 5} width={16} height={6} color="#22202A" />
      {lampOn && (
        <S.Circle cx={lampX} cy={lampTop + 4} r={h * 0.32}>
          <S.RadialGradient c={S.vec(lampX, lampTop + 4)} r={h * 0.32} colors={["rgba(255,197,107,0.55)", "rgba(255,197,107,0)"]} />
        </S.Circle>
      )}
      <S.Circle cx={lampX} cy={lampTop + 4} r={3} color={lampOn ? "#FFD488" : "#8E8A7A"} />

      {/* the queue */}
      {queue !== null && queue > 0 && (
        <S.Group transform={bob}>
          {queueHeads(queue, w, h).map((q) => (
            <S.Group key={q.i} transform={[{ translateX: q.x }, { translateY: q.base }, { scale: q.sc }]}>
              <S.Path path="M-22 0 Q-21 -26 -8 -30 L8 -30 Q21 -26 22 0 Z" color={night ? "#16141C" : "#1E1C26"} />
              <S.Circle cx={0} cy={-42} r={11} color={night ? "#16141C" : "#1E1C26"} />
              {q.i % 3 === 1 && <S.RoundedRect x={-13} y={-58} width={26} height={9} r={3} color={night ? "#16141C" : "#1E1C26"} />}
            </S.Group>
          ))}
        </S.Group>
      )}

      {/* festival lanterns */}
      {amb.lanterns && (
        <>
          <S.Path
            path={`M0 ${h * 0.06} Q${w / 2} ${h * 0.2} ${w} ${h * 0.06}`}
            style="stroke"
            strokeWidth={amb.holiday ? 5 : 1}
            strokeCap="round"
            color={amb.holiday ? "#2F5E36" : "#5B4A2E"}
          />
          {Array.from({ length: 7 }, (_, i) => {
            const fx = (i + 0.5) / 7;
            const y = h * 0.06 + Math.sin(fx * Math.PI) * h * 0.07 + 4;
            const c = i % 2 ? "#F2A541" : "#E0592A";
            return (
              <S.Group key={i}>
                <S.Circle cx={fx * w} cy={y} r={9} color={alpha(c, 0.25)} />
                <S.RoundedRect x={fx * w - 3.5} y={y - 4} width={7} height={8} r={3} color={c} />
              </S.Group>
            );
          })}
        </>
      )}

      {/* weather */}
      {amb.weather === "rain" && (
        <S.Group transform={fall}>
          <S.Path path={rain} style="stroke" strokeWidth={1} color="rgba(199,211,224,0.35)" />
        </S.Group>
      )}
      {amb.weather === "snow" && (
        <S.Group transform={drift}>
          {flakes.map((f, i) => <S.Circle key={i} cx={f.x} cy={f.y} r={f.r} color="rgba(255,255,255,0.85)" />)}
        </S.Group>
      )}
      {amb.weather === "fog" && <S.Rect x={0} y={0} width={w} height={h} color="#D8DCE0" opacity={fogO} />}
    </S.Canvas>
  );
}

// The glass: faint diagonal glare over everything, drawn last.
export function Glass({ width: w, height: h, level }: { width: number; height: number; level: GraphicsLevel }) {
  const S = level === "full" ? skia() : null;
  if (!S || w <= 0) {
    return <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: h * 0.25, backgroundColor: "rgba(255,255,255,0.06)" }} />;
  }
  return (
    <S.Canvas style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} pointerEvents="none">
      <S.Path path={`M0 0 L${w * 0.3} 0 L${w * 0.1} ${h} L0 ${h} Z`} color="rgba(255,255,255,0.05)" />
      <S.Path path={`M${w * 0.44} 0 L${w * 0.54} 0 L${w * 0.31} ${h} L${w * 0.26} ${h} Z`} color="rgba(255,255,255,0.04)" />
      <S.Rect x={0} y={h - 6} width={w} height={6} color="rgba(0,0,0,0.35)" />
    </S.Canvas>
  );
}

// ---- LOW: flat shapes, no weather movement -----------------------------------
function FlatScene({ width: w, height: h, ambience: amb, queue }: Props) {
  const sky = SKY_COLORS[amb.sky];
  const night = amb.sky === "night";
  const g = gateGeom(w, h);
  const ink = night ? "#16141C" : "#1E1C26";
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: w, height: h, overflow: "hidden" }}>
      <View style={{ position: "absolute", left: 0, right: 0, top: 0, height: h * 0.5, backgroundColor: sky.top }} />
      <View style={{ position: "absolute", left: 0, right: 0, top: h * 0.5, bottom: 0, backgroundColor: sky.bottom }} />
      {Array.from({ length: Math.ceil(w / 30) }, (_, i) => (
        <View
          key={i}
          style={{ position: "absolute", left: i * 30, bottom: 0, width: 30, height: h * (0.42 + ((i * 53) % 9) / 70), backgroundColor: night ? "#141822" : shade(sky.bottom, -0.55) }}
        />
      ))}
      <View style={{ position: "absolute", left: g.gx, top: g.top, width: g.pw, bottom: 0, backgroundColor: STONE }} />
      <View style={{ position: "absolute", left: g.gx + g.gw - g.pw, top: g.top, width: g.pw, bottom: 0, backgroundColor: STONE }} />
      <View style={{ position: "absolute", left: g.gx - 4, top: g.top - 4, width: g.gw + 8, height: 10, backgroundColor: STONE }} />
      <View style={{ position: "absolute", left: g.gx + g.gw / 2 - 9, top: g.top + 8, width: 18, height: 24, backgroundColor: BANNER }} />
      {amb.holiday &&
        [g.gx + g.pw / 2, g.gx + g.gw - g.pw / 2].map((cx, i) => {
          const r = Math.max(5, g.pw * 0.62);
          return (
            <View
              key={`wreath-${i}`}
              style={{ position: "absolute", left: cx - r - r * 0.28, top: g.top + (h - g.top) * 0.32 - r - r * 0.28, width: (r + r * 0.28) * 2, height: (r + r * 0.28) * 2, borderRadius: r * 2, borderWidth: r * 0.55, borderColor: "#2F5E36" }}
            />
          );
        })}
      <View style={{ position: "absolute", left: w * 0.14 - 2, top: h * 0.2, width: 4, bottom: 0, backgroundColor: "#22202A" }} />
      <View style={{ position: "absolute", left: w * 0.14 - 4, top: h * 0.2, width: 8, height: 6, borderRadius: 3, backgroundColor: "#FFD488" }} />
      {queue !== null &&
        queueHeads(queue, w, h).map((q) => (
          <View key={q.i} style={{ position: "absolute", left: q.x - 22 * q.sc, top: q.base - 53 * q.sc, width: 44 * q.sc, alignItems: "center" }}>
            <View style={{ width: 22 * q.sc, height: 22 * q.sc, borderRadius: 11 * q.sc, backgroundColor: ink }} />
            <View style={{ width: 44 * q.sc, height: 30 * q.sc, borderTopLeftRadius: 14 * q.sc, borderTopRightRadius: 14 * q.sc, backgroundColor: ink }} />
          </View>
        ))}
      {amb.weather === "fog" && <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(216,220,224,0.3)" }} />}
      {amb.weather === "rain" && <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(60,80,100,0.15)" }} />}
      {amb.weather === "snow" &&
        Array.from({ length: Math.round(w / 18) }, (_, i) => (
          <View key={i} style={{ position: "absolute", left: (i * 18 + ((i * 29) % 13)) % w, top: (i * 41) % h, width: 3, height: 3, borderRadius: 1.5, backgroundColor: "rgba(255,255,255,0.85)" }} />
        ))}
    </View>
  );
}
