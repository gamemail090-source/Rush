import React from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { makeStyles, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon } from "./Icon";

interface Props {
  kind: "clear" | "hold" | "detain";
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}

const AView = Animated.createAnimatedComponent(View);

export function Stamp({ kind, onPress, disabled, testID }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const rot = useSharedValue(0);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rot.value}deg` }],
  }));

  const press = () => {
    scale.value = withSequence(withTiming(0.86, { duration: 60 }), withTiming(1, { duration: 150 }));
    rot.value = withSequence(withTiming(kind === "clear" ? -3 : 3, { duration: 60 }), withTiming(0, { duration: 160 }));
    onPress();
  };

  const color = kind === "clear" ? colors.success : kind === "hold" ? colors.warning : colors.error;
  const label = kind === "clear" ? "CLEAR" : kind === "hold" ? "HOLD" : "DETAIN";
  const icon = kind === "clear" ? "check-bold" : kind === "hold" ? "hand-back-right" : "handcuffs";

  return (
    <Pressable testID={testID} onPress={press} disabled={disabled} style={styles.wrap}>
      <AView style={[styles.stamp, { borderColor: color, opacity: disabled ? 0.4 : 1 }, animStyle]}>
        <Icon name={icon} size={24} color={color} />
        <Txt variant="display" weight={700} size={16} uppercase color={color} letterSpacing={1.5}>
          {label}
        </Txt>
      </AView>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { flex: 1 },
  stamp: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: spacing.md,
    borderWidth: 3,
    borderRadius: 4,
    backgroundColor: colors.surfaceSecondary,
    minHeight: 72,
  },
}));
