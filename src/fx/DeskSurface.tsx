// The booth's wooden desk top. FULL paints it with Skia (a warm gradient plus
// stretched fractal noise for the grain and a lamp pool); LOW draws flat wood
// with a few grain lines from plain views. Purely decorative.

import React from "react";
import { LayoutChangeEvent, StyleProp, View, ViewStyle } from "react-native";
import { useTheme } from "@/src/theme";
import { skia } from "@/src/fx/skia";
import { GraphicsLevel } from "@/src/graphics";

interface Props {
  level: GraphicsLevel;
  style?: StyleProp<ViewStyle>;
  lamp?: boolean; // a warm lamp pool near the top
  seed?: number;
  children?: React.ReactNode;
}

export function DeskSurface({ level, style, lamp = true, seed = 7, children }: Props) {
  const { colors } = useTheme();
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (Math.abs(width - size.w) > 0.5 || Math.abs(height - size.h) > 0.5) setSize({ w: width, h: height });
  };
  const S = level === "full" ? skia() : null;

  return (
    <View onLayout={onLayout} style={[{ overflow: "hidden", backgroundColor: colors.wood }, style]}>
      {S && size.w > 0 ? (
        <S.Canvas style={{ position: "absolute", left: 0, top: 0, width: size.w, height: size.h }} pointerEvents="none">
          <S.Rect x={0} y={0} width={size.w} height={size.h}>
            <S.LinearGradient
              start={S.vec(0, 0)}
              end={S.vec(0, size.h)}
              colors={[colors.woodLight, colors.wood, colors.woodDark]}
            />
          </S.Rect>
          <S.Rect x={0} y={0} width={size.w} height={size.h} opacity={0.35} blendMode="multiply">
            <S.FractalNoise freqX={0.0035} freqY={0.11} octaves={4} seed={seed} />
          </S.Rect>
          <S.Rect x={0} y={0} width={size.w} height={size.h} opacity={0.18} blendMode="overlay">
            <S.Turbulence freqX={0.02} freqY={0.6} octaves={2} seed={seed + 1} />
          </S.Rect>
          {lamp && (
            <S.Rect x={0} y={0} width={size.w} height={size.h} blendMode="screen">
              <S.RadialGradient
                c={S.vec(size.w * 0.5, size.h * 0.12)}
                r={Math.max(size.w, size.h) * 0.75}
                colors={["rgba(255,214,150,0.38)", "rgba(255,214,150,0)"]}
              />
            </S.Rect>
          )}
        </S.Canvas>
      ) : (
        <FlatGrain h={size.h} />
      )}
      {children}
    </View>
  );
}

// LOW: a few darker grain lines, drawn once, no animation.
function FlatGrain({ h }: { h: number }) {
  const { colors } = useTheme();
  if (h <= 0) return null;
  const lines = Math.max(3, Math.round(h / 26));
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
      {Array.from({ length: lines }, (_, i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            left: (i * 37) % 23 - 10,
            right: (i * 53) % 31 - 10,
            top: ((i + 0.5) * h) / lines,
            height: i % 3 === 0 ? 2 : 1,
            backgroundColor: colors.woodGrain,
            opacity: 0.18 + (i % 4) * 0.04,
          }}
        />
      ))}
    </View>
  );
}
