// 1.0: the menu screens' paperwork, clipped to a board on the wooden desk.
// The content keeps the theme's paper colours, so every text colour inside
// reads exactly as before; only the edges show the desk.
import React from "react";
import { ScrollView, View } from "react-native";
import { radius, spacing, useTheme } from "@/src/theme";
import { DeskSurface } from "@/src/fx/DeskSurface";
import { useGraphics } from "@/src/fx/useGraphics";

export function ClipboardScroll({ children, gap = spacing.lg, bottomInset = 0 }: { children: React.ReactNode; gap?: number; bottomInset?: number }) {
  const { colors } = useTheme();
  const gfx = useGraphics();
  return (
    <View style={{ flex: 1 }}>
      <DeskSurface level={gfx} lamp={false} seed={11} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 10, paddingTop: 22, paddingBottom: bottomInset + spacing.xl }}>
        {/* the board */}
        <View style={{ backgroundColor: colors.woodDark, borderRadius: radius.md, padding: 6, paddingTop: 10 }}>
          {/* the paper */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 3,
              padding: spacing.lg,
              paddingTop: spacing.lg + 6,
              gap,
              shadowColor: "#000",
              shadowOpacity: 0.3,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 2 },
              elevation: 3,
            }}
          >
            {children}
          </View>
          {/* the brass clip */}
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: -12,
              alignSelf: "center",
              width: 96,
              height: 26,
              borderRadius: 6,
              backgroundColor: colors.brass,
              borderWidth: 2,
              borderColor: colors.brassDark,
              alignItems: "center",
              justifyContent: "flex-end",
              paddingBottom: 4,
            }}
          >
            <View style={{ width: 54, height: 6, borderRadius: 3, backgroundColor: colors.brassDark }} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
