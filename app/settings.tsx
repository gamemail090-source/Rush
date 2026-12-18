import Constants from "expo-constants";
import * as Linking from "expo-linking";
import { PRIVACY_URL } from "@/src/config";
import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { boardsConfigured, isSignedIn, signIn } from "@/src/leaderboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Panel } from "@/src/components/Panel";
import { usePlayer, Settings } from "@/src/state/player";
import { haptic } from "@/src/haptics";
import { playSfx } from "@/src/sound";
import { useRouter } from "expo-router";
import { hasMusic, MUSIC_CREDITS } from "@/src/musicTracks";
import { privacyOptionsRequired, showPrivacyOptions } from "@/src/monetize/ads";
import { cloudAvailable } from "@/src/cloud";
import { openStorePage, shareApp } from "@/src/review";
import { applyReminder, REMINDER_LABEL, ReminderTime, remindersAvailable } from "@/src/reminders";
import { GRAPHICS_LABEL, GRAPHICS_MODES, graphicsNote, resolveGraphics, useDeviceFacts } from "@/src/graphics";
import { DeskSurface } from "@/src/fx/DeskSurface";

export default function SettingsScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { settings, setSetting, progress, supporter, cloud, syncNow, noteReview } = usePlayer();
  const auth = useQuery({ queryKey: ["board-auth"], queryFn: isSignedIn });
  const online = boardsConfigured("rush");
  const privacy = useQuery({ queryKey: ["ad-privacy"], queryFn: privacyOptionsRequired });
  const music = hasMusic();
  const stepVolume = (d: number) => {
    const v = Math.round(Math.max(0, Math.min(1, settings.musicVolume + d)) * 10) / 10;
    setSetting("musicVolume", v);
    haptic("select", settings.haptics);
  };
  const cloudLine = !cloudAvailable()
    ? "Cloud save works in the Google Play version of the game."
    : !auth.data
      ? "Sign in to Play Games to keep your XP, rank and unlocks on your Google account."
      : cloud.status === "syncing"
        ? "Syncing…"
        : cloud.status === "synced" && cloud.at
          ? `Saved to your Google account · ${new Date(cloud.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
          : cloud.status === "failed"
            ? "Couldn't reach the cloud save. It will retry next time you play."
            : "Your progress follows your Google Play account to new devices.";

  const [reminderNote, setReminderNote] = React.useState<string | null>(null);
  const deviceFacts = useDeviceFacts(!!settings.autoLow);
  const graphicsLevel = resolveGraphics(settings.graphics, deviceFacts);
  const chooseReminder = async (t: ReminderTime) => {
    haptic("select", settings.haptics);
    const got = await applyReminder(t, progress.lastDailyDay, true);
    setSetting("reminder", got);
    setSetting("reminderOffered", true);
    setReminderNote(
      t !== "off" && got === "off"
        ? "Notifications are off for Rush. Turn them on in your phone's settings, then pick a time again."
        : got === "off"
          ? null
          : `We'll remind you at ${REMINDER_LABEL[got]} on days you haven't played the Daily Rush yet.`,
    );
  };

  const toggle = (key: keyof Settings) => {
    const nv = !settings[key];
    setSetting(key, nv);
    if (key === "haptics" && nv) haptic("medium", true);
    if (key === "sound" && nv) playSfx("tap", true);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <ScreenHeader title="SETTINGS" subtitle="DESK CONFIGURATION" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }} showsVerticalScrollIndicator={false}>
        <Panel title="GOOGLE PLAY GAMES" icon="google-play">
          <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary} style={{ lineHeight: 17 }}>
            {!online
              ? "Online rankings work in the Google Play version of the game."
              : auth.data
                ? "Signed in. Rush, Daily Rush and Ranked runs post to the global boards automatically."
                : "Sign in to post your runs to the global boards. Your Play Games name is shown to other players."}
          </Txt>
          {online && !auth.data && (
            <Pressable
              testID="settings-signin"
              onPress={async () => {
                if (await signIn()) syncNow();
                auth.refetch();
              }}
              style={[styles.saveBtn, { marginTop: spacing.md }]}
            >
              <Icon name="login" size={16} color={colors.onBrand} />
              <Txt variant="display" weight={700} size={13} uppercase color={colors.onBrand} letterSpacing={1}>
                SIGN IN
              </Txt>
            </Pressable>
          )}
        </Panel>

        <Panel title="CLOUD SAVE" icon="cloud-sync-outline">
          <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary} style={{ lineHeight: 17 }}>
            {cloudLine}
          </Txt>
          {cloudAvailable() && !!auth.data && (
            <Pressable testID="cloud-sync" onPress={() => syncNow()} style={[styles.saveBtn, { marginTop: spacing.md }]}>
              <Icon name="cloud-sync-outline" size={16} color={colors.onBrand} />
              <Txt variant="display" weight={700} size={13} uppercase color={colors.onBrand} letterSpacing={1}>
                SYNC NOW
              </Txt>
            </Pressable>
          )}
        </Panel>

        <Panel title="SUPPORTER PACK" icon="seal-variant">
          <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary} style={{ lineHeight: 17 }}>
            {supporter
              ? "Active. No ads between runs, daily bonuses without ads, and your Supporter desk and CRT colour."
              : "Removes ads between runs, unlocks daily bonuses without ads, and adds a Supporter desk and CRT colour."}
          </Txt>
          <Pressable testID="settings-supporter" onPress={() => router.push("/supporter")} style={[styles.saveBtn, { marginTop: spacing.md }]}>
            <Icon name={supporter ? "restore" : "cart-outline"} size={16} color={colors.onBrand} />
            <Txt variant="display" weight={700} size={13} uppercase color={colors.onBrand} letterSpacing={1}>
              {supporter ? "DETAILS & RESTORE" : "VIEW PACK"}
            </Txt>
          </Pressable>
        </Panel>

        <Panel title="SPREAD THE WORD" icon="bullhorn-outline">
          <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary} style={{ lineHeight: 17 }}>
            Rush is made by one small studio. A rating on Google Play or a share with a friend helps more than you'd think.
          </Txt>
          <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.md }}>
            <Pressable
              testID="settings-rate"
              onPress={() => {
                noteReview("rated");
                openStorePage();
              }}
              style={[styles.saveBtn, { flex: 1 }]}
            >
              <Icon name="star-outline" size={16} color={colors.onBrand} />
              <Txt variant="display" weight={700} size={13} uppercase color={colors.onBrand} letterSpacing={1}>
                RATE
              </Txt>
            </Pressable>
            <Pressable testID="settings-share" onPress={shareApp} style={[styles.saveBtn, { flex: 1 }]}>
              <Icon name="share-variant-outline" size={16} color={colors.onBrand} />
              <Txt variant="display" weight={700} size={13} uppercase color={colors.onBrand} letterSpacing={1}>
                SHARE
              </Txt>
            </Pressable>
          </View>
          <Pressable testID="settings-tutorial" onPress={() => router.push("/game?mode=career&day=1&guided=1")} style={{ marginTop: spacing.md }}>
            <Txt variant="mono" weight={700} size={11} color={colors.brand}>
              ▸ REPLAY THE GUIDED FIRST SHIFT
            </Txt>
          </Pressable>
        </Panel>

        <Panel title="FEEDBACK" icon="tune">
          <ToggleRow
            icon="music"
            label="MUSIC"
            desc={music ? "Menu and run soundtrack" : "Soundtrack coming in a later update"}
            value={settings.music}
            onToggle={() => toggle("music")}
            testID="toggle-music"
          />
          {music && settings.music && (
            <View style={styles.volumeRow}>
              <Txt variant="mono" weight={500} size={11} color={colors.onSurfaceSecondary} style={{ flex: 1 }}>
                MUSIC VOLUME
              </Txt>
              <Pressable testID="music-down" onPress={() => stepVolume(-0.1)} style={styles.stepBtn}>
                <Icon name="minus" size={16} color={colors.onSurface} />
              </Pressable>
              <Txt variant="mono" weight={700} size={13} color={colors.onSurface} style={{ width: 44, textAlign: "center" }}>
                {Math.round(settings.musicVolume * 100)}%
              </Txt>
              <Pressable testID="music-up" onPress={() => stepVolume(0.1)} style={styles.stepBtn}>
                <Icon name="plus" size={16} color={colors.onSurface} />
              </Pressable>
            </View>
          )}
          <Divider />
          <ToggleRow icon="volume-high" label="SOUND EFFECTS" desc="Stamp & verdict tones" value={settings.sound} onToggle={() => toggle("sound")} testID="toggle-sound" />
          <Divider />
          <ToggleRow icon="vibrate" label="HAPTICS" desc="Vibration on stamp & flag" value={settings.haptics} onToggle={() => toggle("haptics")} testID="toggle-haptics" />
        </Panel>

        {remindersAvailable() && (
          <Panel title="DAILY REMINDER" icon="bell-outline">
            <Txt variant="mono" weight={400} size={11} color={colors.onSurfaceSecondary}>
              A nudge when the Daily Rush is open. Skipped on days you've already played, and it stops after a week away.
            </Txt>
            <View style={styles.chipRow}>
              {(["off", "morning", "evening"] as ReminderTime[]).map((t) => {
                const on = settings.reminder === t;
                return (
                  <Pressable key={t} testID={`reminder-${t}`} onPress={() => chooseReminder(t)} style={[styles.chip, on && styles.chipOn]}>
                    <Txt variant="mono" weight={700} size={12} color={on ? colors.onBrand : colors.onSurface}>{REMINDER_LABEL[t]}</Txt>
                  </Pressable>
                );
              })}
            </View>
            {reminderNote && (
              <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>{reminderNote}</Txt>
            )}
          </Panel>
        )}

        <Panel title="GRAPHICS" icon="image-filter-hdr">
          <View style={styles.chipRow}>
            {GRAPHICS_MODES.map((m) => {
              const on = settings.graphics === m;
              return (
                <Pressable key={m} testID={`graphics-${m}`} onPress={() => {
                    setSetting("graphics", m);
                    // picking AUTO again gives this phone a fresh chance at FULL
                    if (m === "auto") setSetting("autoLow", false);
                  }} style={[styles.chip, on && styles.chipOn]}>
                  <Txt variant="mono" weight={700} size={12} color={on ? colors.onBrand : colors.onSurface}>{GRAPHICS_LABEL[m]}</Txt>
                </Pressable>
              );
            })}
          </View>
          <DeskSurface level={graphicsLevel} style={styles.graphicsPreview}>
            <Txt variant="poster" weight={600} size={13} uppercase letterSpacing={2} color={colors.posterCream}>
              {graphicsLevel === "full" ? "Painted desk" : "Simple desk"}
            </Txt>
          </DeskSurface>
          <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
            {graphicsNote(settings.graphics, graphicsLevel, deviceFacts)}
          </Txt>
        </Panel>

        <Panel title="ACCESSIBILITY" icon="eye-outline">
          <ToggleRow icon="palette-outline" label="COLORBLIND-SAFE" desc="Add labels to flags & markers" value={settings.colorblind} onToggle={() => toggle("colorblind")} testID="toggle-colorblind" />
          <Divider />
          <ToggleRow icon="format-size" label="LARGER TEXT" desc="Increase on-screen text size" value={settings.largeText} onToggle={() => toggle("largeText")} testID="toggle-largetext" />
          <Divider />
          <ToggleRow icon="text-box-search-outline" label="LARGE PRINT PAPERS" desc="Bigger writing on the documents you inspect" value={settings.bigPapers} onToggle={() => toggle("bigPapers")} testID="toggle-bigpapers" />
          <Divider />
          <ToggleRow icon="contrast-circle" label="HIGH CONTRAST" desc="Darker text and lines on paper, brighter on screens" value={settings.highContrast} onToggle={() => toggle("highContrast")} testID="toggle-contrast" />
        </Panel>

        <Panel title="SERVICE RECORD" icon="chart-box-outline">
          <View style={styles.statLine}>
            <Txt variant="mono" weight={500} size={12} color={colors.onSurfaceSecondary}>TOTAL XP</Txt>
            <Txt variant="mono" weight={700} size={13} color={colors.onSurface}>{progress.xp}</Txt>
          </View>
          <Divider />
          <View style={styles.statLine}>
            <Txt variant="mono" weight={500} size={12} color={colors.onSurfaceSecondary}>CASES REVIEWED</Txt>
            <Txt variant="mono" weight={700} size={13} color={colors.onSurface}>{progress.totalCases}</Txt>
          </View>
          <Divider />
          <View style={styles.statLine}>
            <Txt variant="mono" weight={500} size={12} color={colors.onSurfaceSecondary}>BEST SHIFT SCORE</Txt>
            <Txt variant="mono" weight={700} size={13} color={colors.onSurface}>{progress.bestOverall}</Txt>
          </View>
        </Panel>

        <View style={styles.about}>
          <Txt variant="mono" weight={400} size={10} color={colors.muted} style={{ textAlign: "center", lineHeight: 16 }}>
            CHECKPOINT: RUSH · v{Constants.expoConfig?.version ?? "?"}{"\n"}Progress is saved on this device and, when you sign in to Google
            Play Games, to your Google account.
          </Txt>
          {MUSIC_CREDITS.length > 0 && (
            <Txt variant="mono" weight={400} size={9} color={colors.muted} style={{ textAlign: "center", lineHeight: 14, marginTop: spacing.sm }}>
              MUSIC{"\n"}
              {MUSIC_CREDITS.join("\n")}
            </Txt>
          )}
          {!!privacy.data && (
            <Pressable testID="ad-privacy" onPress={() => showPrivacyOptions()} style={{ marginTop: spacing.sm }}>
              <Txt variant="mono" weight={700} size={11} color={colors.brand} style={{ textAlign: "center" }}>
                AD PRIVACY CHOICES
              </Txt>
            </Pressable>
          )}
          {PRIVACY_URL !== "" && (
            <Pressable testID="privacy-link" onPress={() => Linking.openURL(PRIVACY_URL)} style={{ marginTop: spacing.sm }}>
              <Txt variant="mono" weight={700} size={11} color={colors.brand} style={{ textAlign: "center" }}>
                PRIVACY POLICY
              </Txt>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function ToggleRow({
  icon,
  label,
  desc,
  value,
  onToggle,
  testID,
}: {
  icon: MdiName;
  label: string;
  desc: string;
  value: boolean;
  onToggle: () => void;
  testID: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable testID={testID} onPress={onToggle} style={styles.toggleRow}>
      <Icon name={icon} size={20} color={colors.onSurfaceSecondary} />
      <View style={{ flex: 1 }}>
        <Txt variant="display" weight={600} size={14} uppercase color={colors.onSurface} letterSpacing={1}>
          {label}
        </Txt>
        <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
          {desc}
        </Txt>
      </View>
      <View style={[styles.switch, value && styles.switchOn]}>
        <View style={[styles.knob, value && styles.knobOn]} />
      </View>
    </Pressable>
  );
}

function Divider() {
  const styles = useStyles();
  return <View style={styles.divider} />;
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  input: {
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.onSurface,
    fontFamily: "PlexMono-Medium",
    fontSize: 15,
    letterSpacing: 1,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.brand,
    borderRadius: radius.sm,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  chipRow: { flexDirection: "row", gap: spacing.sm, paddingVertical: spacing.sm },
  chip: { flex: 1, alignItems: "center", paddingVertical: spacing.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderStrong },
  chipOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  graphicsPreview: { height: 64, borderRadius: radius.md, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  switch: {
    width: 48,
    height: 28,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 2,
    justifyContent: "center",
  },
  switchOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  knob: {
    width: 20,
    height: 20,
    borderRadius: radius.sm,
    backgroundColor: colors.onSurfaceTertiary,
    alignSelf: "flex-start",
  },
  knobOn: { backgroundColor: colors.onBrand, alignSelf: "flex-end" },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: spacing.xs },
  statLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.xs },
  about: { paddingVertical: spacing.md },
  volumeRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xs, paddingLeft: 36 },
  stepBtn: {
    width: 34,
    height: 30,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
}));
