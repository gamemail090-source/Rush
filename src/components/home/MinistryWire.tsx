// 1.0 home: the Ministry wire, a news ticker under the masthead.
// Scrolls slowly; with reduce motion (or LOW graphics) it shows one item at a time instead.
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";

export function MinistryWire({ items, moving }: { items: string[]; moving: boolean }) {
  const { colors } = useTheme();
  const [w, setW] = useState(0);
  const [i, setI] = useState(0);
  const x = useSharedValue(0);
  const text = items.join("   ✦   ") + "   ✦   ";

  useEffect(() => {
    if (!moving || w <= 0) return;
    x.value = 0;
    x.value = withRepeat(withTiming(-w, { duration: w * 28, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(x);
  }, [moving, w, x]);
  useEffect(() => {
    if (moving || items.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % items.length), 4500);
    return () => clearInterval(t);
  }, [moving, items.length]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View testID="ministry-wire" style={{ flexDirection: "row", alignItems: "center", height: 30, backgroundColor: colors.posterInk, borderTopWidth: 2, borderBottomWidth: 2, borderColor: colors.brass }}>
      <View style={{ height: "100%", justifyContent: "center", paddingHorizontal: 8, backgroundColor: colors.brass }}>
        <Txt variant="poster" weight={700} size={11} color={colors.posterInk} letterSpacing={1}>
          MINISTRY WIRE
        </Txt>
      </View>
      <View style={{ flex: 1, overflow: "hidden", height: "100%", justifyContent: "center" }}>
        {moving ? (
          <Animated.View style={[{ flexDirection: "row", width: 100000 }, st]}>
            <Txt variant="type" weight={700} size={11} color={colors.posterCream} onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}>
              {text}
            </Txt>
            <Txt variant="type" weight={700} size={11} color={colors.posterCream}>
              {text}
            </Txt>
          </Animated.View>
        ) : (
          <Animated.View key={i} entering={FadeIn.duration(300)} style={{ paddingHorizontal: 8 }}>
            <Txt variant="type" weight={700} size={11} color={colors.posterCream} numberOfLines={1}>
              {items[i % Math.max(1, items.length)]}
            </Txt>
          </Animated.View>
        )}
      </View>
    </View>
  );
}
