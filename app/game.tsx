import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler, Pressable, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { Txt } from "@/src/components/Txt";
import { Icon, MdiName } from "@/src/components/Icon";
import { Hud } from "@/src/components/Hud";
import { PaperDoc } from "@/src/components/PaperDoc";
import { SwipeDoc } from "@/src/components/SwipeDoc";
import { Flag } from "@/src/components/Flag";
import { NATIONS } from "@/src/game/data";
import { Stamp } from "@/src/components/Stamp";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { usePlayer } from "@/src/state/player";
import { generateRun, WEEKEND_EVENTS } from "@/src/game/generator";
import { CAREER_LENGTH, careerMonth, careerNewTool, careerStars, careerTools } from "@/src/game/career";
import { ambience as ambienceFor, dateLabelKey } from "@/src/game/ambience";
import { Coach, COACH_STEPS } from "@/src/components/Coach";
import { judge, isCorrect, isSnap, scoreCase, PERFECT_SHIFT_BONUS, TOOL_BONUS, timeForCase, COMBO_EVERY, COMBO_BONUS_SECONDS, grantBonusTime, RUSH_HOUR_EVERY, RUSH_HOUR_SECONDS, SNAP_CLOCK_BONUS, SNAP_POINTS, SPECIAL_BONUS } from "@/src/game/scoring";
import { setLastCases, setLastRun } from "@/src/game/runStore";
import { todayKey } from "@/src/game/rng";
import { Bulletin, CaseResult, Decision, Mode, Outcome, RunSummary, Severity } from "@/src/game/types";
import { isMode } from "@/src/game/modes";
import { playSfx, playCrowd } from "@/src/sound";
import { haptic, hapticBurst } from "@/src/haptics";
import { ScoreBreakdown } from "@/src/game/scoring";
import { BoothWindow, QUEUE_MAX, QUEUE_START, Reaction } from "@/src/components/BoothWindow";
import { Slam, StampedDoc } from "@/src/components/StampedDoc";
import { DeskLamp, InkTray, PileSheet } from "@/src/components/DeskFx";
import { DeskSurface } from "@/src/fx/DeskSurface";
import type { MomentKind } from "@/src/fx/Moments";
import { useGraphics } from "@/src/fx/useGraphics";
import { useFrameWatch } from "@/src/graphics";
import { effectiveStamp, stampById } from "@/src/game/locker";
import { kitForLevel, KIT_LEVELS, takenPrint } from "@/src/game/tools";
import { levelInfo } from "@/src/game/scoring";
import { FX, FxVerdict, impactDepth, imprintFor, inkStrength, slamVolume, sparksFor, stampTier } from "@/src/game/stampFx";

const pad = (n: number) => String(n).padStart(2, "0");

// Which fields each inspection tool can surface.
const SCALE_SET = new Set(["weight", "crate"]);
const SCANNER_SET = new Set(["expiry", "issue", "id", "dob"]);

type Tool = "scale" | "scanner";

interface Feedback {
  outcome: "correct" | "partial" | "mistake" | "wrongful";
  isTimeout: boolean;
  points: number;
  breakdown: ScoreBreakdown;
  reason: string;
  hadIssue: boolean;
  severity: Severity;
  decision: Decision | "timeout";
  bestDecision: Decision;
  flaggedCorrect: boolean;
  endRun: boolean;
  isStrikeout: boolean;
  extras: { label: string; value: number }[]; // Snap Call, special crossers
}

// Quick verdict shown over the desk in fast modes (no feedback card).
interface Flash {
  id: number;
  outcome: Outcome;
  isTimeout: boolean;
  penalty: number;
  bonus: number; // seconds added by a combo
  credit: number; // crossers credited (2 during rush hour)
  rushStart: boolean;
  reason: string;
  best: Decision;
  snap: boolean;
  snapBonus: number; // seconds added by a Snap Call
  special: string | null; // "WANTED CAUGHT" etc.
  specialBonus: number; // seconds
}

