import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { storage } from "@/src/storage";
import { DEFAULT_SHIFT_RULES, RunSummary, ShiftRules } from "@/src/game/types";
import { Cosmetics, DEFAULT_COSMETICS } from "@/src/cosmetics";
import { todayKey } from "@/src/game/rng";
import { applyRun, dailyStreakBonus, DEFAULT_PROGRESS, Progress, withDefaults } from "@/src/state/progress";
import { newlyEarned } from "@/src/game/commendations";
import { DEFAULT_REVIEW, ReviewState } from "@/src/game/reviewPolicy";
import {
  AdState,
  afterAd,
  afterRun,
  applyBonus,
  BonusId,
  Boosts,
  boostedXp,
  claim,
  DEFAULT_AD_STATE,
  DEFAULT_BOOSTS,
  forDay,
} from "@/src/monetize/schedule";
import { ownsSupporter } from "@/src/monetize/billing";
import { CloudSave, mergeSaves, sameSave, SAVE_VERSION } from "@/src/cloud/merge";
import { contractsOn } from "@/src/game/contracts";
import { cloudAvailable, readCloud, writeCloud } from "@/src/cloud";
import { applyReminder, ReminderTime } from "@/src/reminders";
import { GRAPHICS_MODES, GraphicsMode } from "@/src/graphics";

// A setting from a newer or damaged save falls back to its default.
function cleanSettings(s: Settings): Settings {
  return GRAPHICS_MODES.includes(s.graphics) ? s : { ...s, graphics: "auto" };
}

export type { Progress } from "@/src/state/progress";

export interface Settings {
  sound: boolean;
  haptics: boolean;
  colorblind: boolean;
  largeText: boolean;
  bigPapers: boolean; // 0.4: bigger writing on the papers themselves
  music: boolean;
  musicVolume: number; // 0..1
  reminder: ReminderTime; // 0.7: daily reminder (device only)
  reminderOffered: boolean; // 0.7: the one-time offer after a Daily Rush was shown
  graphics: GraphicsMode; // 1.0: AUTO / FULL / LOW (device only; filled on load for older saves)
  highContrast: boolean; // 1.0: stronger text and lines
  autoLow?: boolean; // 1.0: AUTO saw dropped frames on this phone and chose LOW
  seenLocker?: number; // 1.0: locker items unlocked when the player last opened the locker (for the NEW tag)
  radio?: RadioStation; // 1.0: the home radio's station, played on menus (device only; unset = the menu track)
}

export type RadioStation = "menu" | "run" | "ranked";

interface PlayerState {
  salt: number; // random per install: gives Rush its own daily rules on this device
  shiftRules: ShiftRules;
  cosmetics: Cosmetics;
  prefsAt: number; // when cosmetics/shiftRules last changed (for cloud merge)
  settings: Settings;
  progress: Progress;
  trainingDone: boolean;
  // Device-only (not in the cloud save): the purchase restores from Google
  // Play itself, and ad counters/boosts are per device.
  supporter: boolean; // cached; refreshed from Play Billing every launch
  ads: AdState;
  boosts: Boosts;
  review: ReviewState; // device-only: when to show the RATE button / Google's review card
}

const DEFAULT_STATE: PlayerState = {
  salt: 0,
  shiftRules: DEFAULT_SHIFT_RULES,
  cosmetics: DEFAULT_COSMETICS,
  prefsAt: 0,
  settings: { sound: true, haptics: true, colorblind: false, largeText: false, bigPapers: false, music: true, musicVolume: 0.6, reminder: "off", reminderOffered: false, graphics: "auto", highContrast: false },
  progress: DEFAULT_PROGRESS,
  trainingDone: false,
  supporter: false,
  ads: DEFAULT_AD_STATE,
  boosts: DEFAULT_BOOSTS,
  review: DEFAULT_REVIEW,
};

const STORAGE_KEY = "rush.player.v1";

export type CloudStatus = "off" | "syncing" | "synced" | "failed";

