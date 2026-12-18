import React from "react";
import { Text, TextProps, TextStyle } from "react-native";
import { fonts, useTheme } from "@/src/theme";
import { usePlayer } from "@/src/state/player";

type Variant = "display" | "mono" | "poster" | "type";

interface Props extends TextProps {
  variant?: Variant;
  weight?: 400 | 500 | 600 | 700;
  size?: number;
  color?: string;
  uppercase?: boolean;
  letterSpacing?: number;
}

function family(variant: Variant, weight: number): string {
  if (variant === "type") return weight >= 600 ? fonts.typeBold : fonts.type;
  if (variant === "poster") {
    if (weight >= 700) return fonts.posterBold;
    if (weight >= 600) return fonts.posterSemiBold;
    if (weight >= 500) return fonts.posterMedium;
    return fonts.poster;
  }
  if (variant === "mono") {
    if (weight >= 700) return fonts.monoBold;
    if (weight >= 500) return fonts.monoMedium;
    return fonts.mono;
  }
  if (weight >= 700) return fonts.displayBold;
  if (weight >= 600) return fonts.displaySemiBold;
  if (weight >= 500) return fonts.displayMedium;
  return fonts.display;
}

export function Txt({
  variant = "display",
  weight = 400,
  size = 14,
  color,
  uppercase = false,
  letterSpacing,
  style,
  children,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const { settings } = usePlayer();
  const scale = settings.largeText ? 1.14 : 1;

  const base: TextStyle = {
    fontFamily: family(variant, weight),
    fontSize: size * scale,
    color: color ?? colors.onSurface,
    textTransform: uppercase ? "uppercase" : undefined,
    letterSpacing:
      letterSpacing ?? (variant === "display" || variant === "poster" ? 0.5 : 0),
  };

  return (
    <Text style={[base, style]} {...rest}>
      {children}
    </Text>
  );
}