export default function Game() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const gfx = useGraphics();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; day?: string; guided?: string }>();
  const { settings, setSetting, recordRun, salt, shiftRules, progress, markTrainingDone, cosmetics, supporter } = usePlayer();
  // The player's stamp handle from the locker (plain wood if it isn't unlocked).
  const handle = useMemo(() => stampById(effectiveStamp(cosmetics.stamp, { progress, supporter })), [cosmetics.stamp, progress, supporter]);
  // The guided first shift (new players): coach cards over career day 1.
  const guided = params.guided === "1";
  const [coachStep, setCoachStep] = useState<number | null>(guided ? 0 : null);
  const coachRef = useRef<number | null>(guided ? 0 : null);
  const setCoach = (n: number | null) => {
    coachRef.current = n;
    setCoachStep(n);
  };
  const endCoach = () => {
    setCoach(null);
    markTrainingDone();
  };
  // Leaving the run. A new player who leaves the guided first shift has said
  // no to it: without this, home sent them straight back in (it opens the
  // tutorial until it's done). It stays under TUTORIAL on the home screen.
  const leaveRun = () => {
    if (guided) markTrainingDone();
    router.replace("/home");
  };

  const mode: Mode = isMode(params.mode) ? params.mode : "rush";
  const today = todayKey();

  // Rules: Ranked/Daily shared by everyone today, Rush this device's own for today,
  // Shift the player's chosen rules. Generated once per run.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const careerDayParam = Math.max(1, Math.min(CAREER_LENGTH, Number(params.day) || 1));
  // 0.4: Rush, Shift and Practice hand out tools by service level; shared runs
  // (Daily, Ranked, the First Month, the Forger's Last Job) issue the full kit.
  const run = useMemo(
    () => generateRun(mode, today, { salt, shift: shiftRules, careerDay: careerDayParam, kit: kitForLevel(levelInfo(progress.xp).level) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, today, careerDayParam],
  );
  const kit = run.kit ?? { lens: true, prints: true };
  // 0.7 gentle start: in the First Month, tools appear on the day they're taught.
  const careerKit = run.careerDay ? careerTools(run.careerDay) : { scan: true, uv: true, lens: true, prints: true };
  const newTool = run.careerDay ? careerNewTool(run.careerDay) : null;
  // The view behind the crosser: time of day now, today's weather.
  // 1.0: the First and Second Month are set in March and April 1984, so their weather follows
  // the shift's own date (no December snow in March).
  const ambDay = run.careerDay ? dateLabelKey(run.bulletin.dateLabel) ?? today : today;
  const amb = useMemo(
    // the Ferryman crosses at night, out of the river fog (Second Month, day 60; announced in that day's memo)
    () => (run.careerDay === 60 ? { sky: "night" as const, weather: "fog" as const, lanterns: false } : ambienceFor(new Date(), ambDay, run.event)),
    [ambDay, run.event, run.careerDay],
  );
  const prevBestRef = useRef(progress.best[mode] ?? 0);
  const config = run.config;
  const isCount = config.scoring === "count";
  const runClock = config.clock ?? 0;

  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const maxStreakRef = useRef(0);
  const strikesRef = useRef(0);
  const correctRef = useRef(0);
  const cleanRef = useRef(0); // 0.5.1: correct calls minus partial ones (HOLD on a criminal)
  const detainsRef = useRef(0);
  const resultsRef = useRef<CaseResult[]>([]);
  const flagRef = useRef<string | null>(null);
  const idxRef = useRef(0);
  const timeRef = useRef(timeForCase(config, 0));
  const caseTimeRef = useRef(timeForCase(config, 0));
  const toolUsedRef = useRef<Tool | null>(null);
  const toolHitRef = useRef(false);
  const clockRef = useRef(runClock);
  const bonusUsedRef = useRef(0); // bonus seconds this run (capped at BONUS_TIME_CAP)
  const endedRef = useRef(false);
  const flashIdRef = useRef(0);
  const processedRef = useRef(0);
  const rushEndRef = useRef(Infinity); // rush hour runs while the clock is above this
  const rushHoursRef = useRef(0);
  const lastTickRef = useRef(0);
  const lastSecRef = useRef(Math.ceil(runClock));
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const phaseRef = useRef<string>("bulletin");
  // Booth window: the queue behind the crosser (cosmetic pressure, never scored).
  const queueRef = useRef(QUEUE_START);
  const arrivalRef = useRef(0);
  const supervisorAtRef = useRef(0);
  const departIdRef = useRef(0);
  // Snap Call: when the current papers landed on the desk.
  const caseStartRef = useRef(0);
  const snapsRef = useRef(0);
  const caughtRef = useRef({ wanted: 0, bribes: 0, forger: 0, impostors: 0, micro: 0, prints: 0, ring: 0, ferryman: 0 });
  // The stamp: where the papers were let go, the stamped papers leaving the desk, the out-tray.
  const fromXRef = useRef(0);
  const slamIdRef = useRef(0);
  const pileCountRef = useRef(0);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [caseIndex, setCaseIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timeForCase(config, 0));
  const [caseTime, setCaseTime] = useState(timeForCase(config, 0));
  const [flaggedKey, setFlaggedKey] = useState<string | null>(null);
  const [phase, setPhase] = useState<"bulletin" | "countdown" | "inspect" | "feedback">("bulletin");
  const [countdown, setCountdown] = useState(3);
  const [rushHour, setRushHour] = useState(false);
  phaseRef.current = phase;
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [explain, setExplain] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showQuit, setShowQuit] = useState(false);
  const [toolUsed, setToolUsed] = useState<Tool | null>(null);
  const [scanKey, setScanKey] = useState<string | null>(null);
  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const [ruleAlert, setRuleAlert] = useState(false);
  const [clockLeft, setClockLeft] = useState(runClock);
  const [processed, setProcessed] = useState(0);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [uvOn, setUvOn] = useState(false);
  const [lensOn, setLensOn] = useState(false);
  const [printShown, setPrintShown] = useState<string | null>(null);
  const [queue, setQueue] = useState(QUEUE_START);
  const [supervisor, setSupervisor] = useState(false);
  const [departing, setDeparting] = useState<{ id: number; seed: number; reaction: Reaction; moment?: MomentKind | null } | null>(null);
  const [slams, setSlams] = useState<Slam[]>([]);
  const [pile, setPile] = useState<PileSheet[]>([]);
  const [pileCount, setPileCount] = useState(0);
  // The booth window keeps showing the crosser you stamped until the stamp lands,
  // so their reaction and the next face arrive together.
  const [heldFace, setHeldFace] = useState<{ id: string; seed: number; nervous: boolean } | null>(null);
  // Paused: the app went to the background (a call, the home button) or the
  // quit dialog is open. The clocks stop and the papers are covered, so a
  // pause can't be used to study them.
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused || showQuit;

  const gc = run.cases[caseIndex];
  const activeBulletin = run.bulletins[gc?.ruleVersion ?? 0] ?? run.bulletin;
  const ruleCount = activeBulletin.passport.length + activeBulletin.cargo.length;
  const multiplier = 1 + Math.min(Math.max(streak - 1, 0), 10) * 0.1;

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash((f) => (f && f.id === flash.id ? null : f)), flash.outcome === "correct" ? 650 : 1500);
    return () => clearTimeout(t);
  }, [flash]);

  useEffect(() => {
    if (!departing) return;
    // an arrest is kept short (the next crosser's face is hidden until the guards have gone; Ranked can give 3 s a crosser)
    const ms = departing.moment === "guards" || departing.moment === "caught" ? 620 : 700;
    const t = setTimeout(() => setDeparting((d) => (d && d.id === departing.id ? null : d)), ms);
    return () => clearTimeout(t);
  }, [departing]);

  useEffect(() => {
    if (!supervisor) return;
    const t = setTimeout(() => setSupervisor(false), 2600);
    return () => clearTimeout(t);
  }, [supervisor]);

  useEffect(() => {
    if (!ruleAlert) return;
    const t = setTimeout(() => setRuleAlert(false), 3200);
    return () => clearTimeout(t);
  }, [ruleAlert]);

  const finishRun = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    const results = resultsRef.current;
    const totalCases = results.length;
    const correctCases = correctRef.current;
    const cleanCases = cleanRef.current;
    const accuracy = totalCases > 0 ? correctCases / totalCases : 0;
    const perfectShift =
      config.strikes === 0 && !config.practice && totalCases === config.cases && cleanCases === totalCases && totalCases > 0;
    const perfectBonus = perfectShift ? PERFECT_SHIFT_BONUS : 0;
    const finalPoints = scoreRef.current + perfectBonus;
    const summary: RunSummary = {
      mode,
      score: isCount ? processedRef.current : finalPoints,
      points: finalPoints,
      processed: processedRef.current,
      rushHours: rushHoursRef.current,
      prevBest: prevBestRef.current,
      perfectBonus,
      totalCases,
      correctCases,
      cleanCases,
      detains: detainsRef.current,
      accuracy,
      maxStreak: maxStreakRef.current,
      perfectShift,
      xpEarned: Math.round(finalPoints / 10),
      dayKey: config.daily ? today : null,
      results,
      snaps: snapsRef.current,
      caught: { ...caughtRef.current },
      finale: mode === "showdown" ? caughtRef.current.forger >= 3 : undefined,
      careerDay: run.careerDay,
      stars: run.careerDay ? careerStars(correctCases, totalCases, cleanCases) : undefined,
      event: run.event,
    };
    if (guided) markTrainingDone();
    const awarded = recordRun(summary);
    setLastCases(run.cases, kit);
    setLastRun({ ...summary, xpEarned: awarded.xp, xpBoosted: awarded.boosted, xpStreakBonus: awarded.streakBonus, earned: awarded.earned, contracts: awarded.contracts, contractXp: awarded.contractXp });
    router.replace("/results");
  }, [config, mode, today, recordRun, router, isCount, run, guided, markTrainingDone]);

  // Moves to the next case (or ends the run). Shared by the feedback card's
  // NEXT button and the auto-advance in fast modes, so it only reads refs.
  const advanceRef = useRef<(endRun: boolean) => void>(() => {});

  const applyDecision = useCallback(
    (decision: Decision | "timeout") => {
      const currentCase = run.cases[idxRef.current];
      const isTimeout = decision === "timeout";
      const outcome = judge(currentCase.severity, decision);
      const flaggedCorrect =
        (decision === "hold" || decision === "detain") && currentCase.hasIssue && flagRef.current === currentCase.issueFieldKey;
      const toolBonus = outcome === "correct" && flaggedCorrect && toolHitRef.current ? TOOL_BONUS : 0;
      const good = isCorrect(outcome);
      const streakBefore = streakRef.current;
      const streakAfter = good ? streakRef.current + 1 : 0;
      if (coachRef.current !== null && coachRef.current <= 3) {
        coachRef.current = 4;
        setCoachStep(4);
      }
      const snap = !isTimeout && isSnap(outcome, (Date.now() - caseStartRef.current) / 1000);
      const sp = currentCase.special && outcome === "correct" ? SPECIAL_BONUS[currentCase.special] : null;
      if (snap) snapsRef.current += 1;
      if (sp && currentCase.special) {
        const k = currentCase.special === "bribe" ? "bribes" : currentCase.special === "impostor" ? "impostors" : currentCase.special;
        caughtRef.current = { ...caughtRef.current, [k]: caughtRef.current[k] + 1 };
      }
      const sc = scoreCase({
        outcome,
        severity: currentCase.severity,
        decision,
        flaggedCorrect,
        timeLeft: timeRef.current,
        timeLimit: caseTimeRef.current,
        streakAfter,
        toolBonus,
      });

      // Points modes: Snap Call and special crossers add flat points on top.
      const extras: { label: string; value: number }[] = [];
      if (!isCount) {
        if (snap) extras.push({ label: "SNAP", value: SNAP_POINTS });
        if (sp) extras.push({ label: sp.label, value: sp.points });
      }
      const extraPoints = extras.reduce((t, e) => t + e.value, 0);
      scoreRef.current = Math.max(0, scoreRef.current + sc.points + extraPoints);
      streakRef.current = streakAfter;
      maxStreakRef.current = Math.max(maxStreakRef.current, streakAfter);
      if (!good) strikesRef.current += 1;
      if (good) correctRef.current += 1;
      if (outcome === "correct") cleanRef.current += 1;
      if (decision === "detain" && outcome === "correct") detainsRef.current += 1;

      resultsRef.current.push({
        index: idxRef.current,
        type: currentCase.type,
        severity: currentCase.severity,
        decision,
        bestDecision: currentCase.bestDecision,
        outcome,
        flaggedCorrect,
        points: sc.points + extraPoints,
        hadIssue: currentCase.hasIssue,
        reason: currentCase.issueReason,
        nation: currentCase.nation,
        special: currentCase.special,
        snap,
        regular: currentCase.regular ? { id: currentCase.regular.id, beat: currentCase.regular.beat } : undefined,
      });

      setScore(scoreRef.current);
      setStreak(streakAfter);
      setStrikes(strikesRef.current);
      queueRef.current = Math.max(0, queueRef.current - 1);
      setQueue(queueRef.current);
      // Crossers processed, combos and rush hour (Rush clock modes only).
      let bonus = 0;
      let snapBonus = 0;
      let specialBonus = 0;
      let rushStart = false;
      let credit = good ? 1 : 0;
      const inRush = runClock > 0 && clockRef.current > rushEndRef.current;
      if (runClock > 0) {
        if (good) {
          credit = inRush ? 2 : 1;
          if (streakAfter % COMBO_EVERY === 0) {
            bonus = grantBonusTime(bonusUsedRef.current, COMBO_BONUS_SECONDS);
            bonusUsedRef.current += bonus;
            clockRef.current += bonus;
          }
          if (snap) {
            snapBonus = grantBonusTime(bonusUsedRef.current, SNAP_CLOCK_BONUS);
            bonusUsedRef.current += snapBonus;
            clockRef.current += snapBonus;
          }
          if (sp) {
            specialBonus = grantBonusTime(bonusUsedRef.current, sp.seconds);
            bonusUsedRef.current += specialBonus;
            clockRef.current += specialBonus;
          }
          if (streakAfter % RUSH_HOUR_EVERY === 0 && !inRush) {
            rushEndRef.current = clockRef.current - RUSH_HOUR_SECONDS;
            rushHoursRef.current += 1;
            rushStart = true;
          }
        } else if (inRush) {
          rushEndRef.current = clockRef.current; // a mistake ends rush hour
        }
      }
      processedRef.current += credit;
      setProcessed(processedRef.current);

      if (rushStart) setRushHour(true);

      // The stamp comes down on these papers (StampedDoc), and everything the
      // player hears and feels lands with it, FX.IMPACT_MS after the release.
      const stamped = !isTimeout;
      const tier = stampTier(good ? streakAfter : 0, runClock > 0 && good && (inRush || rushStart));
      slamIdRef.current += 1;
      const slamId = slamIdRef.current;
      const slam: Slam = {
        id: slamId,
        caseIndex: idxRef.current,
        verdict: decision as FxVerdict,
        good,
        fromX: fromXRef.current,
        tier,
        ink: inkStrength(good ? streakAfter : streakBefore),
        depth: impactDepth(good ? streakAfter : 0),
        imprint: imprintFor(currentCase.photoSeed ^ (idxRef.current * 7919)),
        sparks: sparksFor(currentCase.photoSeed + idxRef.current),
      };
      fromXRef.current = 0;
      setSlams((list) => [...list.slice(-2), slam]);
      if (stamped) {
        pileCountRef.current += 1;
        setPileCount(pileCountRef.current);
        setPile((p) => [...p.slice(-7), { id: slamId, verdict: decision as Decision, tier }]);
        if (config.fast) setHeldFace({ id: currentCase.id, seed: currentCase.faceSeed ?? currentCase.photoSeed, nervous: !!currentCase.nervous });
      }
      const vol = slamVolume(good ? streakAfter : streakBefore);
      const land = () => {
        const s = settingsRef.current;
        if (stamped) playSfx(tier === "gold" ? "slam_gold" : "slam", s.sound, vol);
        if (sp) {
          // 1.0: a brass sting for the WANTED face, the Forger or the Ferryman; the klaxon for the rest
          const big = currentCase.special === "wanted" || currentCase.special === "forger" || currentCase.special === "ferryman";
          playCrowd(big ? "sting" : "alarm", s.sound);
          hapticBurst(s.haptics);
        } else if (rushStart) {
          playSfx("siren", s.sound, 0.8);
          hapticBurst(s.haptics);
        } else if (good) {
          if (bonus > 0) playSfx("correct", s.sound, 0.7);
          haptic(stamped ? "heavy" : "success", s.haptics);
        } else {
          playSfx("buzz", s.sound);
          haptic("error", s.haptics);
        }
        // The crosser leaves the window (relieved, annoyed or led away) and the line moves up.
        departIdRef.current += 1;
        setHeldFace(null);
        setDeparting({
          id: departIdRef.current,
          seed: currentCase.faceSeed ?? currentCase.photoSeed,
          // a wrongful DETAIN gets outrage, not shock
          reaction: decision === "clear" ? "relief" : decision === "detain" ? (good ? "shock" : "scowl") : "scowl",
          // 1.0 big moments, after the stamp: guards for a DETAIN, a CAUGHT stamp on the poster for the
          // WANTED face, the Forger or the Ferryman, a green gate light for a right CLEAR
          moment:
            decision === "detain"
              ? good && (currentCase.special === "wanted" || currentCase.special === "forger" || currentCase.special === "ferryman")
                ? "caught"
                : "guards"
              : decision === "clear" && good
                ? "cleared"
                : null,
        });
        playCrowd(decision === "clear" ? "murmur" : decision === "detain" ? "gasp" : "grumble", s.sound);
        if (decision === "detain") setTimeout(() => playCrowd("boots", settingsRef.current.sound), 120);
      };
      if (stamped) setTimeout(land, FX.IMPACT_MS);
      else land();

      const nextIndex = idxRef.current + 1;
      const isStrikeout = config.strikes > 0 && strikesRef.current >= config.strikes;
      const noMore = nextIndex >= config.cases;

      if (config.fast) {
        // Rush-style: flash the verdict, take the time penalty, keep moving.
        const penalty = !good && config.penalty ? config.penalty : 0;
        if (penalty > 0) {
          clockRef.current = Math.max(0, clockRef.current - penalty);
          setClockLeft(clockRef.current);
        }
        flashIdRef.current += 1;
        setFlash({
          id: flashIdRef.current,
          outcome,
          isTimeout,
          penalty,
          bonus,
          credit,
          rushStart,
          reason: currentCase.issueReason,
          best: currentCase.bestDecision,
          snap,
          snapBonus,
          special: sp ? sp.label : null,
          specialBonus,
        });
        const clockOut = runClock > 0 && clockRef.current <= 0;
        advanceRef.current(isStrikeout || noMore || clockOut);
        return;
      }

      setFeedback({
        outcome,
        isTimeout,
        points: sc.points,
        breakdown: sc,
        reason: currentCase.issueReason,
        hadIssue: currentCase.hasIssue,
        severity: currentCase.severity,
        decision,
        bestDecision: currentCase.bestDecision,
        flaggedCorrect,
        endRun: isStrikeout || noMore,
        isStrikeout,
        extras,
      });
      phaseRef.current = "feedback";
      setPhase("feedback");
    },
    [run, config, runClock, isCount],
  );

  // Timers: the whole-run clock (Rush) and the per-case countdown (Shift, Ranked).
  // One interval for the whole run, measured with real elapsed time, so the
  // clock can't drift or gain time between crossers (it's a leaderboard stat).
  const applyRef = useRef(applyDecision);
  applyRef.current = applyDecision;
  const finishRef = useRef(finishRun);
  finishRef.current = finishRun;
  const ticking = phase === "inspect" || phase === "feedback";
  // 1.0 AUTO graphics: if runs keep dropping frames at FULL, switch this phone to LOW (once; Settings explains)
  useFrameWatch(ticking && gfx === "full" && settings.graphics === "auto" && !settings.autoLow, () => setSetting("autoLow", true));
  useEffect(() => {
    if (!ticking || (!config.timed && runClock <= 0)) return;
    lastTickRef.current = Date.now();
    const id = setInterval(() => {
      if (endedRef.current) return;
      if (pausedRef.current) {
        lastTickRef.current = Date.now(); // time spent paused never counts
        return;
      }
      const now = Date.now();
      const dt = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;
      if (runClock > 0) {
        clockRef.current = Math.max(0, clockRef.current - dt);
        setClockLeft(clockRef.current);
        setRushHour(clockRef.current > rushEndRef.current);
        // Last ten seconds: a tick and a tap each second.
        const sec = Math.ceil(clockRef.current);
        if (sec !== lastSecRef.current) {
          lastSecRef.current = sec;
          if (sec <= 10 && sec > 0) {
            playSfx("tick", settingsRef.current.sound);
            haptic("light", settingsRef.current.haptics);
          }
        }
        if (clockRef.current <= 0) {
          finishRef.current();
          return;
        }
      }
      // New arrivals join the queue at a steady pace; a quick inspector keeps it short.
      if (phaseRef.current === "inspect") arrivalRef.current += dt; // not while reading a feedback card
      const every = run.event === "festival" ? 1.5 : runClock > 0 ? 2.4 : 3;
      if (arrivalRef.current >= every) {
        arrivalRef.current -= every;
        if (queueRef.current < QUEUE_MAX) {
          queueRef.current += 1;
          setQueue(queueRef.current);
        }
        if (queueRef.current >= QUEUE_MAX && now - supervisorAtRef.current > 15000) {
          supervisorAtRef.current = now;
          setSupervisor(true);
          haptic("warning", settingsRef.current.haptics);
        }
      }
      // The per-case timer pauses while the feedback card is open (Shift).
      if (config.timed && phaseRef.current === "inspect") {
        timeRef.current = Math.max(0, timeRef.current - dt);
        setTimeLeft(timeRef.current);
        if (timeRef.current <= 0) applyRef.current("timeout");
      }
    }, 100);
    return () => clearInterval(id);
  }, [ticking, config.timed, runClock, run.event]);

  // Leaving the app mid-run pauses it (before 0.5 the clock kept running and a
  // phone call could end a Ranked run).
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st: string) => {
      if (st !== "active" && !endedRef.current && phaseRef.current !== "bulletin") setPaused(true);
    });
    return () => sub.remove();
  }, []);

  const leaveRunRef = useRef(leaveRun);
  leaveRunRef.current = leaveRun;
  // Android's back button asks before abandoning a run.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (endedRef.current) return false;
      if (phaseRef.current === "bulletin") {
        leaveRunRef.current();
        return true;
      }
      setShowQuit(true);
      return true;
    });
    return () => sub.remove();
  }, []);

  const resume = () => {
    lastTickRef.current = Date.now();
    caseStartRef.current = Date.now(); // a fresh start on the papers for Snap Call
    setPaused(false);
  };

  // 3-2-1 before timed competitive runs.
  useEffect(() => {
    if (phase !== "countdown" || paused || showQuit) return;
    if (countdown <= 0) {
      haptic("heavy", settingsRef.current.haptics);
      playSfx("stamp", settingsRef.current.sound);
      caseStartRef.current = Date.now();
      setPhase("inspect");
      return;
    }
    haptic("light", settingsRef.current.haptics);
    playSfx("tick", settingsRef.current.sound);
    const t = setTimeout(() => setCountdown((c) => c - 1), 650);
    return () => clearTimeout(t);
  }, [phase, countdown, paused, showQuit]);

  const resetCaseTools = () => {
    setUvOn(false);
    setLensOn(false);
    setPrintShown(null);
    toolUsedRef.current = null;
    toolHitRef.current = false;
    setToolUsed(null);
    setScanKey(null);
    setScanMsg(null);
  };

  const beginRun = () => {
    // the Ferryman's night: a fog horn across the river (Second Month, day 60)
    if (run.careerDay === 60) playCrowd("foghorn", settingsRef.current.sound);
    const t = timeForCase(config, 0);
    timeRef.current = t;
    caseTimeRef.current = t;
    setCaseTime(t);
    setTimeLeft(t);
    if (runClock > 0 || config.ranked) {
      setCountdown(3);
      setPhase("countdown");
    } else {
      caseStartRef.current = Date.now();
      setPhase("inspect");
    }
  };

  const toggleFlag = (key: string) => {
    if (phase !== "inspect") return;
    const nv = flagRef.current === key ? null : key;
    flagRef.current = nv;
    setFlaggedKey(nv);
    if (nv && coachRef.current === 2) setCoach(3);
    playSfx("tap", settingsRef.current.sound);
    haptic("medium", settingsRef.current.haptics);
  };

  const useTool = (tool: Tool) => {
    if (phase !== "inspect" || toolUsedRef.current) return;
    toolUsedRef.current = tool;
    setToolUsed(tool);
    playSfx("tap", settingsRef.current.sound);
    haptic("light", settingsRef.current.haptics);
    const set = tool === "scale" ? SCALE_SET : SCANNER_SET;
    if (gc.issueFieldKey && set.has(gc.issueFieldKey)) {
      toolHitRef.current = true;
      setScanKey(gc.issueFieldKey);
      setScanMsg(tool === "scale" ? "SCALE · reading off — inspect highlighted field" : "SCANNER · anomaly detected — inspect highlighted field");
    } else {
      setScanMsg(tool === "scale" ? "SCALE · gross weight reads normal" : "SCANNER · no document anomalies found");
    }
  };

  // UV lamp: works on any passport-type document, any number of times, and
  // doesn't use up the case's SCALE / SCANNER. Every forgery lacks the seal.
  const toggleUv = () => {
    if (phase !== "inspect" || gc?.uvSeal === undefined) return;
    const on = !uvOn;
    setUvOn(on);
    playSfx("tap", settingsRef.current.sound);
    haptic(on ? "medium" : "light", settingsRef.current.haptics);
    if (on) {
      if (gc.uvSeal === false) toolHitRef.current = true;
      setScanMsg(gc.uvSeal ? "UV LAMP · the Ministry seal glows" : "UV LAMP · no Ministry seal on this document");
    }
  };

  // 0.4 LENS: the magnifier over the microprint (passport-type papers). Free to use.
  const toggleLens = () => {
    if (phase !== "inspect" || !kit.lens || !gc?.micro) return;
    const on = !lensOn;
    setLensOn(on);
    playSfx("tap", settingsRef.current.sound);
    haptic("light", settingsRef.current.haptics);
    if (on) {
      if (gc.microOk === false) toolHitRef.current = true;
      setScanMsg("LENS · read the microprint along the bottom of the page");
    }
  };

  // 0.4 INK PAD: take the crosser's print once and set it beside PRINT CLASS.
  const takePrint = () => {
    if (phase !== "inspect" || !kit.prints || printShown || !gc?.print) return;
    const p = takenPrint(gc) ?? null;
    setPrintShown(p);
    playSfx("slide", settingsRef.current.sound, 0.6);
    haptic("medium", settingsRef.current.haptics);
    if (p && p !== gc.print) toolHitRef.current = true;
    setScanMsg(`INK PAD · print taken: ${p} · compare it with PRINT CLASS`);
  };

  const stamp = (decision: Decision, fromX = 0) => {
    if (phase !== "inspect") return;
    // The slam sound and haptic land with the stamp (see applyDecision).
    fromXRef.current = fromX;
    applyDecision(decision);
  };

  // The stamped papers leave the desk: a swish through the gate, a shove back
  // across the counter, or the clank of the detention slot.
  const onSlamExit = (v: FxVerdict) => {
    const snd = v === "clear" ? "slide" : v === "hold" ? "shove" : v === "detain" ? "clank" : null;
    if (snd) playSfx(snd, settingsRef.current.sound, v === "detain" ? 0.8 : 0.6);
  };
  const onSlamDone = (id: number) => setSlams((list) => list.filter((x) => x.id !== id));

  advanceRef.current = (endRun: boolean) => {
    if (coachRef.current === 4) setCoach(5);
    if (endRun) {
      finishRun();
      return;
    }
    const prevVersion = run.cases[idxRef.current].ruleVersion;
    const ni = idxRef.current + 1;
    const newVersion = run.cases[ni]?.ruleVersion ?? prevVersion;
    const t = timeForCase(config, ni);
    idxRef.current = ni;
    flagRef.current = null;
    timeRef.current = t;
    caseTimeRef.current = t;
    setCaseIndex(ni);
    setFlaggedKey(null);
    setTimeLeft(t);
    setCaseTime(t);
    setExplain(false);
    setFeedback(null);
    resetCaseTools();
    setPhase("inspect");
    caseStartRef.current = Date.now();
    playCrowd("paper", settingsRef.current.sound);
    if (newVersion !== prevVersion) {
      setRuleAlert(true);
      playSfx("tap", settingsRef.current.sound);
      haptic("warning", settingsRef.current.haptics);
    }
  };

  const next = () => advanceRef.current(!!feedback?.endRun);

  const caseLabel =
    runClock > 0 || config.strikes > 0 ? `CROSSER #${caseIndex + 1}` : `${pad(caseIndex + 1)}/${config.cases}`;

  // ---- BULLETIN PHASE ----
  if (phase === "bulletin") {
    return (
      <View style={[styles.root, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.bulletinHeader}>
          <Pressable testID="bulletin-quit" onPress={leaveRun} style={styles.iconBtn}>
            <Icon name="chevron-left" size={22} color={colors.onSurface} />
          </Pressable>
          <Txt variant="display" weight={700} size={20} uppercase color={colors.onSurface} letterSpacing={2}>
            {config.label}
          </Txt>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }} showsVerticalScrollIndicator={false}>
          {run.memo && (
            <View style={styles.memo} testID="career-memo">
              <Txt variant="mono" weight={700} size={10} color={colors.onSurfaceTertiary} letterSpacing={1.5}>
                {run.careerDay ? `MINISTRY MEMO · ${careerMonth(run.careerDay).name} · DAY ${careerMonth(run.careerDay).day}` : "A CALLING CARD, LEFT ON YOUR STAMP"}
              </Txt>
              <Txt variant="display" weight={700} size={17} uppercase color={colors.onSurfaceInverse} letterSpacing={1}>
                {run.memo[0]}
              </Txt>
              {run.memo.slice(1).map((l, i) => (
                <Txt key={i} variant="mono" weight={400} size={12} color={colors.onSurfaceInverse} style={{ lineHeight: 18 }}>
                  {l}
                </Txt>
              ))}
            </View>
          )}
          {run.event && (
            <View style={styles.eventBox} testID="weekend-event">
              <Icon name={WEEKEND_EVENTS[run.event].icon as MdiName} size={22} color={colors.onWarning} />
              <View style={{ flex: 1 }}>
                <Txt variant="display" weight={700} size={15} uppercase color={colors.onWarning} letterSpacing={1.5}>
                  WEEKEND EVENT · {WEEKEND_EVENTS[run.event].name}
                </Txt>
                <Txt variant="mono" weight={400} size={11} color={colors.onWarning} style={{ lineHeight: 16 }}>
                  {WEEKEND_EVENTS[run.event].blurb}
                </Txt>
              </View>
            </View>
          )}
          <BulletinView bulletin={run.bulletin} collapseAlways={(progress.runs ?? 0) >= 3 && !run.careerDay} />
          <View style={styles.briefBox}>
            <Icon name="information-outline" size={16} color={colors.brand} />
            <Txt variant="mono" weight={400} size={12} color={colors.onSurfaceSecondary} style={{ flex: 1, lineHeight: 18 }}>
              {runClock > 0
                ? `${runClock} seconds on the clock. Every correct call processes one crosser. A wrong call costs ${config.penalty ?? 0} seconds; a SNAP CALL (right within 2 s) adds half a second. Today's rules stay at the top of the screen; forged papers always give themselves away. Watch for the face on the WANTED poster, impostors whose photo isn't them, envelopes of money and The Forger: DETAIN them for bonus time (bonus time tops out at 60 seconds a run).${run.bulletin.quick.twists.length ? (mode === "rush" ? " This week's Ministry directive is highlighted in the rules." : " Daily Rush has today's curveballs too: read the highlighted rules.") : ""}`
                : config.ranked
                  ? "Three strikes and you're out. The full rule book applies, and every tier adds more rules: more denied nations, a second watch-list name, issue dates, age limits. From Silver, some forgeries only show under the UV LAMP. Regulations also change every 8 to 14 crossers, and the clock shrinks."
                  : run.careerDay
                    ? `Tap the field that breaks a rule to FLAG it, then stamp CLEAR, HOLD or DETAIN. ${config.timed ? `${config.time} seconds per crosser. ` : "No clock today. "}Fast correct calls are SNAP CALLS for bonus points. One star opens tomorrow's shift; a shift with no mistakes earns three.`
                    : "Tap any field that breaks a rule to FLAG it, then stamp CLEAR, HOLD or DETAIN. The SCALE and SCANNER surface hidden faults for bonus points, and the UV LAMP shows the Ministry seal on genuine passports (forgeries have none). Correct calls within 2 seconds are SNAP CALLS."}
            </Txt>
          </View>
        </ScrollView>
        {/* 0.5.1: always on screen, so a returning player can start without scrolling the rules */}
        <View style={styles.beginBar}>
          <PrimaryButton testID="begin-inspection" label="BEGIN INSPECTION" icon="stamper" size="lg" onPress={beginRun} />
        </View>
      </View>
    );
  }

  // ---- INSPECT / FEEDBACK ----
  // 0.5.1: timed runs use a tighter desk (one-row HUD, compact papers) so the
  // whole document fits without scrolling under the clock.
  const compactDesk = config.timed || runClock > 0;
  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      {/* 1.0: the whole booth sits on the wooden desk (painted in FULL, flat in LOW) */}
      <DeskSurface level={gfx} lamp={false} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={styles.gameArea}>
        <DeskLamp sky={amb.sky} />
        <Hud
          caseLabel={caseLabel}
          scoreLabel={isCount ? "PROCESSED" : "SCORE"}
          score={isCount ? processed : score}
          streak={streak}
          multiplier={isCount ? (rushHour ? 2 : 1) : multiplier}
          timed={config.timed || runClock > 0}
          timeLeft={runClock > 0 ? clockLeft : timeLeft}
          timeLimit={runClock > 0 ? runClock : caseTime}
          strikes={strikes}
          maxStrikes={config.strikes}
          onRules={() => setShowRules(true)}
          onQuit={() => setShowQuit(true)}
          best={mode === "rush" || mode === "daily" || mode === "ranked" || mode === "shift" ? prevBestRef.current : undefined}
          compact={compactDesk}
        />

        {config.rules === "light" && (
          <Pressable testID="rule-strip" onPress={() => setShowRules(true)}>
            <RuleStrip bulletin={activeBulletin} />
          </Pressable>
        )}

        {gc && (
          <View>
          <BoothWindow
            caseId={heldFace?.id ?? gc.id}
            seed={heldFace?.seed ?? gc.faceSeed ?? gc.photoSeed}
            nervous={heldFace ? heldFace.nervous : !!gc.nervous}
            departing={departing}
            queue={runClock > 0 || config.timed ? queue : null}
            supervisor={supervisor}
            wanted={run.wanted ?? null}
            regular={!heldFace && gc.regular ? { name: gc.regular.name, note: gc.regular.note } : null}
            ambience={amb}
            compact={compactDesk}
            bribe={!heldFace && !!gc.bribe}
            rushHour={rushHour}
            holdNext={!config.fast}
            date={(() => {
              // The active rule set's date (Ranked's rule changes bring a new one).
              const [d, m, y] = activeBulletin.dateLabel.split(".").map(Number);
              return d && m && y ? { d, m, y } : null;
            })()}
          />
          {/* 0.5.1: the verdict shows over the booth panel, so it never covers or pushes the next papers */}
          {flash && <FlashBanner flash={flash} overlay />}
          </View>
        )}

        {rushHour && (
          <Animated.View entering={FadeInDown.duration(160)} style={styles.rushHour} testID="rush-hour">
            <Icon name="lightning-bolt" size={16} color={colors.onWarning} />
            <Txt variant="display" weight={700} size={14} uppercase color={colors.onWarning} letterSpacing={2}>
              RUSH HOUR · EVERY CROSSER COUNTS ×2
            </Txt>
          </Animated.View>
        )}

        {ruleAlert && (
          <Animated.View entering={FadeInDown.duration(220)} style={styles.ruleAlert}>
            <Icon name="bell-alert" size={16} color={colors.onWarning} />
            <Txt variant="display" weight={700} size={13} uppercase color={colors.onWarning} letterSpacing={1}>
              REGULATIONS UPDATED — REVIEW RULE BOOK
            </Txt>
          </Animated.View>
        )}

        {flash && !gc && <FlashBanner flash={flash} />}

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingVertical: spacing.md, gap: spacing.md }}
          showsVerticalScrollIndicator={false}
        >
          <View>
            <View key={caseIndex}>
              <SwipeDoc
                enabled={phase === "inspect"}
                hidden={slams.some((x) => x.caseIndex === caseIndex)}
                enterDelay={caseIndex === 0 ? 0 : FX.ENTER_DELAY_MS}
                onVerdict={stamp}
                onArm={(d) => d && haptic("medium", settingsRef.current.haptics)}
                handle={handle}
              >
                <PaperDoc
                  gameCase={gc}
                  flaggedKey={flaggedKey}
                  onFlag={toggleFlag}
                  colorblind={settings.colorblind}
                  revealKey={explain ? gc.issueFieldKey : null}
                  scanKey={scanKey}
                  uv={uvOn}
                  lens={lensOn}
                  taken={printShown}
                  big={settings.bigPapers}
                  compact={compactDesk}
                  hideMicro={!kit.lens}
                  hidePrint={!kit.prints}
                />
              </SwipeDoc>
            </View>
            {slams.map((sl) => {
              const sc = run.cases[sl.caseIndex];
              return (
                <StampedDoc
                  key={sl.id}
                  slam={sl}
                  hold={phase === "feedback" && sl.caseIndex === caseIndex}
                  onExitStart={onSlamExit}
                  onDone={onSlamDone}
                  handle={handle}
                >
                  <PaperDoc
                    gameCase={sc}
                    flaggedKey={sl.caseIndex === caseIndex ? flaggedKey : null}
                    onFlag={() => {}}
                    colorblind={settings.colorblind}
                    revealKey={sl.caseIndex === caseIndex && explain ? sc.issueFieldKey : null}
                    scanKey={sl.caseIndex === caseIndex ? scanKey : null}
                    uv={sl.caseIndex === caseIndex ? uvOn : false}
                    lens={sl.caseIndex === caseIndex ? lensOn : false}
                    taken={sl.caseIndex === caseIndex ? printShown : null}
                    big={settings.bigPapers}
                    compact={compactDesk}
                    hideMicro={!kit.lens}
                    hidePrint={!kit.prints}
                  />
                </StampedDoc>
              );
            })}
          </View>

          {scanMsg && (
            <View style={styles.scanMsg}>
              <Icon name="radar" size={14} color={colors.brand} />
              <Txt variant="mono" weight={500} size={11} color={colors.onSurfaceSecondary} style={{ flex: 1 }}>
                {scanMsg}
              </Txt>
            </View>
          )}

          {config.practice && (
            <Pressable testID="practice-explain" onPress={() => setExplain((e) => !e)} style={styles.explainBtn}>
              <Icon name={explain ? "eye-off-outline" : "eye-outline"} size={16} color={colors.brand} />
              <Txt variant="display" weight={600} size={12} uppercase color={colors.brand} letterSpacing={1}>
                {explain ? "HIDE ANSWER" : "REVEAL ANSWER"}
              </Txt>
            </Pressable>
          )}
          {config.practice && explain && (
            <View style={styles.explainNote}>
              <Txt variant="mono" weight={400} size={12} color={colors.onSurfaceSecondary} style={{ lineHeight: 18 }}>
                {gc.hasIssue ? gc.issueReason : "No discrepancy found — this document is safe to CLEAR."}
              </Txt>
            </View>
          )}
        </ScrollView>

        {/* BOOTH: rule book + inspection tools */}
        <View style={styles.booth}>
          <BoothBtn
            testID="rule-book"
            icon="book-open-variant"
            label={`RULES v${(gc?.ruleVersion ?? 0) + 1}`}
            onPress={() => setShowRules(true)}
          />
          {/* SCALE for cargo, SCANNER for passports: one button, one use per crosser */}
          {/* 0.7: the First Month hands each tool out on the day it teaches it */}
          {careerKit.scan && <BoothBtn
            isNew={newTool === "scan"}
            testID={gc?.type === "manifest" ? "tool-scale" : "tool-scanner"}
            icon={gc?.type === "manifest" ? "scale-balance" : "line-scan"}
            label={gc?.type === "manifest" ? "SCALE" : "SCAN"}
            onPress={() => useTool(gc?.type === "manifest" ? "scale" : "scanner")}
            disabled={(gc?.type !== "manifest" && gc?.type !== "passport") || toolUsed !== null}
            active={toolUsed !== null}
          />}
          {careerKit.uv && <BoothBtn
            isNew={newTool === "uv"}
            testID="tool-uv"
            icon={uvOn ? "lightbulb-on" : "lightbulb-on-outline"}
            label="UV"
            onPress={toggleUv}
            disabled={gc?.uvSeal === undefined || phase !== "inspect"}
            active={uvOn}
          />}
          {careerKit.lens && <BoothBtn
            isNew={newTool === "lens"}
            testID="tool-lens"
            icon={kit.lens ? "magnify-plus-outline" : "lock"}
            label={kit.lens ? "LENS" : `LV ${KIT_LEVELS.lens}`}
            onPress={toggleLens}
            disabled={!kit.lens || !gc?.micro || phase !== "inspect"}
            active={lensOn}
          />}
          {careerKit.prints && <BoothBtn
            isNew={newTool === "prints"}
            testID="tool-prints"
            icon={kit.prints ? "fingerprint" : "lock"}
            label={kit.prints ? "PRINTS" : `LV ${KIT_LEVELS.prints}`}
            onPress={takePrint}
            disabled={!kit.prints || !gc?.print || !!printShown || phase !== "inspect"}
            active={!!printShown}
          />}
          <InkTray pile={pile} count={pileCount} />
        </View>

        <View style={styles.stampsRow}>
          <Stamp kind="clear" testID="stamp-clear" onPress={() => stamp("clear")} disabled={phase !== "inspect"} />
          <Stamp kind="hold" testID="stamp-hold" onPress={() => stamp("hold")} disabled={phase !== "inspect"} />
          <Stamp kind="detain" testID="stamp-detain" onPress={() => stamp("detain")} disabled={phase !== "inspect"} />
        </View>
        <Txt variant="mono" weight={500} size={9} color={colors.posterCream} style={[styles.swipeHint, { marginBottom: insets.bottom }]}>
          SWIPE · → CLEAR · ← HOLD · ◂◂ FAR LEFT DETAIN
        </Txt>
      </View>

      {/* 3-2-1 */}
      {phase === "countdown" && (
        <View style={styles.countdown} pointerEvents="none" testID="countdown">
          <Animated.View key={countdown} entering={FadeIn.duration(120)}>
            <Txt variant="display" weight={700} size={96} color={colors.surfaceInverse}>
              {countdown > 0 ? countdown : "GO"}
            </Txt>
          </Animated.View>
          <Txt variant="mono" weight={700} size={12} color={colors.surfaceTertiary} letterSpacing={3}>
            {runClock > 0 ? `${runClock} SECONDS ON THE CLOCK` : "THREE STRIKES"}
          </Txt>
        </View>
      )}

      {/* FEEDBACK OVERLAY */}
      {phase === "feedback" && feedback && (() => {
        const o = feedback.outcome;
        const vm =
          o === "correct"
            ? { label: "CORRECT", bg: colors.success, fg: colors.onSuccess, icon: "check-decagram" as MdiName }
            : o === "partial"
              ? { label: "PARTIAL", bg: colors.warning, fg: colors.onWarning, icon: "check-circle-outline" as MdiName }
              : o === "wrongful"
                ? { label: "WRONGFUL", bg: colors.error, fg: colors.onError, icon: "account-alert" as MdiName }
                : { label: feedback.isTimeout ? "TIME UP" : "INCORRECT", bg: colors.error, fg: colors.onError, icon: "close-octagon" as MdiName };
        const best = feedback.bestDecision.toUpperCase();
        const hint =
          o === "partial"
            ? "A HOLD was valid — but DETAIN was the stronger call here (more points)."
            : o === "wrongful"
              ? `Wrongful detainment — this was not a criminal case. Best call: ${best}.`
              : o === "mistake" && !feedback.isTimeout
                ? `Best call here was ${best}.`
                : feedback.hadIssue && (feedback.decision === "hold" || feedback.decision === "detain") && !feedback.flaggedCorrect
                  ? "Right call — flag the exact field next time for a citation bonus."
                  : "";
        const totalPoints = feedback.points + feedback.extras.reduce((t, e) => t + e.value, 0);
        const pointsColor = totalPoints > 0 ? colors.success : totalPoints < 0 ? colors.error : colors.onSurfaceTertiary;
        const showChips = o === "correct" || o === "partial";
        return (
        <Animated.View entering={FadeIn.duration(180)} style={styles.overlay}>
          <View style={[styles.feedbackCard, { paddingBottom: insets.bottom + spacing.lg }]} testID="feedback-card">
            <View style={[styles.verdict, { backgroundColor: vm.bg }]}>
              <Icon name={vm.icon} size={26} color={vm.fg} />
              <Txt variant="display" weight={700} size={26} uppercase color={vm.fg} letterSpacing={2}>
                {vm.label}
              </Txt>
            </View>

            <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }} showsVerticalScrollIndicator={false}>
              <View style={styles.pointsRow}>
                <Txt variant="display" weight={600} size={12} uppercase color={colors.onSurfaceTertiary} letterSpacing={1}>
                  POINTS
                </Txt>
                <Txt variant="mono" weight={700} size={24} color={pointsColor} testID="feedback-points">
                  {`${totalPoints >= 0 ? "+" : ""}${totalPoints}`}
                </Txt>
              </View>

              {showChips && (
                <View style={styles.chips}>
                  <Chip label={`BASE ${feedback.breakdown.base}`} />
                  {feedback.breakdown.citation > 0 && <Chip label={`CITE +${feedback.breakdown.citation}`} tone="success" />}
                  {feedback.breakdown.detain > 0 && <Chip label={`DETAIN +${feedback.breakdown.detain}`} tone="success" />}
                  {feedback.breakdown.tool > 0 && <Chip label={`TOOL +${feedback.breakdown.tool}`} tone="success" />}
                  {feedback.breakdown.speed > 0 && <Chip label={`SPEED +${feedback.breakdown.speed}`} />}
                  {feedback.breakdown.multiplier > 1 && <Chip label={`×${feedback.breakdown.multiplier.toFixed(1)}`} tone="amber" />}
                  {feedback.extras.map((e) => (
                    <Chip key={e.label} label={`${e.label} +${e.value}`} tone={e.label === "SNAP" ? "amber" : "success"} />
                  ))}
                </View>
              )}
              {feedback.breakdown.penalty < 0 && (
                <View style={styles.chips}>
                  <Chip label={`WRONGFUL DETAIN ${feedback.breakdown.penalty}`} tone="danger" />
                </View>
              )}

              <View style={styles.reasonBox}>
                <Txt variant="display" weight={600} size={11} uppercase color={colors.brand} letterSpacing={1.5}>
                  {feedback.hadIssue ? "DISCREPANCY" : "RULING"}
                </Txt>
                <Txt variant="mono" weight={400} size={13} color={colors.onSurface} style={{ lineHeight: 20, marginTop: 4 }}>
                  {feedback.reason}
                </Txt>
                {hint !== "" && (
                  <Txt variant="mono" weight={400} size={11} color={colors.warning} style={{ marginTop: 6 }}>
                    › {hint}
                  </Txt>
                )}
              </View>

              <PrimaryButton
                testID="feedback-next"
                label={feedback.endRun ? "END SHIFT" : "NEXT CASE"}
                icon={feedback.endRun ? "flag-checkered" : "arrow-right-bold"}
                size="lg"
                onPress={next}
              />
            </ScrollView>
          </View>
        </Animated.View>
        );
      })()}

      {coachStep !== null && COACH_STEPS[coachStep] && COACH_STEPS[coachStep].phase === phase && (
        <Coach
          step={COACH_STEPS[coachStep]}
          index={coachStep}
          total={COACH_STEPS.length}
          onNext={() => (coachStep >= COACH_STEPS.length - 1 ? endCoach() : setCoach(coachStep + 1))}
          onSkip={endCoach}
        />
      )}

      {/* RULE BOOK / ENFORCEMENT MENU */}
      {showRules && (
        <Animated.View entering={FadeIn.duration(150)} style={styles.overlay}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.sheetHead}>
              <View>
                <Txt variant="display" weight={700} size={18} uppercase color={colors.onSurface} letterSpacing={2}>
                  ENFORCEMENT MENU
                </Txt>
                <Txt variant="mono" weight={400} size={10} color={colors.onSurfaceTertiary}>
                  RULE BOOK v{(gc?.ruleVersion ?? 0) + 1} · {ruleCount} RULES
                </Txt>
              </View>
              <Pressable testID="rules-close" onPress={() => setShowRules(false)} style={styles.iconBtn}>
                <Icon name="close" size={20} color={colors.onSurface} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.lg }} showsVerticalScrollIndicator={false}>
              <BulletinView bulletin={activeBulletin} />
            </ScrollView>
          </View>
        </Animated.View>
      )}

      {/* PAUSED (the app was left mid-run) */}
      {paused && !showQuit && (
        <View style={[styles.overlay, styles.pauseCover]} testID="paused">
          <View style={[styles.confirmCard, { marginBottom: insets.bottom }]}>
            <Icon name="pause-circle-outline" size={36} color={colors.brand} />
            <Txt variant="display" weight={700} size={22} uppercase color={colors.onSurface} letterSpacing={2}>
              PAUSED
            </Txt>
            <Txt variant="mono" weight={400} size={12} color={colors.onSurfaceTertiary} style={{ textAlign: "center", lineHeight: 18 }}>
              The clock stopped when you left the booth. The papers stay covered until you're back.
            </Txt>
            <View style={styles.confirmRow}>
              <PrimaryButton testID="pause-quit" label="ABANDON" variant="ghost" onPress={() => setShowQuit(true)} style={{ flex: 1 }} />
              <PrimaryButton testID="pause-resume" label="RESUME" icon="play" onPress={resume} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      )}

      {/* QUIT CONFIRM (the run is paused behind it) */}
      {showQuit && (
        <Animated.View entering={FadeIn.duration(150)} style={[styles.overlay, styles.pauseCover]}>
          <View style={[styles.confirmCard, { marginBottom: insets.bottom }]}>
            <Icon name="exit-run" size={32} color={colors.error} />
            <Txt variant="display" weight={700} size={20} uppercase color={colors.onSurface} letterSpacing={1}>
              {runClock > 0 ? "ABANDON RUSH?" : "ABANDON SHIFT?"}
            </Txt>
            <Txt variant="mono" weight={400} size={12} color={colors.onSurfaceTertiary} style={{ textAlign: "center" }}>
              Progress on this run will be lost.
            </Txt>
            <View style={styles.confirmRow}>
              <PrimaryButton
                testID="quit-cancel"
                label="STAY"
                variant="ghost"
                onPress={() => {
                  setShowQuit(false);
                  if (!paused) resume();
                }}
                style={{ flex: 1 }}
              />
              <PrimaryButton testID="quit-confirm" label="ABANDON" variant="danger" onPress={leaveRun} style={{ flex: 1 }} />
            </View>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

function FlashBanner({ flash, overlay }: { flash: Flash; overlay?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const o = flash.outcome;
  const good = o === "correct" || o === "partial";
  const label = flash.special ? flash.special : flash.rushStart ? "RUSH HOUR!" : o === "correct" ? (flash.credit > 1 ? "PROCESSED ×2" : "PROCESSED") : o === "partial" ? "PROCESSED · DETAIN WAS BEST" : o === "wrongful" ? "WRONGFUL DETAIN" : flash.isTimeout ? "TIME UP" : "WRONG CALL";
  const bg = flash.special ? colors.brand : flash.rushStart ? colors.amber : o === "correct" ? colors.success : o === "partial" ? colors.warning : colors.error;
  return (
    <Animated.View key={flash.id} entering={FadeIn.duration(90)} style={[styles.flash, overlay && styles.flashOverlay, { backgroundColor: bg }]} testID="flash">
      <View style={styles.flashRow}>
        <Icon name={good ? "check-bold" : "close-thick"} size={18} color={colors.onSuccess} />
        <Txt variant="display" weight={700} size={16} uppercase color={colors.onSuccess} letterSpacing={1.5} style={{ flex: 1 }}>
          {label}
        </Txt>
        {flash.penalty > 0 && (
          <Txt variant="mono" weight={700} size={16} color={colors.onSuccess}>
            -{flash.penalty}s
          </Txt>
        )}
        {flash.specialBonus > 0 && (
          <Txt variant="mono" weight={700} size={16} color={colors.onSuccess}>
            +{flash.specialBonus}s
          </Txt>
        )}
        {flash.bonus > 0 && (
          <Txt variant="mono" weight={700} size={16} color={colors.onSuccess}>
            +{flash.bonus}s COMBO
          </Txt>
        )}
      </View>
      {flash.snap && (
        <View style={styles.snapTag} testID="snap-call">
          <Icon name="flash" size={12} color={colors.amber} />
          <Txt variant="display" weight={700} size={11} uppercase color={colors.onSuccess} letterSpacing={1.5}>
            SNAP CALL{flash.snapBonus > 0 ? ` +${flash.snapBonus}s` : ""}
          </Txt>
        </View>
      )}
      {!good && (
        <Txt variant="mono" weight={500} size={11} color={colors.onSuccess} numberOfLines={2}>
          RIGHT CALL: {flash.best.toUpperCase()} · {flash.reason}
        </Txt>
      )}
    </Animated.View>
  );
}

function BoothBtn({
  icon,
  label,
  onPress,
  disabled,
  active,
  testID,
  isNew,
}: {
  icon: MdiName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
  testID: string;
  isNew?: boolean; // 0.7: the First Month's tool of the day
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const tint = active ? colors.brand : disabled ? colors.muted : colors.onSurfaceSecondary;
  return (
    <Pressable testID={testID} onPress={onPress} disabled={disabled} style={[styles.boothBtn, active && styles.boothBtnActive, { opacity: disabled ? 0.45 : 1 }]}>
      <Icon name={icon} size={18} color={tint} />
      <Txt variant="display" weight={600} size={10} uppercase color={tint} letterSpacing={0.5} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Txt>
      {isNew && (
        <View style={styles.newTag} testID={`${testID}-new`} pointerEvents="none">
          <Txt variant="display" weight={700} size={8} color="#FFFFFF" letterSpacing={0.5}>NEW</Txt>
        </View>
      )}
    </Pressable>
  );
}

function BulletinView({ bulletin, collapseAlways }: { bulletin: Bulletin; collapseAlways?: boolean }) {
  // 0.5.1: the ALWAYS rules are the same every day, so returning players see
  // them folded away before a run (one tap opens them); today's rules stay open.
  const styles = useStyles();
  const { colors } = useTheme();
  const [alwaysOpen, setAlwaysOpen] = useState(!collapseAlways);
  return (
    <View style={styles.bulletin}>
      <View style={styles.bulletinTop}>
        <Icon name="bulletin-board" size={18} color={colors.brand} />
        <Txt variant="display" weight={700} size={16} uppercase color={colors.brand} letterSpacing={2}>
          RULE BULLETIN
        </Txt>
        <View style={{ flex: 1 }} />
        <Txt variant="mono" weight={500} size={11} color={colors.onSurfaceSecondary}>
          {bulletin.dateLabel}
        </Txt>
      </View>

      <RuleSection title="TRAVELLERS" icon="passport" rules={bulletin.passport} />
      <RuleSection title="CARGO" icon="package-variant-closed" rules={bulletin.cargo} />
      {alwaysOpen ? (
        <RuleSection title="ALWAYS" icon="gavel" rules={bulletin.policy} />
      ) : (
        <Pressable testID="always-open" onPress={() => setAlwaysOpen(true)} style={styles.alwaysFold}>
          <Icon name="gavel" size={14} color={colors.onSurfaceSecondary} />
          <Txt variant="display" weight={600} size={12} uppercase color={colors.onSurfaceSecondary} letterSpacing={1.5} style={{ flex: 1 }}>
            ALWAYS · {bulletin.policy.length} STANDING RULES
          </Txt>
          <Txt variant="mono" weight={700} size={11} color={colors.brand}>
            SHOW
          </Txt>
          <Icon name="chevron-down" size={16} color={colors.brand} />
        </Pressable>
      )}
      <NationSheet banned={bulletin.quick.banned} />
    </View>
  );
}

// Today's rules on one line, always visible during quick runs (tap for the rule book).
function RuleStrip({ bulletin }: { bulletin: Bulletin }) {
  // 0.5.1: each rule is labelled with the stamp it calls for, so a banned
  // nation reads as HOLD (paperwork) and the watch-list name as DETAIN (crime).
  // The date lives on the booth's TODAY plate now.
  const styles = useStyles();
  const { colors } = useTheme();
  const q = bulletin.quick;
  const nations = q.onlyAllow ?? q.banned;
  return (
    <View style={styles.strip}>
      <View style={styles.stripItem} testID="strip-nations">
        <VerdictTag label={q.onlyAllow ? "ONLY ENTER" : "HOLD"} color={q.onlyAllow ? colors.screenGood : colors.warning} />
        {nations.map((n) => (
          <View key={n} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Flag nation={n} width={20} />
            <Txt variant="mono" weight={700} size={11} color={colors.screenText}>{n}</Txt>
          </View>
        ))}
      </View>
      <View style={styles.stripItem} testID="strip-watch">
        <VerdictTag label="DETAIN" color={colors.screenBad} />
        <Txt variant="mono" weight={700} size={11} color={colors.screenText}>{q.watch}</Txt>
      </View>
      <StripItem icon="truck-remove-outline" text={`${q.embargoed.join(" / ")} · ≤${q.maxWeight}KG`} />
      {q.twists.map((t) => (
        <View key={t} style={styles.twist}>
          <Icon name="alert-decagram" size={12} color={colors.screen} />
          <Txt variant="mono" weight={700} size={10} color={colors.screen}>{t}</Txt>
        </View>
      ))}
    </View>
  );
}

function VerdictTag({ label, color }: { label: string; color: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={[styles.verdictTag, { backgroundColor: color }]}>
      <Txt variant="display" weight={700} size={9} color={colors.screen} letterSpacing={1}>
        {label}
      </Txt>
    </View>
  );
}

function StripItem({ icon, text, color }: { icon: MdiName; text: string; color?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.stripItem}>
      <Icon name={icon} size={13} color={color ?? colors.screenAccent} />
      <Txt variant="mono" weight={700} size={11} color={colors.screenText}>{text}</Txt>
    </View>
  );
}

// Reference sheet: every nation's flag and passport colour, with today's denied ones marked.
function NationSheet({ banned }: { banned: string[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.ruleSection}>
      <View style={styles.ruleSectionHead}>
        <Icon name="flag-variant-outline" size={14} color={colors.onSurfaceSecondary} />
        <Txt variant="display" weight={600} size={12} uppercase color={colors.onSurfaceSecondary} letterSpacing={1.5}>
          NATIONS
        </Txt>
      </View>
      <View style={styles.nationGrid}>
        {NATIONS.map((n) => {
          const denied = banned.includes(n);
          return (
            <View key={n} style={[styles.nationCell, denied && styles.nationDenied]}>
              <Flag nation={n} width={30} />
              <View style={{ flex: 1 }}>
                <Txt variant="mono" weight={700} size={11} color={colors.onSurface}>{n}</Txt>
                {denied && (
                  <Txt variant="display" weight={700} size={9} uppercase color={colors.error} letterSpacing={1}>
                    DENIED TODAY
                  </Txt>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function RuleSection({ title, icon, rules }: { title: string; icon: MdiName; rules: string[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.ruleSection}>
      <View style={styles.ruleSectionHead}>
        <Icon name={icon} size={14} color={colors.onSurfaceSecondary} />
        <Txt variant="display" weight={600} size={12} uppercase color={colors.onSurfaceSecondary} letterSpacing={1.5}>
          {title}
        </Txt>
      </View>
      {rules.map((r, i) => (
        <View key={i} style={styles.ruleLine}>
          <Txt variant="mono" weight={700} size={12} color={colors.brand}>
            {String(i + 1).padStart(2, "0")}
          </Txt>
          <Txt variant="mono" weight={400} size={12} color={colors.onSurface} style={{ flex: 1, lineHeight: 18 }}>
            {r}
          </Txt>
        </View>
      ))}
    </View>
  );
}

function Chip({ label, tone = "default" }: { label: string; tone?: "default" | "success" | "amber" | "danger" }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const c = tone === "success" ? colors.success : tone === "amber" ? colors.brand : tone === "danger" ? colors.error : colors.onSurfaceSecondary;
  return (
    <View style={[styles.chip, { borderColor: c }]}>
      <Txt variant="mono" weight={700} size={11} color={c}>
        {label}
      </Txt>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  memo: {
    gap: 4,
    padding: spacing.md,
    backgroundColor: colors.surfaceInverse,
    borderWidth: 1,
    borderColor: colors.paperLine,
    borderRadius: radius.sm,
  },
  eventBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.warning,
    borderRadius: radius.sm,
  },
  snapTag: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  root: { flex: 1, backgroundColor: colors.surface },
  gameArea: { flex: 1, paddingHorizontal: spacing.lg },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bulletinHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
  },
  ruleAlert: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.warning,
    borderRadius: 4,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
  },
  bulletin: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  bulletinTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.md,
  },
  ruleSection: { gap: spacing.sm },
  ruleSectionHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  ruleLine: {
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "flex-start",
    paddingLeft: spacing.sm,
  },
  beginBar: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  alwaysFold: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.border,
    borderRadius: 4,
  },
  briefBox: {
    flexDirection: "row",
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    padding: spacing.md,
  },
  scanMsg: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.brand,
    borderRadius: 4,
    padding: spacing.sm,
  },
  explainBtn: {
    backgroundColor: colors.surfaceSecondary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.brand,
    borderRadius: 4,
  },
  explainNote: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    padding: spacing.md,
  },
  booth: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    marginTop: spacing.xs,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 4,
  },
  newTag: {
    position: "absolute",
    top: -6,
    right: -4,
    backgroundColor: colors.warning,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  boothBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary,
  },
  strip: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing.md,
    rowGap: 4,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 1,
    backgroundColor: colors.screen,
    borderWidth: 3,
    borderColor: colors.screenEdge,
    borderRadius: 8,
  },
  stripItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  verdictTag: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 3 },
  twist: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 3,
    backgroundColor: colors.screenAccent,
  },
  nationGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  nationCell: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 3,
    backgroundColor: colors.surfaceSecondary,
  },
  nationDenied: { borderColor: colors.error, borderWidth: 2 },
  rushHour: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.amber,
    borderRadius: 4,
    paddingVertical: spacing.xs + 2,
    marginTop: spacing.sm,
  },
  swipeHint: { textAlign: "center", paddingTop: spacing.xs, paddingBottom: spacing.xs },
  countdown: {
    ...({ position: "absolute" } as const),
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.overlay,
    gap: spacing.md,
  },
  flash: {
    borderRadius: 4,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
    gap: 2,
  },
  flashRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  flashOverlay: { position: "absolute", left: 0, right: 0, top: spacing.xs, bottom: 0, marginTop: 0, justifyContent: "center", zIndex: 5, elevation: 5 },
  boothBtnActive: {
    borderColor: colors.brand,
  },
  stampsRow: {
    flexDirection: "row",
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  overlay: {
    ...({ position: "absolute" } as const),
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
    justifyContent: "flex-end",
  },
  // Opaque: nothing on the desk shows through while the run is paused.
  pauseCover: { backgroundColor: colors.surface, justifyContent: "center", paddingHorizontal: spacing.lg, zIndex: 50 },
  feedbackCard: {
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderTopColor: colors.borderStrong,
    maxHeight: "82%",
  },
  verdict: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  pointsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  reasonBox: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.brand,
    borderRadius: 4,
    padding: spacing.md,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderTopColor: colors.borderStrong,
    maxHeight: "82%",
  },
  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  confirmCard: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 4,
    padding: spacing.xl,
    margin: spacing.lg,
    gap: spacing.md,
    alignItems: "center",
  },
  confirmRow: { flexDirection: "row", gap: spacing.md, alignSelf: "stretch", marginTop: spacing.sm },
}));
