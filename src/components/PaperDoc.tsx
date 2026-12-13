import React, { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Image } from "expo-image";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "./Txt";
import { Icon } from "./Icon";
import { GameCase } from "@/src/game/types";
import { CoverPattern, styleFor } from "@/src/game/nations";
import { Flag } from "./Flag";
import { Face } from "./Face";

const PAPER_TEXTURE = require("../../assets/images/paper-texture.jpg");

const DOC_ICON: Record<string, string> = {
  passport: "passport", manifest: "package-variant-closed", visa: "card-account-details-outline",
  missing: "passport-biometric", animal: "paw", child: "human-child", diplomat: "account-tie", prisoner: "handcuffs",
  workpermit: "briefcase-outline", medical: "medical-bag", pouch: "bag-personal-outline",
};
const DOC_DEPT: Record<string, string> = {
  passport: "MINISTRY OF ADMISSION", manifest: "PORT AUTHORITY · BONDED", visa: "CONSULAR SERVICE",
  missing: "BORDER CHECKPOINT", animal: "LIVESTOCK & QUARANTINE BOARD", child: "FAMILY WELFARE OFFICE",
  diplomat: "MINISTRY OF FOREIGN AFFAIRS", prisoner: "STATE CORRECTIONS BUREAU",
  workpermit: "MINISTRY OF LABOUR", medical: "BORDER HEALTH SERVICE", pouch: "DIPLOMATIC COURIER SERVICE",
};

interface Props {
  gameCase: GameCase;
  flaggedKey: string | null;
  onFlag: (key: string) => void;
  colorblind: boolean;
  revealKey?: string | null; // practice: highlight the real culprit
  scanKey?: string | null; // inspection tool: highlight a scanned anomaly
  uv?: boolean; // UV lamp switched on
  lens?: boolean; // 0.4: the magnifier is over the microprint
  taken?: string | null; // 0.4: the print the ink pad took, shown beside PRINT CLASS
  big?: boolean; // 0.4: Large Print Papers
  compact?: boolean; // 0.5.1: timed runs: tighter spacing so every field fits on screen
  hideMicro?: boolean; // 0.7: no LENS yet, so the microprint line isn't shown
  hidePrint?: boolean; // 0.7: no INK PAD yet, so PRINT CLASS isn't shown
}

