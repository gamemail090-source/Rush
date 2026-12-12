import React from "react";
import { Pressable, View, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { makeStyles, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon, MdiName } from "./Icon";

interface Props {
  label: string;
  onPress: () => void;
  icon?: MdiName;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  style?: ViewStyle;
  testID?: string;
  size?: "md" | "lg";
}

const AView = Animated.createAnimatedComponent(View);

export function PrimaryButton({
  label,
  onPress,
  icon,
  variant = "primary",
  disabled = false,
  style,
  testID,
  size = "md",
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const bg =
    variant === "primary" ? colors.brandPrimary : variant === "danger" ? colors.error : colors.surfaceTertiary;
  const fg =
    variant === "primary" ? colors.onBrandPrimary : variant === "danger" ? colors.onError : colors.onSurface;
  const borderColor = variant === "ghost" ? colors.borderStrong : "transparent";

  return (
    <Pressable
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => (scale.value = withTiming(0.96, { duration: 80 }))}
      onPressOut={() => (scale.value = withTiming(1, { duration: 120 }))}
      style={style}
    >
      <AView
        style={[
          styles.btn,
          size === "lg" && styles.btnLg,
          { backgroundColor: bg, borderColor, borderWidth: variant === "ghost" ? 1 : 0, opacity: disabled ? 0.45 : 1 },
          animStyle,
        ]}
      >
        {icon && <Icon name={icon} size={size === "lg" ? 20 : 17} color={fg} />}
        <Txt variant="display" weight={700} size={size === "lg" ? 18 : 15} uppercase color={fg} letterSpacing={1.5}>
          {label}
        </Txt>
      </AView>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 4,
    minHeight: 48,
  },
  btnLg: {
    paddingVertical: spacing.lg,
    minHeight: 58,
  },
}));
