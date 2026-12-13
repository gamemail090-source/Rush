// 0.7: tap a missed call on the run report to see those papers again, with the
// field that broke the rule highlighted, the right call and the reason.
import React from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon } from "@/src/components/Icon";
import { PaperDoc } from "@/src/components/PaperDoc";
import { Face } from "@/src/components/Face";
import type { CaseResult, GameCase } from "@/src/game/types";
import { getLastKit } from "@/src/game/runStore";

export function MistakeReplay({ result, gameCase, onClose }: { result: CaseResult | null; gameCase: GameCase | null; onClose: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  if (!result || !gameCase) return null;
  const yours = result.decision === "timeout" ? "OUT OF TIME" : result.decision.toUpperCase();
  const right = result.bestDecision.toUpperCase();
  // Face-based cases: show who was at the window beside the papers' photo.
  const faceCase = result.special === "wanted" || result.special === "impostor";
  const clean = !gameCase.hasIssue;
  const kit = getLastKit();
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]} testID="mistake-replay">
          <View style={styles.head}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="display" weight={700} size={12} uppercase color={colors.onSurfaceTertiary} letterSpacing={1.5}>
                CROSSER {String(result.index + 1).padStart(2, "0")} · YOU SAID {yours}
              </Txt>
              <Txt variant="display" weight={700} size={20} uppercase color={colors.success} letterSpacing={1} testID="replay-right-call">
                RIGHT CALL: {right}
              </Txt>
            </View>
            <Pressable onPress={onClose} testID="replay-close" style={styles.close} hitSlop={10}>
              <Icon name="close" size={20} color={colors.onSurface} />
            </Pressable>
          </View>
          <View style={styles.reason}>
            <Txt variant="mono" weight={400} size={12} color={colors.onSurface} style={{ lineHeight: 18 }} testID="replay-reason">
              {clean ? "Nothing was wrong with these papers. " : ""}
              {result.reason}
            </Txt>
          </View>
          {faceCase && (
            <View style={styles.faceRow} testID="replay-face">
              <Face seed={gameCase.faceSeed ?? gameCase.photoSeed} size={52} />
              <Txt variant="mono" weight={500} size={11} color={colors.onSurfaceSecondary} style={{ flex: 1 }}>
                {result.special === "wanted" ? "The face at the window: the one on the WANTED poster." : "The face at the window. Compare it with the photo on the papers."}
              </Txt>
            </View>
          )}
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingBottom: spacing.sm }}>
            <View pointerEvents="none">
              <PaperDoc
                gameCase={gameCase}
                flaggedKey={null}
                onFlag={() => {}}
                colorblind={false}
                revealKey={gameCase.issueFieldKey}
                uv={gameCase.uvSeal === false}
                lens={gameCase.issueFieldKey === "micro"}
                taken={gameCase.printTaken ?? null}
                compact
                hideMicro={!kit.lens}
                hidePrint={!kit.prints}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
  sheet: {
    maxHeight: "92%",
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
  },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  close: { padding: spacing.xs, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border },
  reason: { backgroundColor: colors.surfaceSecondary, borderLeftWidth: 3, borderLeftColor: colors.success, padding: spacing.sm, borderRadius: radius.sm },
  faceRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
}));