interface PlayerContextValue {
  ready: boolean;
  settings: Settings;
  progress: Progress;
  trainingDone: boolean;
  salt: number;
  shiftRules: ShiftRules;
  cosmetics: Cosmetics;
  supporter: boolean;
  ads: AdState;
  boosts: Boosts;
  review: ReviewState;
  /** rated: tapped RATE; hidden: closed the RATE button; asked: Google's review card was requested. */
  noteReview: (kind: "rated" | "hidden" | "asked") => void;
  cloud: { status: CloudStatus; at: number | null };
  setShiftRules: (r: ShiftRules) => void;
  setCosmetics: (c: Partial<Cosmetics>) => void;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  /** Records a finished run; returns the XP actually awarded (Overtime doubles it). */
  recordRun: (summary: RunSummary) => { xp: number; boosted: boolean; streakBonus: boolean; earned: string[]; contracts: string[]; contractXp: number };
  markTrainingDone: () => void;
  setSupporter: (owned: boolean) => void;
  /** Call after any ad finished showing (resets the 2-5 run gap). */
  noteAdShown: () => void;
  claimBonus: (id: BonusId) => void;
  syncNow: () => Promise<void>;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

function toSave(s: PlayerState): CloudSave {
  return {
    v: SAVE_VERSION,
    progress: s.progress,
    trainingDone: s.trainingDone,
    cosmetics: s.cosmetics,
    shiftRules: s.shiftRules,
    prefsAt: s.prefsAt,
  };
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PlayerState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const [cloud, setCloud] = useState<{ status: CloudStatus; at: number | null }>({ status: "off", at: null });
  const ref = useRef<PlayerState>(DEFAULT_STATE);
  const syncing = useRef(false);
  const cloudOk = useRef(false); // first successful sync done this session
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persist = useCallback((next: PlayerState) => {
    ref.current = next;
    setState(next);
    storage.setItem(STORAGE_KEY, next as any);
  }, []);

  const update = useCallback((fn: (s: PlayerState) => PlayerState) => persist(fn(ref.current)), [persist]);

  useEffect(() => {
    (async () => {
      const saved = await storage.getItem<any>(STORAGE_KEY, null);
      const freshSalt = (Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) >>> 0 || 1;
      if (!saved || typeof saved !== "object") {
        persist({ ...DEFAULT_STATE, salt: freshSalt, review: { ...DEFAULT_REVIEW, firstAt: Date.now() } });
      } else {
        const next: PlayerState = {
          ...DEFAULT_STATE,
          ...saved,
          salt: saved.salt || freshSalt,
          shiftRules: { ...DEFAULT_SHIFT_RULES, ...(saved.shiftRules ?? {}) },
          cosmetics: { ...DEFAULT_COSMETICS, ...(saved.cosmetics ?? {}) },
          settings: cleanSettings({ ...DEFAULT_STATE.settings, ...(saved.settings ?? {}) }),
          progress: withDefaults(saved.progress),
          ads: { ...DEFAULT_AD_STATE, ...(saved.ads ?? {}) },
          boosts: { ...DEFAULT_BOOSTS, ...(saved.boosts ?? {}) },
          review: { ...DEFAULT_REVIEW, ...(saved.review ?? {}) },
        };
        if (!next.review.firstAt) next.review = { ...next.review, firstAt: Date.now() };
        ref.current = next;
        setState(next);
      }
      setReady(true);
    })();
  }, [persist]);

  // ---------- Cloud save (Play Games Saved Games) ----------

  // Read the cloud, merge with this device (highest values win), keep the
  // merged result here and write it back if the cloud was behind.
  const syncNow = useCallback(async () => {
    if (!cloudAvailable() || syncing.current) return;
    syncing.current = true;
    setCloud((c) => ({ ...c, status: "syncing" }));
    try {
      const remote = await readCloud();
      if (remote === null) {
        setCloud((c) => ({ ...c, status: cloudOk.current ? "synced" : "failed" }));
        return;
      }
      const local = toSave(ref.current);
      const merged = remote.reduce(mergeSaves, local);
      // Merge again with what's on the device *now*: a run can finish while the
      // cloud read is in flight, and the merged copy above wouldn't have it.
      let final = merged;
      if (!sameSave(merged, local)) {
        update((s) => {
          final = mergeSaves(merged, toSave(s));
          return {
            ...s,
            progress: final.progress,
            trainingDone: final.trainingDone,
            cosmetics: final.cosmetics,
            shiftRules: final.shiftRules,
            prefsAt: final.prefsAt,
          };
        });
      } else final = mergeSaves(merged, toSave(ref.current));
      const cloudBehind = remote.length !== 1 || !sameSave(remote[0], final);
      const ok = cloudBehind ? await writeCloud(final) : true;
      if (ok) cloudOk.current = true;
      setCloud({ status: ok ? "synced" : "failed", at: ok ? Date.now() : null });
    } finally {
      syncing.current = false;
    }
  }, [update]);

  // Debounced write after progress or preferences change (only once the first
  // sync has merged, so a fresh install never overwrites the cloud).
  useEffect(() => {
    if (!ready || !cloudOk.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      syncNow();
    }, 2500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [ready, state.progress, state.cosmetics, state.shiftRules, state.trainingDone, syncNow]);

  // 0.7: keep the next week of Daily Rush reminders scheduled (skipping today
  // once today's Daily is done). Never asks for permission from here.
  useEffect(() => {
    if (!ready || state.settings.reminder === "off") return;
    applyReminder(state.settings.reminder, state.progress.lastDailyDay, false);
  }, [ready, state.settings.reminder, state.progress.lastDailyDay]);

  // Restore the Supporter pack (Google decides) and sync on launch and whenever
  // the app comes back to the foreground.
  useEffect(() => {
    if (!ready) return;
    const refresh = async () => {
      const owned = await ownsSupporter();
      if (owned !== null && owned !== ref.current.supporter) update((s) => ({ ...s, supporter: owned }));
      syncNow();
    };
    refresh();
    const sub = AppState.addEventListener("change", (st: string) => {
      if (st === "active") refresh();
    });
    return () => sub.remove();
  }, [ready, update, syncNow]);

  // ---------- Actions ----------

  const setSetting = useCallback(
    <K extends keyof Settings>(key: K, value: Settings[K]) => {
      update((s) => ({ ...s, settings: { ...s.settings, [key]: value } }));
    },
    [update],
  );

  const setShiftRules = useCallback(
    (r: ShiftRules) => update((s) => ({ ...s, shiftRules: r, prefsAt: Date.now() })),
    [update],
  );
  const setCosmetics = useCallback(
    (c: Partial<Cosmetics>) => update((s) => ({ ...s, cosmetics: { ...s.cosmetics, ...c }, prefsAt: Date.now() })),
    [update],
  );

  const markTrainingDone = useCallback(() => {
    if (ref.current.trainingDone) return;
    update((s) => ({ ...s, trainingDone: true }));
  }, [update]);

  const setSupporter = useCallback((owned: boolean) => update((s) => ({ ...s, supporter: owned })), [update]);

  const noteAdShown = useCallback(() => update((s) => ({ ...s, ads: afterAd(s.ads) })), [update]);

  const claimBonus = useCallback(
    (id: BonusId) => {
      const day = todayKey();
      update((s) => {
        const ads = forDay(s.ads, day);
        if (ads.claimed.includes(id)) return s;
        const r = applyBonus(s.boosts, id, Date.now());
        return {
          ...s,
          ads: claim(ads, day, id),
          boosts: r.boosts,
          progress: { ...s.progress, xp: s.progress.xp + r.xp },
        };
      });
    },
    [update],
  );

  const recordRun = useCallback(
    (summary: RunSummary) => {
      const s = ref.current;
      const p = s.progress;
      // 1.0: a streak's 7th Daily pays double XP (before any Overtime boost)
      const streakBonus = dailyStreakBonus(p, summary);
      const xpAward = boostedXp(s.boosts, streakBonus ? summary.xpEarned * 2 : summary.xpEarned);
      const day = todayKey();
      const next = applyRun(p, summary, xpAward.xp, day);
      persist({
        ...s,
        ads: afterRun(s.ads, day),
        boosts: xpAward.boosts,
        progress: next,
      });
      // Contracts this run completed, and the XP they paid (shown on the results).
      const before = contractsOn(p.contracts, day).done;
      const contracts = (next.contracts?.done ?? []).filter((id) => !before.includes(id));
      const contractXp = next.xp - p.xp - xpAward.xp;
      return { xp: xpAward.xp, boosted: xpAward.boosted, streakBonus, earned: newlyEarned(p, next).map((c) => c.id), contracts, contractXp };
    },
    [persist],
  );

  const noteReview = useCallback(
    (kind: "rated" | "hidden" | "asked") =>
      update((s) => {
        const r = s.review;
        if (kind === "rated") return { ...s, review: { ...r, rated: true } };
        if (kind === "hidden") return { ...s, review: { ...r, hiddenAt: Date.now() } };
        return { ...s, review: { ...r, asks: r.asks + 1, lastAskAt: Date.now() } };
      }),
    [update],
  );

  const value = useMemo<PlayerContextValue>(
    () => ({
      ready,
      settings: state.settings,
      progress: state.progress,
      trainingDone: state.trainingDone,
      salt: state.salt,
      shiftRules: state.shiftRules,
      cosmetics: state.cosmetics,
      supporter: state.supporter,
      ads: state.ads,
      boosts: state.boosts,
      review: state.review,
      noteReview,
      cloud,
      setShiftRules,
      setCosmetics,
      setSetting,
      recordRun,
      markTrainingDone,
      setSupporter,
      noteAdShown,
      claimBonus,
      syncNow,
    }),
    [ready, state, cloud, setSetting, setShiftRules, setCosmetics, recordRun, markTrainingDone, setSupporter, noteAdShown, claimBonus, syncNow, noteReview],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}