export function PaperDoc({ gameCase, flaggedKey, onFlag, colorblind, revealKey, scanKey, uv, lens, taken, big, compact, hideMicro, hidePrint }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const nation = gameCase.coverNation ? styleFor(gameCase.coverNation) : null;
  const design = nation && !gameCase.diplomatic ? nation.design : null;
  const microKey = "micro";

  return (
    <View style={[styles.paper, compact && styles.paperCompact]} testID="paper-document">
      <Image source={PAPER_TEXTURE} style={styles.texture} contentFit="cover" />
      {/* the issuing state's crest, watermarked into the page, and its guard line */}
      {design && nation && (
        <>
          <View pointerEvents="none" style={styles.crestWrap} testID={`crest-${design.crest}`}>
            <Icon name={design.crest as any} size={150} color={nation.cover} />
          </View>
          <View pointerEvents="none" style={[styles.guard, { borderColor: nation.cover, borderStyle: design.guard === "double" ? "solid" : design.guard }]}>
            {design.guard === "double" && <View style={[styles.guardInner, { borderColor: nation.cover }]} />}
          </View>
        </>
      )}
      {/* Passport-type documents: the national cover band (flag, colours, state name) */}
      {gameCase.coverNation ? (
        <CoverBand gameCase={gameCase} compact={compact} />
      ) : (
      <View style={styles.docHeader}>
        <View style={styles.headRow}>
          <Icon name={(DOC_ICON[gameCase.type] ?? "file-document-outline") as any} size={20} color={colors.onSurfaceInverse} />
          <Txt variant="display" weight={700} size={20} uppercase color={colors.onSurfaceInverse} letterSpacing={2}>
            {gameCase.title}
          </Txt>
        </View>
        <Txt variant="mono" weight={500} size={11} color={colors.onSurfaceInverse} style={{ opacity: 0.7 }}>
          {DOC_DEPT[gameCase.type] ?? "STATE CHECKPOINT"}
        </Txt>
      </View>
      )}
      <View style={[styles.rule, compact && styles.ruleCompact]} />

      {/* Portrait for person documents */}
      {gameCase.hasPhoto && (
        <View style={[styles.photoRow, compact && styles.photoRowCompact]}>
          <View style={[styles.photo, compact && styles.photoCompact]}>
            <Face seed={gameCase.photoSeed} size={compact ? 50 : 58} />
            <View style={styles.photoBars}>
              {Array.from({ length: 5 }).map((_, i) => (
                <View key={i} style={[styles.photoBar, { opacity: 0.3 + ((gameCase.photoSeed >> i) & 1) * 0.5 }]} />
              ))}
            </View>
          </View>
          <View style={styles.photoMeta}>
            <Txt variant="mono" weight={700} size={13} color={colors.onSurfaceInverse}>
              {gameCase.subtitle}
            </Txt>
            <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceInverse} style={{ opacity: 0.6 }}>
              CERTIFICATE OF IDENTITY
            </Txt>
          </View>
        </View>
      )}

      {/* Fields */}
      <View style={styles.fields}>
        {gameCase.fields.filter((f) => !(hidePrint && f.key === "print")).map((f) => {
          const flagged = flaggedKey === f.key;
          const revealed = revealKey === f.key;
          const scanned = scanKey === f.key && !flagged && !revealed;
          return (
            <Pressable
              key={f.key}
              testID={`field-${f.key}`}
              onPress={() => onFlag(f.key)}
              style={[
                styles.fieldRow,
                compact && styles.fieldRowCompact,
                flagged && styles.fieldRowFlagged,
                revealed && styles.fieldRowRevealed,
                scanned && styles.fieldRowScanned,
              ]}
            >
              <View style={styles.fieldLabelWrap}>
                <Txt variant="display" weight={600} size={big ? 13 : 11} uppercase color={colors.onSurfaceInverse} letterSpacing={1} style={{ opacity: big ? 0.8 : 0.65 }}>
                  {f.label}
                </Txt>
              </View>
              <View style={styles.fieldValueWrap}>
                <Txt variant="mono" weight={big ? 700 : 500} size={big ? 17 : 14} color={colors.onSurfaceInverse} numberOfLines={1} adjustsFontSizeToFit={big}>
                  {f.value}
                </Txt>
              </View>
              {f.key === "print" && taken && (
                <Animated.View entering={FadeIn.duration(260)} style={styles.taken} testID="print-taken">
                  <Icon name="fingerprint" size={13} color={INK_PAD} />
                  <Txt variant="mono" weight={700} size={big ? 13 : 11} color={INK_PAD}>
                    {taken}
                  </Txt>
                </Animated.View>
              )}
              {(flagged || revealed || scanned) && (
                <View style={[styles.flagTag, revealed && !flagged && styles.flagTagReveal, scanned && styles.flagTagScan]}>
                  <Icon name={flagged ? "flag" : revealed ? "alert" : "magnify"} size={11} color={colors.onFlag} />
                  {colorblind && (
                    <Txt variant="display" weight={700} size={9} color={colors.onFlag} letterSpacing={1}>
                      {flagged ? "FLAG" : revealed ? "ISSUE" : "SCAN"}
                    </Txt>
                  )}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Stamps strip */}
      <View style={[styles.rule, compact && styles.ruleCompact]} />
      <View style={styles.stampsRow}>
        {gameCase.stamps.map((s, i) => (
          <View key={i} style={styles.stampMark}>
            <Txt variant="display" weight={700} size={10} uppercase color={colors.paperStamp} letterSpacing={1}>
              {s}
            </Txt>
          </View>
        ))}
      </View>

      {/* microprint: a hairline of tiny writing, readable only under the LENS */}
      {gameCase.micro && !hideMicro && (
        <Pressable
          testID="field-micro"
          onPress={() => onFlag(microKey)}
          style={[
            styles.microRow,
            flaggedKey === microKey && styles.fieldRowFlagged,
            revealKey === microKey && styles.fieldRowRevealed,
          ]}
        >
          {lens ? (
            <Animated.View entering={FadeIn.duration(200)} style={styles.loupe} testID="lens-view">
              <Icon name="magnify-plus-outline" size={big ? 20 : 16} color={colors.onSurfaceInverse} />
              <Txt variant="mono" weight={700} size={big ? 14 : 12} color={colors.onSurfaceInverse} letterSpacing={0.5} style={{ flex: 1 }} numberOfLines={2}>
                {gameCase.micro}
              </Txt>
            </Animated.View>
          ) : (
            <Txt variant="mono" weight={500} size={4} color={colors.onSurfaceInverse} numberOfLines={1} style={{ opacity: 0.5 }}>
              {`${gameCase.micro} · `.repeat(6)}
            </Txt>
          )}
          {flaggedKey === microKey && (
            <View style={[styles.flagTag, styles.microTag]}>
              <Icon name="flag" size={11} color={colors.onFlag} />
            </View>
          )}
        </Pressable>
      )}

      {gameCase.bribe && (
        <View pointerEvents="none" style={styles.envelope} testID="bribe-envelope">
          <Icon name="email-outline" size={16} color="#5B4A2E" />
          <Txt variant="mono" weight={700} size={10} color="#5B4A2E">
            {gameCase.bribe}
          </Txt>
        </View>
      )}

      {uv && gameCase.uvSeal !== undefined && <UvLayer seal={gameCase.uvSeal} colorblind={colorblind} />}

      {gameCase.watermark && (
        <View pointerEvents="none" style={styles.watermarkWrap}>
          <Txt variant="display" weight={700} size={64} uppercase color={colors.paperStamp} letterSpacing={8} style={styles.watermark}>
            {gameCase.watermark}
          </Txt>
        </View>
      )}
      {/* a dog-eared corner and a little shade along the bottom edge */}
      <View pointerEvents="none" style={styles.edgeShade} />
      <View pointerEvents="none" style={[styles.curl, { width: 22 + (Math.abs(gameCase.photoSeed) % 9), height: 22 + (Math.abs(gameCase.photoSeed) % 9) }]} />
    </View>
  );
}

// UV lamp: the paper goes dark violet as the light sweeps down it. Genuine
// documents show the Ministry seal glowing; forgeries leave its place empty.
const UV_GLOW = "#BFF6FF";
function UvLayer({ seal, colorblind }: { seal: boolean; colorblind: boolean }) {
  const styles = useStyles();
  const sweep = useSharedValue(0);
  useEffect(() => {
    sweep.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) });
  }, [sweep]);
  const bar = useAnimatedStyle(() => ({ top: `${sweep.value * 100}%`, opacity: 1 - sweep.value * 0.7 }));
  return (
    <Animated.View entering={FadeIn.duration(160)} pointerEvents="none" style={styles.uvLayer} testID="uv-layer">
      <Animated.View style={[styles.uvBar, bar]} />
      <View style={[styles.uvSealSpot, !seal && styles.uvSealEmpty]} testID={seal ? "uv-seal" : "uv-no-seal"}>
        {seal ? (
          <>
            <Icon name="shield-star-outline" size={30} color={UV_GLOW} />
            <Txt variant="display" weight={700} size={8} color={UV_GLOW} letterSpacing={1.5}>
              MINISTRY
            </Txt>
          </>
        ) : (
          colorblind && (
            <Txt variant="display" weight={700} size={8} color={UV_GLOW} letterSpacing={1}>
              NO SEAL
            </Txt>
          )
        )}
      </View>
      <Txt variant="mono" weight={700} size={9} color={UV_GLOW} style={styles.uvLabel}>
        UV · 365 nm
      </Txt>
    </Animated.View>
  );
}

// The print on each state's passport cover, faint, in the cover's ink.
const MAX_W = 560;
function CoverPrint({ pattern, ink }: { pattern: CoverPattern; ink: string }) {
  const abs = { position: "absolute" as const };
  const fill = { ...abs, left: 0, right: 0, top: 0, bottom: 0 };
  const n = (gap: number) => Math.ceil(MAX_W / gap);
  let body: React.ReactNode = null;
  switch (pattern) {
    case "waves":
      body = Array.from({ length: 5 }).map((_, i) => (
        <View key={i} style={{ ...abs, left: -20, right: -20, top: i * 14 - 6, height: 18, borderRadius: 40, borderBottomWidth: 1.2, borderColor: ink }} />
      ));
      break;
    case "rings":
      body = [30, 52, 74, 96].map((r) => <View key={r} style={{ ...abs, right: 40 - r, top: 30 - r, width: r * 2, height: r * 2, borderRadius: r, borderWidth: 1.2, borderColor: ink }} />);
      break;
    case "rays":
      body = [-60, -40, -20, 0, 20, 40, 60].map((d) => <View key={d} style={{ ...abs, right: -150, top: 28, width: 320, height: 1.2, backgroundColor: ink, transform: [{ rotate: `${d}deg` }] }} />);
      break;
    case "lines":
      body = <View style={{ ...fill, justifyContent: "space-evenly" }}>{Array.from({ length: 7 }).map((_, i) => <View key={i} style={{ height: 1, backgroundColor: ink }} />)}</View>;
      break;
    case "diagonal":
      body = Array.from({ length: n(16) }).map((_, i) => <View key={i} style={{ ...abs, left: i * 16 - 40, top: -30, width: 1.2, height: 140, backgroundColor: ink, transform: [{ rotate: "35deg" }] }} />);
      break;
    case "grid":
      body = (
        <>
          <View style={{ ...fill, flexDirection: "row", gap: 11 }}>{Array.from({ length: n(12) }).map((_, i) => <View key={i} style={{ width: 1, backgroundColor: ink }} />)}</View>
          <View style={{ ...fill, justifyContent: "space-evenly" }}>{Array.from({ length: 6 }).map((_, i) => <View key={i} style={{ height: 1, backgroundColor: ink }} />)}</View>
        </>
      );
      break;
    case "chevrons":
      body = Array.from({ length: n(22) }).map((_, i) => (
        <View key={i} style={{ ...abs, left: i * 22, top: 18, width: 14, height: 14, borderTopWidth: 1.5, borderRightWidth: 1.5, borderColor: ink, transform: [{ rotate: "45deg" }] }} />
      ));
      break;
    case "dots":
      body = (
        <View style={{ ...fill, flexDirection: "row", flexWrap: "wrap", gap: 9, padding: 4 }}>
          {Array.from({ length: 220 }).map((_, i) => <View key={i} style={{ width: 2, height: 2, borderRadius: 1, backgroundColor: ink }} />)}
        </View>
      );
      break;
    case "checks":
      body = [0, 1, 2, 3, 4, 5].map((r) => (
        <View key={r} style={{ flexDirection: "row", height: 12 }}>
          {Array.from({ length: n(12) }).map((_, i) => <View key={i} style={{ width: 12, height: 12, backgroundColor: (i + r) % 2 ? ink : "transparent" }} />)}
        </View>
      ));
      break;
    case "weave":
      body = Array.from({ length: n(18) }).map((_, i) => (
        <View key={i} style={{ ...abs, left: i * 18 - 20, top: -20, width: 1.2, height: 120, backgroundColor: ink, transform: [{ rotate: i % 2 ? "28deg" : "-28deg" }] }} />
      ));
      break;
  }
  return (
    <View pointerEvents="none" style={{ ...fill, overflow: "hidden", opacity: 0.13 }}>
      {body}
    </View>
  );
}

function CoverBand({ gameCase, compact }: { gameCase: GameCase; compact?: boolean }) {
  const styles = useStyles();
  const st = styleFor(gameCase.coverNation ?? "");
  const dip = !!gameCase.diplomatic;
  const bg = dip ? "#141414" : st?.cover ?? "#555";
  const ink = dip ? "#D4AF37" : st?.coverInk ?? "#fff";
  return (
    <View style={[styles.cover, compact && styles.coverCompact, { backgroundColor: bg, borderColor: dip ? "#D4AF37" : "rgba(0,0,0,0.25)" }]} testID="doc-cover">
      {st && !dip && <CoverPrint pattern={st.design.pattern} ink={ink} />}
      <Flag nation={gameCase.coverNation ?? ""} width={46} />
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="display" weight={700} size={13} uppercase color={ink} letterSpacing={1.5} numberOfLines={1}>
          {gameCase.coverName}
        </Txt>
        <Txt variant="display" weight={700} size={18} uppercase color={ink} letterSpacing={2} numberOfLines={1}>
          {gameCase.title}
        </Txt>
      </View>
      {dip ? <Icon name="shield-crown-outline" size={22} color={ink} /> : st && <Icon name={st.design.crest as any} size={22} color={ink} />}
    </View>
  );
}

const INK_PAD = "#2B3F8F";

const useStyles = makeStyles((colors) => ({
  crestWrap: {
    ...({ position: "absolute" } as const),
    top: 70,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.07,
  },
  guard: {
    ...({ position: "absolute" } as const),
    top: 5,
    left: 5,
    right: 5,
    bottom: 5,
    borderWidth: 1.5,
    borderRadius: radius.sm,
    opacity: 0.4,
  },
  guardInner: {
    ...({ position: "absolute" } as const),
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderWidth: 1,
    borderRadius: 2,
  },
  taken: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginLeft: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1.2,
    borderColor: INK_PAD,
    borderRadius: 3,
    transform: [{ rotate: "-4deg" }],
  },
  microRow: {
    marginTop: spacing.sm,
    minHeight: 14,
    justifyContent: "center",
    paddingHorizontal: 4,
    borderRadius: radius.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(28,26,23,0.18)",
  },
  microTag: { position: "absolute", right: 2, top: 1 },
  loupe: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginVertical: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#5B4A2E",
    backgroundColor: "rgba(255,250,235,0.9)",
  },
  uvLayer: {
    ...({ position: "absolute" } as const),
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(44, 16, 92, 0.62)",
    borderRadius: radius.sm,
    overflow: "hidden",
  },
  uvBar: {
    ...({ position: "absolute" } as const),
    left: 0,
    right: 0,
    height: 26,
    backgroundColor: "rgba(170, 120, 255, 0.55)",
  },
  uvSealSpot: {
    ...({ position: "absolute" } as const),
    right: 18,
    top: "38%",
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: "#BFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  uvSealEmpty: { borderStyle: "dashed", borderColor: "rgba(191, 246, 255, 0.35)" },
  uvLabel: { ...({ position: "absolute" } as const), left: 10, bottom: 8, opacity: 0.8 },
  paper: {
    backgroundColor: colors.surfaceInverse,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.paperLine,
    padding: spacing.lg,
    overflow: "hidden",
  },
  // 0.5.1 compact desk (timed runs)
  paperCompact: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm },
  coverCompact: { marginHorizontal: -spacing.md, marginTop: -spacing.md, paddingHorizontal: spacing.md, paddingVertical: 7 },
  ruleCompact: { marginVertical: 6 },
  photoRowCompact: { marginBottom: 2 },
  photoCompact: { width: 58, height: 68 },
  fieldRowCompact: { paddingVertical: 4 },
  edgeShade: {
    ...({ position: "absolute" } as const),
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    backgroundColor: "rgba(60,40,10,0.07)",
  },
  curl: {
    ...({ position: "absolute" } as const),
    right: -13,
    bottom: -13,
    backgroundColor: "#D8CDB2",
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.12)",
    transform: [{ rotate: "45deg" }],
  },
  texture: {
    ...({ position: "absolute" } as const),
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.12,
  },
  cover: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginHorizontal: -spacing.lg,
    marginTop: -spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    overflow: "hidden",
  },
  watermarkWrap: {
    ...({ position: "absolute" } as const),
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  watermark: { opacity: 0.32, transform: [{ rotate: "-24deg" }] },
  docHeader: {
    gap: 2,
  },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  rule: {
    height: 1,
    backgroundColor: colors.paperLine,
    marginVertical: spacing.md,
  },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  photo: {
    width: 68,
    height: 82,
    borderWidth: 1.5,
    borderColor: colors.onSurfaceInverse,
    alignItems: "center",
    justifyContent: "flex-end",
    overflow: "hidden",
    backgroundColor: "#D3C7AC",
  },
  envelope: {
    ...({ position: "absolute" } as const),
    top: 54,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: "#EADBB4",
    borderWidth: 1,
    borderColor: "#B9A27A",
    borderRadius: 2,
    transform: [{ rotate: "8deg" }],
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 1, height: 2 },
    elevation: 3,
  },
  photoBars: {
    flexDirection: "row",
    gap: 2,
    marginTop: 4,
  },
  photoBar: {
    width: 4,
    height: 6,
    backgroundColor: colors.onSurfaceInverse,
  },
  photoMeta: {
    flex: 1,
    gap: 2,
  },
  fields: {
    gap: 2,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(28,26,23,0.12)",
  },
  fieldRowFlagged: {
    backgroundColor: "rgba(255,176,0,0.30)",
    borderWidth: 1.5,
    borderColor: colors.flag,
    borderBottomColor: colors.flag,
  },
  fieldRowRevealed: {
    backgroundColor: "rgba(239,68,68,0.20)",
  },
  fieldRowScanned: {
    backgroundColor: "rgba(255,176,0,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,176,0,0.55)",
    borderStyle: "dashed",
  },
  fieldLabelWrap: {
    width: 110,
  },
  fieldValueWrap: {
    flex: 1,
  },
  flagTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.flag,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  flagTagReveal: {
    backgroundColor: colors.error,
  },
  flagTagScan: {
    backgroundColor: colors.flag,
  },
  stampsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  stampMark: {
    borderWidth: 1.5,
    borderColor: colors.paperStamp,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.sm,
    transform: [{ rotate: "-3deg" }],
  },
}));
