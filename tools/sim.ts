// Game-logic checks for Checkpoint: Rush. Run: npm test  (or: npx tsx tools/sim.ts)
// Pure TypeScript: no React Native needed.
import { generateRun, trainingCases, RANKED_STAGE_AT, weekendEvent, WEEKEND_EVENTS, impostorFaceOk, SHOWDOWN_MEMO } from "../src/game/generator";
import { MODES, MODE_ORDER } from "../src/game/modes";
import { judge, isCorrect, rankedTier, scoreCase, tierIndex, timeForCase } from "../src/game/scoring";
import { todayKey } from "../src/game/rng";
import { NATIONS, CITIES } from "../src/game/data";
import { NATION_STYLES } from "../src/game/nations";
import { achievementsFor } from "../src/leaderboard/achievements";
import { RunSummary } from "../src/game/types";
import * as AdS from "../src/monetize/schedule";
import { mergeSaves, normalizeSave, CloudSave } from "../src/cloud/merge";
import { canUse, effectiveCosmetics, DESKS, PHOSPHORS, DEFAULT_COSMETICS } from "../src/cosmetics";
import { DEFAULT_PROGRESS } from "../src/state/progress";
import { betterThanPercent, liveStreak, medalFor, nextMedal, nextStreak, prevDayKey } from "../src/game/daily";
import { FORGER_SEED, lookKey, visibleDiff } from "../src/game/faces";
import { cardsFound, FORGER_CARDS, lastJobOpen, newCards } from "../src/game/forger";
import { resolveGraphics, GRAPHICS_MODES, graphicsNote, tooSlow } from "../src/game/graphicsLevel";
import { streakWeek, streakBonusDay } from "../src/game/daily";
import { dailyStreakBonus, ringAfter } from "../src/state/progress";
import { ambience as ambienceAt, dateLabelKey } from "../src/game/ambience";
import { wireItems } from "../src/game/wire";
import { eventPoster } from "../src/game/eventPoster";
import { postcardFor, hasPostcards, POSTCARD_AFTER } from "../src/game/postcards";
import { REGULARS } from "../src/game/regulars";
import { ambience as ambienceFor, skyAt, weatherFor } from "../src/game/ambience";
import { holidayCrossers, holidayDaysLeft, holidayKey, isHoliday } from "../src/game/holiday";
import { BANNERS, decodeTag, DEFAULT_CARD, effectiveCard, effectiveStamp, EMBLEMS, encodeTag, FRAMES, ICONS, PAINTS, paintedBanner, STAMPS, TITLES, unlockedSet, unlockLabel } from "../src/game/locker";
import { boothDate, CITIES as PLACES } from "../src/game/data";
import { careerNewTool, careerPolicy, careerTools } from "../src/game/career";
import { levelInfo } from "../src/game/scoring";
import { COMMENDATIONS, earnedIds, newlyEarned } from "../src/game/commendations";
import { DEFAULT_REVIEW, shouldAskNow, showRateButton } from "../src/game/reviewPolicy";
import { COACH_STEPS } from "../src/game/coach";
import { exitFor, FX, imprintFor, impactDepth, inkStrength, nextReadyMs, slamVolume, sparksFor, stampTier, totalMs, trayHeight, JOLT } from "../src/game/stampFx";
import { CAREER_DAYS, CAREER_LENGTH, careerNext, careerStars, careerUnlocked } from "../src/game/career";
import { applyRun, seasonKey, withDefaults } from "../src/state/progress";
import { isSnap, SPECIAL_BONUS } from "../src/game/scoring";
import { nextStamp, stampFor } from "../src/game/book";
import { pastSeasons, seasonDaysLeft, seasonName, seasonShort } from "../src/game/season";
import { forgedMicro, FULL_KIT, genuineMicro, KIT_LEVELS, kitForLevel, printFor, takenPrint, toolCounts } from "../src/game/tools";
import { look } from "../src/game/faces";

let problems = 0;
const check = (ok: boolean, msg: string) => {
  if (!ok) {
    problems++;
    console.log("FAIL:", msg);
  }
};

const REAL_TOWNS = ["UZHHOROD", "PINSK", "VIDIN", "RUSE", "BARDEJOV", "OSIJEK", "TARNOW", "KHUST", "ARSTOTZKA"];
// Rush is its own world (owner, 2026-11-11): nothing from Checkpoint: Megacity.
const MEGACITY_NAMES = ["MEGACITY", "APEX", "RUSTLOCK", "NEON VEIN", "BAZAAR", "IRON GATE", "HOLLOW STRAND", "FOUNDRY", "OMNICORP", "RUSTBORN", "GATE 7"];

const day = todayKey();
check(/^\d{4}-\d{2}-\d{2}$/.test(day), `todayKey format: ${day}`);

for (const mode of MODE_ORDER) {
  const cfg = MODES[mode];
  for (let n = 0; n < 40; n++) {
    const run = generateRun(mode, day);
    check(run.cases.length === cfg.cases, `${mode}: ${run.cases.length} cases, expected ${cfg.cases}`);
    for (const c of run.cases) {
      check(isCorrect(judge(c.severity, c.bestDecision)), `${mode}: best decision ${c.bestDecision} is not correct for ${c.severity}`);
      check(!c.hasIssue || !!c.issueReason, `${mode}: case with an issue but no reason`);
      check(c.hasIssue === (c.severity !== "clean"), `${mode}: hasIssue/severity mismatch`);
      const text = JSON.stringify(c);
      for (const t of REAL_TOWNS) check(!text.includes(t), `${mode}: real town ${t} in case`);
      for (const t of MEGACITY_NAMES) check(!text.toUpperCase().includes(t), `${mode}: Megacity name ${t} in case`);
      check(c.ruleVersion < run.bulletins.length, `${mode}: ruleVersion out of range`);
    }
    if (mode !== "ranked") check(run.bulletins.length === 1, `${mode}: rules should not rotate`);
    else check(run.bulletins.length > 10, `ranked: expected rule rotation, got ${run.bulletins.length} bulletins`);
    if (cfg.rules === "light") check(run.cases.every((c) => !/must be \d+ characters|minimum age|per crate|issued before/.test(c.issueReason)), `${mode}: full-only rule used in a light run`);
  }
}

// Where rules come from:
//   Ranked + Daily: the same for everyone today (salt doesn't matter).
//   Rush: fixed for the day on this device, different on other devices.
//   Shift: the player's own rules.
const D = "2026-11-01";
const r1 = generateRun("rush", D, { salt: 111 });
const r2 = generateRun("rush", D, { salt: 111 });
const rOther = generateRun("rush", D, { salt: 98765 });
const rk = generateRun("ranked", D, { salt: 111 });
const dl = generateRun("daily", D, { salt: 5 });
check(JSON.stringify(r1.bulletins) === JSON.stringify(r2.bulletins), "rush: same rules all day on one device");
check(JSON.stringify(r1.bulletin) !== JSON.stringify(rOther.bulletin), "rush: another device gets different rules");
check(JSON.stringify(r1.cases) !== JSON.stringify(r2.cases), "rush: crossers differ between runs");
check(JSON.stringify(generateRun("rush", "2026-11-02", { salt: 111 }).bulletin) !== JSON.stringify(r1.bulletin), "rush: new rules the next day");
check(JSON.stringify(rk.bulletins) === JSON.stringify(generateRun("ranked", D, { salt: 42 }).bulletins), "ranked: same dossier and schedule on every device");
check(JSON.stringify(dl.cases) === JSON.stringify(generateRun("daily", D, { salt: 77 }).cases), "daily: same crossers on every device");
check(dl.bulletin.dateLabel === rk.bulletin.dateLabel && rk.bulletin.quick.banned.includes(dl.bulletin.quick.banned[0]), "daily's light rules are a subset of the ranked dossier");
check(JSON.stringify(generateRun("ranked", "2026-11-02").bulletin) !== JSON.stringify(rk.bulletin), "ranked: new dossier the next day");

// Daily Rush curveballs: two a day, the same for everyone, and every case obeys them.
const parse = (v: string) => { const [d, m, y] = v.split(".").map(Number); return y * 10000 + m * 100 + d; };
const seenTwists = new Set<string>();
let curveCases = 0;
for (let day = 1; day <= 120; day++) {
  const dk = `2027-${String(((day - 1) % 12) + 1).padStart(2, "0")}-${String(((day * 7) % 28) + 1).padStart(2, "0")}`;
  const run = generateRun("daily", dk, { salt: day });
  const again = generateRun("daily", dk, { salt: 999 });
  const tw = run.ctx.twists!;
  check(!!tw && tw.ids.length === 2, `daily ${dk}: expected 2 curveballs`);
  check(JSON.stringify(run.bulletin) === JSON.stringify(again.bulletin), `daily ${dk}: curveballs differ between devices`);
  check(run.bulletin.quick.twists.length >= 1, `daily ${dk}: curveballs missing from the rule strip`);
  tw.ids.forEach((t) => seenTwists.add(t));
  const banned = run.ctx.banned;
  for (const c of run.cases.slice(0, 80)) {
    const f = (k: string) => c.fields.find((x) => x.key === k)?.value ?? "";
    const isClean = c.severity === "clean";
    if (/grace day|suspended|first name|held for inspection|Every visa needs|must be valid until|Only .* may enter/i.test(c.issueReason)) curveCases++;
    if (c.nation && c.type !== "diplomat" && banned.includes(c.nation) && c.severity !== "criminal") check(!isClean, `daily: ${c.type} from denied ${c.nation} was clean`);
    if (c.type === "diplomat" && tw.immunitySuspended && banned.includes(c.nation!) && c.severity !== "criminal") check(c.severity === "paperwork", "daily: denied diplomat not held on an immunity-suspended day");
    if (c.type === "animal" && tw.livestockBan) check(!isClean, "daily: animal cleared on a livestock-ban day");
    if (c.type === "manifest" && tw.inspectOrigin && f("origin") === tw.inspectOrigin) check(!isClean, "daily: cargo from the inspection district was clean");
    if (c.type === "visa" && tw.sponsorAll && f("sponsor") === "NONE") check(!isClean, "daily: sponsorless visa cleared on an all-sponsor day");
    if (tw.watchFirst) {
      const names = ["name", "child", "guardian", "owner", "prisoner"].map((k) => f(k)).filter(Boolean);
      const hit = names.some((n) => n.split(", ")[1] === tw.watchFirst);
      if (hit) check(c.severity === "criminal", `daily: first name ${tw.watchFirst} not detained`);
    }
    if (c.type === "passport" && isClean) {
      const exp = parse(f("expiry")); const today = parse(run.bulletin.dateLabel);
      if (c.nation !== tw.graceNation) check(exp > today, "daily: clean passport is expired");
      if (tw.validUntil) check(exp >= tw.validUntil.y * 10000 + tw.validUntil.m * 100 + tw.validUntil.d, "daily: clean passport expires before the valid-until date");
    }
  }
}
check(seenTwists.size === 8, `daily: only ${seenTwists.size}/8 curveball types appeared`);
check(curveCases > 200, `daily: too few curveball cases (${curveCases})`);
check(!generateRun("ranked", "2027-01-05").ctx.twists, "no curveballs in Ranked");
// 0.7: Rush carries the week's Ministry directive, and only that.
{
  const { weeklyDirective, DIRECTIVES } = require("../src/game/directive");
  const rw = generateRun("rush", "2027-01-05", { salt: 3 });
  check(rw.ctx.twists?.ids.length === 1 && rw.ctx.twists.ids[0] === weeklyDirective("2027-01-05"), "rush: the weekly directive is today's one curveball");
  check(weeklyDirective("2027-01-05") === weeklyDirective("2027-01-08") && weeklyDirective("2027-01-05") !== weeklyDirective("2027-01-12"), "directive: one per week");
  const ids = new Set(Array.from({ length: 8 }, (_, w) => weeklyDirective(new Date(Date.UTC(2027, 0, 4 + w * 7)).toISOString().slice(0, 10))));
  check(ids.size === DIRECTIVES.length, `directive: all ${DIRECTIVES.length} come round in ${DIRECTIVES.length} weeks (${ids.size})`);
  // Rush runs judged against the directive: every case still has a consistent call.
  let bad = 0;
  for (let k = 0; k < 40; k++) {
    const r = generateRun("rush", `2027-03-${String((k % 28) + 1).padStart(2, "0")}`, { salt: k });
    for (const c of r.cases.slice(0, 40)) if ((c.severity === "clean") !== (c.bestDecision === "clear")) bad++;
  }
  check(bad === 0, `rush with directives: ${bad} inconsistent cases`);
}

// Shift: the player's own rule book.
const easy = { cases: 20, timer: 0, denied: 0, watch: 0, embargo: 0, idFormat: false, age: false, crate: false, flags: false, issueDate: false };
for (let n = 0; n < 30; n++) {
  const sh = generateRun("shift", D, { shift: easy });
  check(sh.cases.length === 20 && !sh.config.timed, "shift: case count and timer follow the settings");
  check(sh.bulletin.quick.banned.length === 0 && sh.bulletin.passport.length === 1, "shift: switched-off rules leave the bulletin");
  check(sh.cases.every((c) => !/banned|watch-list|embargo|must be \d+ characters|minimum age|per crate|issued before|flag and colours/.test(c.issueReason)), "shift: a switched-off rule was used");
}
const hard = { cases: 10, timer: 15, denied: 5, watch: 2, embargo: 3, idFormat: true, age: true, crate: true, flags: true, issueDate: true };
const sh = generateRun("shift", D, { shift: hard });
check(sh.bulletin.quick.banned.length === 5 && sh.bulletin.passport.length >= 7 && sh.config.time === 15, "shift: the hard rule book applies");

// Quick runs have few rules; Ranked has many and adds more as you climb.
check(r1.bulletin.passport.length + r1.bulletin.cargo.length <= 6, `light bulletin too long: ${r1.bulletin.passport.length + r1.bulletin.cargo.length}`);
check(r1.bulletin.quick.banned.length === 1, "light: one banned nation");
const firstFull = rk.bulletins[0];
const lastFull = rk.bulletins[rk.bulletins.length - 1];
check(firstFull.passport.length >= 6, "ranked starts with the full rule set");
check(lastFull.quick.banned.length >= 5 && lastFull.passport.length > firstFull.passport.length, "ranked adds rules at higher tiers");

// Forgeries always carry a tell; genuine passport-type docs match their cover.
// Every forgery lacks the UV seal; UV-only forgeries need UV checks (Ranked Silver+).
const uvOnlySeen = { rush: 0, ranked: 0 };
for (let n = 0; n < 200; n++) {
  for (const mode of ["rush", "ranked"] as const) {
    for (const c of generateRun(mode, "2026-11-0" + ((n % 9) + 1)).cases.slice(0, 60)) {
      if (!c.nation || c.special) continue; // special crossers have their own checks below
      const shown = c.fields.find((f) => f.key === "nationality")?.value;
      const idField = c.fields.find((f) => ["id", "visaNo", "credentialNo"].includes(f.key))?.value ?? "";
      const tell = c.coverNation !== c.nation || shown !== c.nation || !!c.watermark || /^[0-9]/.test(idField);
      const forged = c.severity === "criminal" && c.issueReason.startsWith("Forged");
      const uvOnly = forged && !tell;
      if (forged) check(tell || (uvOnly && c.issueReason.includes("UV lamp")), `${mode}: forged ${c.type} without a tell`);
      if (uvOnly) uvOnlySeen[mode]++;
      if (forged) check(c.uvSeal === false, `${mode}: forged ${c.type} still has a UV seal`);
      if (!forged) check(c.uvSeal === true, `${mode}: genuine ${c.type} has no UV seal`);
      if (!forged && c.severity !== "criminal") check(!tell, `${mode}: genuine ${c.type} shows a forgery tell`);
      const flagOnly = c.coverNation !== c.nation && c.coverName === NATION_STYLES[c.nation].state;
      if (mode === "rush") check(!flagOnly, "rush: flag-only forgeries are full-rules only");
    }
  }
}

check(uvOnlySeen.rush === 0, `rush has ${uvOnlySeen.rush} UV-only forgeries (light rules shouldn't)`);
check(uvOnlySeen.ranked > 0, "ranked never produced a UV-only forgery");
{
  const rk2 = generateRun("ranked", "2026-11-05");
  const stageOf = (i: number) => RANKED_STAGE_AT.filter((x) => i >= x).length - 1;
  for (const c of rk2.cases) {
    if (c.issueReason.includes("UV lamp")) check(stageOf(Number(c.id.slice(1))) >= 2, "UV-only forgery before Silver");
  }
  check(rk2.bulletins.some((b) => b.passport.some((l) => l.startsWith("UV SEAL"))), "ranked bulletin announces UV checks");
  check(!rk2.bulletins[0].passport.some((l) => l.startsWith("UV SEAL")), "UV checks shouldn't start at Bronze");
}
// Booth window: nervous crossers are a hint, not an answer.
{
  let crim = 0, crimN = 0, clean = 0, cleanN = 0;
  for (let n = 0; n < 60; n++) for (const c of generateRun("rush", "2026-11-0" + ((n % 9) + 1)).cases) {
    if (c.severity === "criminal") { crim++; if (c.nervous) crimN++; }
    if (c.severity === "clean") { clean++; if (c.nervous) cleanN++; }
  }
  const pc = crimN / crim, pk = cleanN / clean;
  check(pc > 0.5 && pc < 0.8, `nervous criminals ${Math.round(pc * 100)}%`);
  check(pk > 0.05 && pk < 0.25, `nervous innocents ${Math.round(pk * 100)}%`);
}

// Daily is identical for everyone on the same day, different the next day.
const a = generateRun("daily", "2026-11-01");
const b = generateRun("daily", "2026-11-01");
const c2 = generateRun("daily", "2026-11-02");
check(JSON.stringify(a.cases) === JSON.stringify(b.cases), "daily: same day should give same crossers");
check(JSON.stringify(a.cases) !== JSON.stringify(c2.cases), "daily: next day should differ");

// Ranked per-crosser clock: 12 s, shrinking, floor 3 s.
check(timeForCase(MODES.ranked, 0) === 12, "ranked: first crosser 12 s");
check(timeForCase(MODES.ranked, 1000) === 3, "ranked: floor 3 s");
check(timeForCase(MODES.rush, 5) === 0, "rush: no per-case timer");

// Scoring sanity.
check(scoreCase({ outcome: "wrongful", severity: "clean", decision: "detain", flaggedCorrect: false, timeLeft: 0, timeLimit: 10, streakAfter: 0 }).points < 0, "wrongful detain is a penalty");
check(rankedTier(0).name === "BRONZE" && rankedTier(70).name === "OBSIDIAN", "ranked tiers");
check(tierIndex(0) === -1 && tierIndex(9) === 0 && tierIndex(10) === 1 && tierIndex(70) === 4, "tier index (unranked at 0)");

// Training data uses invented names only.
const tr = JSON.stringify(trainingCases());
for (const t of REAL_TOWNS) check(!tr.includes(t), `training: real town ${t}`);
check(NATIONS.length >= 8 && CITIES.length >= 8, "name pools");
check(NATIONS.every((n) => !!NATION_STYLES[n]), "every nation has a flag and passport design");

// Achievements.
const base: RunSummary = {
  mode: "rush", score: 42, points: 4000, processed: 42, rushHours: 1, prevBest: 0, perfectBonus: 0, totalCases: 40,
  correctCases: 40, detains: 3, accuracy: 1, maxStreak: 40, perfectShift: false, xpEarned: 400, dayKey: null, results: [],
};
const up = achievementsFor(base, { processed: 300, detains: 60, dailyDays: 2 });
for (const k of ["on_duty", "rush_25", "rush_40", "by_the_book", "rush_hour"] as const) check(up.unlock.includes(k), `achievement ${k} should unlock`);
check(!up.unlock.includes("rush_60"), "rush_60 should not unlock at 42");
check(up.steps.paper_pusher === 250 && up.steps.watchlist === 50 && up.steps.regular === 2, "achievement steps capped and passed through");
const sloppy = achievementsFor({ ...base, correctCases: 38 }, { processed: 0, detains: 0, dailyDays: 0 });
check(!sloppy.unlock.includes("by_the_book"), "by_the_book needs zero mistakes");
const ranked = achievementsFor({ ...base, mode: "ranked", score: 70, processed: 70 }, { processed: 0, detains: 0, dailyDays: 0 });
check(ranked.unlock.includes("ranked_obsidian") && !ranked.unlock.includes("on_duty"), "ranked tiers unlock, rush ones don't");

// ---------- Ads: interstitial pacing ----------
{
  const rng = (() => { let x = 7; return () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648); })();
  for (let i = 0; i < 2000; i++) {
    const g = AdS.nextGap(rng);
    check(g >= 2 && g <= 5, `ad gap ${g} outside 2-5`);
  }
  // Simulate 300 runs for a non-supporter: no ad before run 8, gaps 2-5.
  let st = AdS.DEFAULT_AD_STATE;
  const shownAt: number[] = [];
  for (let run = 1; run <= 300; run++) {
    st = AdS.afterRun(st, "2026-10-27");
    if (AdS.shouldShowInterstitial(st, { supporter: false, promoted: false })) {
      shownAt.push(run);
      st = AdS.afterAd(st, rng);
    }
  }
  check(shownAt[0] >= AdS.FIRST_AD_AFTER_RUNS, `first ad at run ${shownAt[0]}`);
  for (let i = 1; i < shownAt.length; i++) {
    const gap = shownAt[i] - shownAt[i - 1];
    check(gap >= 2 && gap <= 5, `ad gap between runs ${shownAt[i - 1]} and ${shownAt[i]}`);
  }
  check(shownAt.length >= 300 / 5 && shownAt.length <= 300 / 2, `ads in 300 runs: ${shownAt.length}`);
  const due = { ...st, totalRuns: 50, runsSinceAd: 9, nextAdAt: 3 };
  check(!AdS.shouldShowInterstitial(due, { supporter: true, promoted: false }), "supporters never get interstitials");
  check(!AdS.shouldShowInterstitial(due, { supporter: false, promoted: true }), "no interstitial right after a promotion");
  // 0.5.1: no interstitial after the First Month's first week of shifts
  check(!AdS.shouldShowInterstitial(due, { supporter: false, promoted: false, careerDay: 3 }), "no interstitial after First Month day 3");
  check(AdS.shouldShowInterstitial(due, { supporter: false, promoted: false, careerDay: 8 }), "interstitials resume after First Month day 7");
  check(AdS.FIRST_AD_AFTER_RUNS >= 8, "no ads before a new player's 8th run");
}

// ---------- Daily bonuses ----------
{
  const d1 = "2026-10-27", d2 = "2026-10-28";
  let st = AdS.DEFAULT_AD_STATE;
  const status = () => AdS.BONUSES.map((b) => AdS.bonusStatus(st, d1, b)).join(",");
  check(status() === "locked,locked,locked", `bonuses at 0 runs: ${status()}`);
  st = AdS.afterRun(st, d1);
  check(status() === "ready,locked,locked", `bonuses at 1 run: ${status()}`);
  st = AdS.afterRun(AdS.afterRun(st, d1), d1);
  check(status() === "ready,ready,locked", `bonuses at 3 runs: ${status()}`);
  st = AdS.claim(st, d1, "stipend");
  st = AdS.claim(st, d1, "stipend");
  check(st.claimed.length === 1 && status() === "claimed,ready,locked", "claiming twice counts once");
  for (let i = 0; i < 3; i++) st = AdS.afterRun(st, d1);
  check(status() === "claimed,ready,ready", `bonuses at 6 runs: ${status()}`);
  check(AdS.BONUSES.every((b) => AdS.bonusStatus(st, d2, b) === "locked"), "bonuses reset the next day");
  st = AdS.afterRun(st, d2);
  check(st.runsToday === 1 && st.claimed.length === 0 && st.totalRuns === 7, "new day restarts the run count, keeps the total");

  let boosts = AdS.DEFAULT_BOOSTS;
  check(AdS.applyBonus(boosts, "stipend", 0).xp === AdS.STIPEND_XP, "stipend gives XP");
  boosts = AdS.applyBonus(boosts, "overtime", 0).boosts;
  let total = 0;
  for (let i = 0; i < 5; i++) {
    const r = AdS.boostedXp(boosts, 100);
    total += r.xp;
    boosts = r.boosts;
  }
  check(total === 800, `overtime doubles exactly 3 runs (got ${total})`);
  const now = 1_800_000_000_000;
  const lo = AdS.applyBonus(AdS.DEFAULT_BOOSTS, "loaner", now).boosts;
  check(lo.loanerUntil === now + AdS.LOANER_MS, "loaner lasts 24 h");
}

// ---------- Cosmetics access ----------
{
  const supporterItems = [...DESKS, ...PHOSPHORS].filter((x) => x.supporter);
  check(supporterItems.length === 2, "two supporter-only items");
  const plain = { tier: -1, supporter: false, loaner: false };
  check(supporterItems.every((x) => !canUse(x, plain) && !canUse(x, { ...plain, loaner: true, tier: 4 })), "supporter items need the pack (not loaner, not rank)");
  check(supporterItems.every((x) => canUse(x, { ...plain, supporter: true })), "supporters get their items");
  check(DESKS.filter((d) => !d.supporter).every((d) => canUse(d, { ...plain, loaner: true })), "loaner lends every Ranked desk");
  check(!canUse(DESKS.find((d) => d.id === "obsidian")!, { ...plain, tier: 3 }), "obsidian needs the Obsidian tier");
  const fell = effectiveCosmetics({ ...DEFAULT_COSMETICS, desk: "brass", phosphor: "red", banner: "b_slate" }, plain);
  check(fell.desk === "beige" && fell.phosphor === "amber" && fell.banner === "b_slate", "expired loaner / no pack falls back to defaults");
  const kept = effectiveCosmetics({ ...DEFAULT_COSMETICS, desk: "brass", phosphor: "red" }, { tier: 3, supporter: true, loaner: false });
  check(kept.desk === "brass" && kept.phosphor === "red", "earned and owned cosmetics stay");
}

// ---------- Cloud save merge ----------
{
  const save = (over: Partial<CloudSave["progress"]>, prefsAt: number, desk: "beige" | "steel" = "beige"): CloudSave =>
    normalizeSave({ v: 1, progress: { ...DEFAULT_PROGRESS, ...over, best: { ...DEFAULT_PROGRESS.best, ...(over.best ?? {}) } }, trainingDone: false, cosmetics: { desk, phosphor: "amber" }, prefsAt })!;
  const phone = save({ xp: 900, processed: 400, totalCases: 500, correctCases: 450, best: { ...DEFAULT_PROGRESS.best, ranked: 33, rush: 20 }, dailyBest: { date: "2026-10-26", score: 30 }, lastDailyDay: "2026-10-26", dailyDays: 5 }, 100, "steel");
  const tablet = save({ xp: 300, processed: 120, totalCases: 600, correctCases: 300, best: { ...DEFAULT_PROGRESS.best, ranked: 12, rush: 28 }, dailyBest: { date: "2026-10-27", score: 18 }, lastDailyDay: "2026-10-27", dailyDays: 2 }, 50);
  const m = mergeSaves(phone, tablet);
  check(m.progress.xp === 900 && m.progress.processed === 400, "merge keeps the highest XP and totals");
  check(m.progress.best.ranked === 33 && m.progress.best.rush === 28, "merge keeps each mode's best (so Ranked unlocks follow)");
  check(m.progress.totalCases === 600 && m.progress.correctCases === 300, "cases and correct cases come from the same save");
  check(m.progress.dailyBest?.date === "2026-10-27" && m.progress.lastDailyDay === "2026-10-27", "daily best keeps the latest day");
  check(m.cosmetics.desk === "steel", "newest preferences win");
  check(JSON.stringify(mergeSaves(phone, tablet).progress) === JSON.stringify(mergeSaves(tablet, phone).progress), "merge order doesn't change progress");
  const fresh = save({}, 0);
  check(JSON.stringify(mergeSaves(fresh, phone).progress) === JSON.stringify(phone.progress), "a fresh install never lowers cloud progress");
  check(normalizeSave(null) === null && normalizeSave("x") === null, "junk saves are ignored");
  const partial = normalizeSave({ progress: { xp: 50, best: { ranked: 7 } } })!;
  check(partial.progress.xp === 50 && partial.progress.best.ranked === 7 && partial.progress.best.rush === 0, "old/partial saves are filled in");
  const bad = normalizeSave({ progress: { xp: -5, processed: "lots", best: { ranked: NaN } } })!;
  check(bad.progress.xp === 0 && bad.progress.processed === 0 && bad.progress.best.ranked === 0, "bad numbers are zeroed");
}

// ---------- Daily medals, streak, standing ----------
{
  check(medalFor(14) === null && medalFor(15)?.id === "bronze" && medalFor(24)?.id === "silver" && medalFor(40)?.id === "gold", "medal thresholds");
  check(nextMedal(0)?.id === "bronze" && nextMedal(30)?.id === "gold" && nextMedal(32) === null, "next medal");
  check(prevDayKey("2026-03-01") === "2026-02-28" && prevDayKey("2028-03-01") === "2028-02-29" && prevDayKey("2027-01-01") === "2026-12-31", "previous day across months, leap years and years");
  check(nextStreak("2026-11-04", 3, "2026-11-05") === 4, "streak continues the next day");
  check(nextStreak("2026-11-02", 3, "2026-11-05") === 1 && nextStreak(null, 0, "2026-11-05") === 1, "missed day restarts the streak");
  check(liveStreak("2026-11-04", 4, "2026-11-05") === 4 && liveStreak("2026-11-05", 4, "2026-11-05") === 4, "streak alive today and the day after");
  check(liveStreak("2026-11-03", 4, "2026-11-05") === 0, "streak shows 0 once a day is missed");
  check(betterThanPercent(1, 100) === 99 && betterThanPercent(50, 100) === 50 && betterThanPercent(100, 100) === 0, "percentile maths");
  check(betterThanPercent(2, 5) === null && betterThanPercent(0, 50) === null && betterThanPercent(60, 50) === null, "percentile needs a sensible rank and 10+ scores");
  // Cloud merge: the streak comes from the save with the latest Daily Rush.
  const mk = (last: string, streak: number, best: number): CloudSave =>
    normalizeSave({ v: 1, progress: { ...DEFAULT_PROGRESS, lastDailyDay: last, dailyStreak: streak, bestDailyStreak: best }, prefsAt: 0 })!;
  const m = mergeSaves(mk("2026-11-05", 2, 9), mk("2026-11-04", 6, 6));
  check(m.progress.dailyStreak === 2 && m.progress.bestDailyStreak === 9, `streak merge (${m.progress.dailyStreak}, best ${m.progress.bestDailyStreak})`);
}

// ---------- Special crossers: WANTED, bribes, The Forger ----------
{
  const realDate = (v: string) => {
    const [d, m, y] = v.split(".").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCDate() === d && dt.getUTCMonth() === m - 1;
  };
  const seen: Record<string, number> = { wanted: 0, bribe: 0, forger: 0, impostor: 0, micro: 0, prints: 0, ring: 0, ferryman: 0 };
  for (let n = 0; n < 40; n++) {
    for (const mode of ["rush", "daily", "ranked"] as const) {
      const dk = `2026-12-${String((n % 28) + 1).padStart(2, "0")}`;
      const run = generateRun(mode, dk, { salt: n + 1 });
      const sp = run.cases.filter((c) => c.special);
      const w = run.cases.filter((c) => c.special === "wanted");
      check(w.length === 1 && !!run.wanted, `${mode}: expected one WANTED crosser`);
      if (w[0] && run.wanted) {
        check(w[0].photoSeed === run.wanted.seed, `${mode}: the WANTED crosser doesn't have the poster's face`);
        const others = run.cases.filter((c) => c !== w[0]);
        check(others.every((c) => lookKey(c.photoSeed) !== lookKey(run.wanted!.seed) && lookKey(c.faceSeed ?? c.photoSeed) !== lookKey(run.wanted!.seed)), `${mode}: someone else looks like the WANTED poster`);
        check(w[0].fields.find((f) => f.key === "name")?.value === run.wanted.alias, `${mode}: WANTED alias mismatch`);
        check(run.bulletin.policy.some((l) => l.startsWith("WANTED")), `${mode}: bulletin doesn't mention the WANTED poster`);
      }
      for (const c of sp) {
        seen[c.special!]++;
        check(c.severity === "criminal" && c.bestDecision === "detain" && c.hasIssue, `${mode}: ${c.special} isn't a DETAIN`);
        check(Number(c.id.slice(1)) > 0, `${mode}: a special crosser came first`);
        if (c.special === "bribe") {
          check(!!c.bribe && c.issueFieldKey === "bribe" && c.fields.some((f) => f.key === "bribe"), `${mode}: bribe without an envelope`);
          check(/Bribery is a crime/.test(c.issueReason), `${mode}: bribe reason`);
        }
        if (c.special === "forger") {
          check(c.photoSeed === FORGER_SEED && c.uvSeal === false && !c.watermark && c.coverNation === c.nation, `${mode}: The Forger's papers look wrong`);
          const issue = c.fields.find((f) => f.key === "issue")!.value;
          const expiry = c.fields.find((f) => f.key === "expiry")!.value;
          const today = run.bulletins[c.ruleVersion].dateLabel;
          const future = parse(issue) > parse(today);
          check(future || !realDate(issue) || !realDate(expiry), `${mode}: The Forger has no impossible date (${issue} / ${expiry}, today ${today})`);
          check(realDate(c.fields.find((f) => f.key === "dob")!.value), `${mode}: The Forger's slip should be the only one`);
          check(parse(expiry) > parse(today) || !realDate(expiry), `${mode}: The Forger's passport looks merely expired`);
        }
      }
      const imp = sp.filter((c) => c.special === "impostor");
      check(imp.length === 2, `${mode}: expected two impostors (got ${imp.length})`);
      for (const c of imp) {
        check(c.faceSeed !== undefined && impostorFaceOk(c.photoSeed, c.faceSeed), `${mode}: an impostor's face is too close to the photo`);
        check(c.type === "passport" && /someone else's papers/.test(c.issueReason), `${mode}: impostor papers`);
      }
      check(run.cases.every((c) => c.special === "impostor" || c.faceSeed === undefined), `${mode}: a face differs from the photo on an honest crosser`);
      check(run.bulletin.policy.some((l) => l.startsWith("IMPOSTORS")), `${mode}: bulletin doesn't mention impostors`);
      check(sp.filter((c) => c.special === "forger").length >= 1, `${mode}: The Forger missing`);
      check(sp.filter((c) => c.special === "bribe").length >= 2, `${mode}: bribes missing`);
    }
  }
  check(seen.wanted > 0 && seen.bribe > 0 && seen.forger > 0 && seen.impostor > 0, "every special crosser appears");
  // Shared runs: the same specials on every device.
  const a1 = generateRun("daily", "2026-12-03", { salt: 1 }), a2 = generateRun("daily", "2026-12-03", { salt: 2 });
  check(JSON.stringify(a1.cases) === JSON.stringify(a2.cases) && JSON.stringify(a1.wanted) === JSON.stringify(a2.wanted), "daily: specials differ between devices");
  // Shift: the toggle turns them off.
  const off = { cases: 20, timer: 0, denied: 1, watch: 1, embargo: 1, idFormat: false, age: false, crate: false, flags: false, issueDate: false, specials: false };
  for (let n = 0; n < 20; n++) check(generateRun("shift", D, { shift: off }).cases.every((c) => !c.special), "shift: specials switched off but appeared");
  check(SPECIAL_BONUS.forger.seconds > SPECIAL_BONUS.bribe.seconds, "The Forger is worth the most");
  check(isSnap("correct", 1.2) && !isSnap("correct", 2.5) && !isSnap("partial", 1) && !isSnap("mistake", 0.5), "Snap Call rules");
}

// ---------- Impostor faces, the Forger's story, the booth view ----------
{
  let ok = 0;
  for (let a = 0; a < 3000; a += 7) for (let b = 5; b < 3000; b += 131) {
    if (impostorFaceOk(a, b)) {
      ok++;
      const d = visibleDiff(a, b);
      check(d.count >= 2 && d.strong, `impostorFaceOk(${a}, ${b}) let a near-match through`);
    }
  }
  check(ok > 1000, `too few usable impostor faces (${ok})`);
  check(!impostorFaceOk(42, 42) && !impostorFaceOk(42, FORGER_SEED), "an impostor can't be their own photo or The Forger");

  const sd = generateRun("showdown", "2026-11-07"), sd2 = generateRun("showdown", "2027-05-01");
  check(JSON.stringify(sd.cases) === JSON.stringify(sd2.cases), "The Last Job isn't the same for everyone");
  check(sd.cases.length === 15 && sd.config.strikes === 3 && sd.config.timed, "Last Job config");
  check(sd.cases.filter((c) => c.special === "forger").map((c) => Number(c.id.slice(1))).join() === "4,9,14", "Last Job: The Forger at 5, 10 and 15");
  check(sd.cases.filter((c) => c.special === "impostor").length === 2 && sd.cases.filter((c) => c.special === "bribe").length === 2, "Last Job: two impostors, two bribes");
  check(sd.memo?.[0] === SHOWDOWN_MEMO[0] && !!sd.ctx.checks.uv, "Last Job: memo and UV lamp");

  check(FORGER_CARDS.length === 5 && cardsFound(0) === 0 && cardsFound(7) === 5, "calling cards");
  check(newCards(3, 6).join() === "4,5" && newCards(5, 9).length === 0 && newCards(0, 1).join() === "1", "new calling cards");
  check(!lastJobOpen(4) && lastJobOpen(5), "the Last Job opens at five cards");
  const sdRun: RunSummary = { ...base, mode: "showdown", results: [], caught: { wanted: 0, bribes: 0, forger: 3, impostors: 2 }, finale: true };
  const won = applyRun(DEFAULT_PROGRESS, sdRun, 0, "2026-11-07");
  const after = applyRun(won, { ...sdRun, finale: false, caught: { wanted: 0, bribes: 0, forger: 1 } }, 0, "2026-11-08");
  check(won.forgerFinale && after.forgerFinale && after.forgersCaught === 4 && won.impostorsCaught === 2, "finale sticks; Forgers and impostors counted");
  const mk2 = (over: Partial<CloudSave["progress"]>): CloudSave => normalizeSave({ v: 1, progress: { ...DEFAULT_PROGRESS, ...over }, prefsAt: 0 })!;
  const mf = mergeSaves(mk2({ forgerFinale: true, impostorsCaught: 3 }), mk2({ impostorsCaught: 8 }));
  check(mf.progress.forgerFinale && mf.progress.impostorsCaught === 8, "merge: finale and impostors");

  check(skyAt(6) === "dawn" && skyAt(12) === "day" && skyAt(18) === "dusk" && skyAt(23) === "night" && skyAt(2) === "night", "sky by hour");
  let snow = 0;
  for (let d = 0; d < 365; d++) {
    const k = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10);
    const w = weatherFor(k);
    const m = Number(k.slice(5, 7));
    if (w === "snow") {
      snow++;
      check(m === 12 || m <= 2, `snow on ${k}`);
    }
    check(w === weatherFor(k), "weather isn't fixed for the day");
  }
  check(snow > 10, `only ${snow} snowy days a year`);
}

// ---------- Locker, commendations, leaderboard tags ----------
{
  const lists = [["icon", ICONS, 1], ["banner", BANNERS, 1], ["title", TITLES, 1], ["paint", PAINTS, 0], ["emblem", EMBLEMS, 0], ["frame", FRAMES, 0], ["stamp", STAMPS, 0]] as const;
  for (const [kind, list, min] of lists) {
    const ids = new Set((list as readonly { id: string }[]).map((x) => x.id));
    const codes = new Set((list as readonly { code: number }[]).map((x) => x.code));
    check(ids.size === list.length && codes.size === list.length, `${kind}: duplicate id or code`);
    check((list as readonly { code: number }[]).every((x) => x.code >= min && x.code <= 99), `${kind}: code out of ${min}-99`);
    if (min === 0) check((list as readonly { code: number; unlock: { kind: string } }[])[0].code === 0 && (list as readonly { unlock: { kind: string } }[])[0].unlock.kind === "free", `${kind}: code 0 is the free default`);
  }
  const all = [...ICONS, ...BANNERS, ...TITLES, ...PAINTS, ...EMBLEMS, ...FRAMES, ...STAMPS];
  check(new Set(all.map((x) => x.id)).size === all.length, "an id is used in two lists");
  check(all.length >= 215 && ICONS.length >= 55 && BANNERS.length >= 50 && TITLES.length >= 49, `locker size ${all.length}`);
  check(all.every((x) => unlockLabel(x.unlock) !== "" || x.unlock.kind === "free"), "every locked item says how to unlock it");
  check(COMMENDATIONS.length >= 76, `only ${COMMENDATIONS.length} commendations`);
  check(new Set(COMMENDATIONS.map((c) => c.id)).size === COMMENDATIONS.length, "duplicate commendation id");
  for (const c of COMMENDATIONS) {
    const item = all.find((x) => x.id === c.reward);
    check(!!item, `commendation ${c.id} rewards a missing item ${c.reward}`);
    if (item) check(item.unlock.kind === "commendation" && (item.unlock as any).id === c.id, `item ${c.reward} doesn't point back to ${c.id}`);
  }
  check(new Set(COMMENDATIONS.map((c) => c.reward)).size === COMMENDATIONS.length, "two commendations give the same item");
  check(all.filter((x) => x.unlock.kind === "commendation").length === COMMENDATIONS.length, "an item points to a commendation that doesn't reward it");
  // Tags: every combination round-trips and fits Play's rules.
  let n = 0;
  for (const b of BANNERS) for (const i of ICONS.filter((_, k) => k % 6 === n % 6)) {
    n++;
    const t = TITLES[n % TITLES.length], p = PAINTS[n % PAINTS.length], e = EMBLEMS[n % EMBLEMS.length], f = FRAMES[n % FRAMES.length];
    const tag = encodeTag({ banner: b.id, icon: i.id, title: t.id, paint: p.id, emblem: e.id, frame: f.id });
    check(tag.length === 20 && tag.length <= 64 && /^[A-Za-z0-9._~-]+$/.test(tag), `tag not URI-safe: ${tag}`);
    const d = decodeTag(tag);
    check(!!d && d.banner === b.id && d.icon === i.id && d.title === t.id && d.paint === p.id && d.emblem === e.id && d.frame === f.id, `tag round trip failed: ${tag}`);
  }
  // Tags from the 2026-11-09 build (v1) still read, with the new parts at their defaults.
  const v1 = decodeTag("r1b08i12t05");
  check(!!v1 && v1.banner === "b_hazard" && v1.icon === "i_handcuffs" && v1.title === "t_lifer" && v1.paint === "p_own" && v1.emblem === "e_own" && v1.frame === "f_none", "v1 tags still decode");
  for (const bad of ["", "r1", "r2b01i01t01", "r1b01i01t01p00e00f00", "r1b01i01t01x", "r2b01i01t01p00e00f0", "hello", "r1bxxixxtxx", "r3b01i01t01"]) check(decodeTag(bad) === null, `garbage tag decoded: ${bad}`);
  const unknown = decodeTag("r2b98i98t98p98e98f98");
  check(!!unknown && unknown.banner === BANNERS[0].id && unknown.icon === ICONS[0].id && unknown.paint === "p_own" && unknown.frame === "f_none", "unknown codes fall back to the defaults");
  // Paint keeps the banner's pattern and number of colours.
  for (const b of BANNERS) for (const p of PAINTS) {
    const pb = paintedBanner(b.id, p.id);
    check(pb.pattern === b.pattern && pb.colors.length === b.colors.length && (p.colors.length === 0 ? pb.colors.join() === b.colors.join() : pb.ink === p.ink), `paint ${p.id} on ${b.id}`);
  }
  // Unlocks
  const fresh = withDefaults(undefined);
  const openFresh = unlockedSet({ progress: fresh, supporter: false });
  check(all.filter((x) => x.unlock.kind === "free").every((x) => openFresh.has(x.id)), "free items locked for a new player");
  check(!openFresh.has("i_seal") && unlockedSet({ progress: fresh, supporter: true }).has("i_seal"), "Supporter items");
  check(earnedIds(fresh).size === 0, "a new player has commendations");
  const fellBack = effectiveCard({ banner: "b_obsidian", icon: "i_crown", title: "t_patron", paint: "p_gold", emblem: "e_obsidian", frame: "f_gold" }, { progress: fresh, supporter: false });
  check(fellBack.banner === DEFAULT_CARD.banner && fellBack.paint === "p_own" && fellBack.emblem === "e_own" && fellBack.frame === "f_none", "locked card items fall back");
  check(effectiveStamp("s_gold", { progress: fresh, supporter: false }) === "s_wood" && effectiveStamp("s_gold", { progress: fresh, supporter: true }) === "s_gold", "stamp handles: locked ones fall back to wood");
  // Service levels unlock things as you go.
  const lv = (xp: number) => unlockedSet({ progress: withDefaults({ ...DEFAULT_PROGRESS, xp } as any), supporter: false });
  let xp5 = 0;
  while (levelInfo(xp5).level < 5) xp5 += 50;
  check(!openFresh.has("i_train") && lv(xp5).has("i_train") && lv(xp5).has("p_oxblood") && !lv(xp5).has("p_mustard"), "level unlocks (level 5)");
  const free = all.filter((x) => x.unlock.kind === "free").length;
  const byLevel = all.filter((x) => x.unlock.kind === "level").length;
  check(free >= 15 && byLevel >= 60, `free ${free}, by level ${byLevel}`);
  const maxed = withDefaults({
    ...DEFAULT_PROGRESS, xp: 10_000_000, processed: 25000, detains: 2500, dailyDays: 120, bestDailyStreak: 70, wantedCaught: 90, bribesRefused: 160,
    forgersCaught: 80, impostorsCaught: 160, microCaught: 30, printsCaught: 30, forgerFinale: true, snaps: 2500, runs: 600, perfectRuns: 120, rushHours: 250,
    best: { ...DEFAULT_PROGRESS.best, rush: 70, daily: 40, ranked: 500 }, career: Array(30).fill(3),
    seasons: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`2026-${String(i + 1).padStart(2, "0")}`, 80])),
    holiday: { "2026": 600 },
    nations: Object.fromEntries(BANNERS.filter((b) => b.unlock.kind === "nation").map((b) => [(b.unlock as any).nation, 200])),
  } as any);
  check(earnedIds(maxed).size === COMMENDATIONS.length, `a maxed player earns ${earnedIds(maxed).size}/${COMMENDATIONS.length}`);
  check(unlockedSet({ progress: maxed, supporter: true }).size === all.length, "a maxed Supporter unlocks everything");
  const before = withDefaults({ ...DEFAULT_PROGRESS, processed: 99 } as any);
  const after = withDefaults({ ...DEFAULT_PROGRESS, processed: 101 } as any);
  check(newlyEarned(before, after).map((c) => c.id).join() === "first_day,proc_100" || newlyEarned(before, after).map((c) => c.id).join() === "proc_100", "newly earned");
  // New counters
  const r1 = applyRun(DEFAULT_PROGRESS, { ...base, totalCases: 12, correctCases: 12, rushHours: 2, results: [] }, 0, "2026-11-09");
  const r2 = applyRun(r1, { ...base, totalCases: 12, correctCases: 11, results: [] }, 0, "2026-11-09");
  check(r2.runs === 2 && r2.perfectRuns === 1 && r2.rushHours === 3, "runs, perfect runs, rush hours");
  const mk3 = (over: Partial<CloudSave["progress"]>): CloudSave => normalizeSave({ v: 1, progress: { ...DEFAULT_PROGRESS, ...over }, prefsAt: 0 })!;
  const m3 = mergeSaves(mk3({ runs: 5, perfectRuns: 2 }), mk3({ runs: 3, rushHours: 4 }));
  check(m3.progress.runs === 5 && m3.progress.perfectRuns === 2 && m3.progress.rushHours === 4, "merge: new counters");
  // Rating
  const DAY = 86_400_000, t0 = 1_800_000_000_000;
  const rv = { ...DEFAULT_REVIEW, firstAt: t0 };
  check(!showRateButton(rv, 4, t0 + 3 * DAY) && !showRateButton(rv, 9, t0 + DAY) && showRateButton(rv, 5, t0 + 2 * DAY), "rate button timing");
  check(!showRateButton({ ...rv, rated: true }, 50, t0 + 9 * DAY) && !showRateButton({ ...rv, hiddenAt: t0 + 3 * DAY }, 50, t0 + 10 * DAY) && showRateButton({ ...rv, hiddenAt: t0 + 3 * DAY }, 50, t0 + 18 * DAY), "rate button hidden/rated");
  check(shouldAskNow(rv, 8, true, t0 + 3 * DAY) && !shouldAskNow(rv, 8, false, t0 + 3 * DAY) && !shouldAskNow(rv, 7, true, t0 + 9 * DAY), "review card: good runs only, 8+ runs");
  check(!shouldAskNow({ ...rv, asks: 1, lastAskAt: t0 + 3 * DAY }, 20, true, t0 + 30 * DAY) && shouldAskNow({ ...rv, asks: 1, lastAskAt: t0 + 3 * DAY }, 20, true, t0 + 49 * DAY), "review card: 45 days apart");
  check(!shouldAskNow({ ...rv, asks: 3, lastAskAt: t0 }, 99, true, t0 + 400 * DAY), "review card: 3 times at most");
  // The booth's date plate (weekday from the calendar, same format as the papers).
  check(boothDate({ d: 14, m: 6, y: 1984 }).short === "14.06.1984" && boothDate({ d: 14, m: 6, y: 1984 }).long === "THURSDAY 14 JUNE", "booth date: 14 June 1984 was a Thursday");
  check(boothDate({ d: 28, m: 2, y: 1986 }).long === "FRIDAY 28 FEBRUARY" && boothDate({ d: 1, m: 1, y: 1981 }).long === "THURSDAY 1 JANUARY", "booth date: weekdays");
  check(PLACES.length === 10 && PLACES.includes("GREYGATE"), "destination list keeps its length (seeded runs pick by position)");
  // Guided first shift: the game's hard-coded step numbers.
  check(COACH_STEPS[2].waitFor === "flag" && COACH_STEPS[3].waitFor === "stamp" && COACH_STEPS[4].phase === "feedback" && COACH_STEPS.length === 7, "coach steps match app/game.tsx");
}

// ---------- The stamp (visual feel; never touches scores) ----------
{
  // Speed budget: a Rush player stamps every second or two.
  check(FX.IMPACT_MS <= 90, "stamp lands within 90 ms of the release");
  check(totalMs(true) <= 360, `good-call stamp takes ${totalMs(true)} ms (budget 360)`);
  check(totalMs(false) <= 460, `wrong-call stamp takes ${totalMs(false)} ms (budget 460)`);
  check(nextReadyMs() <= 80 && FX.ENTER_DELAY_MS + FX.ENTER_MS <= 300, "the next papers are in play almost at once");
  check(JOLT.length * 40 <= FX.SETTLE_WRONG_MS + 60 && JOLT[JOLT.length - 1] === 0, "the jolt ends centred, before the papers leave");
  // Imprints: crooked within limits, the same for the same papers, different across papers.
  const prints = Array.from({ length: 400 }, (_, i) => imprintFor(i * 7919));
  check(prints.every((p) => Math.abs(p.rot) <= 8 && Math.abs(p.dx) <= 18 && Math.abs(p.dy) <= 10), "imprint offsets within limits");
  check(prints.every((p) => p.gaps.length <= 3 && p.gaps.every((g) => g.x >= 0 && g.x + g.w <= 1.01 && (g.y === 0 || g.y === 0.86))), "dry patches stay on the stamp's edge");
  check(JSON.stringify(imprintFor(1234)) === JSON.stringify(imprintFor(1234)), "imprint is stable for the same papers");
  check(new Set(prints.map((p) => p.rot)).size > 60, "imprints vary");
  const sm = prints.filter((p) => p.smudge).length;
  check(sm > 40 && sm < 140, `smudges on ${sm}/400 (about 1 in 5)`);
  // Combo build-up.
  check(inkStrength(0) === 0.72 && inkStrength(10) === 1 && inkStrength(40) === 1 && inkStrength(-3) === 0.72, "ink strength 0.72 → 1 by 10 in a row");
  check(slamVolume(0) === 0.6 && slamVolume(10) === 1 && slamVolume(99) === 1, "stamp volume 0.6 → 1");
  check(impactDepth(10) > impactDepth(0) && impactDepth(50) === impactDepth(10), "impact depth grows, then caps");
  check(stampTier(0, false) === "normal" && stampTier(5, false) === "hot" && stampTier(0, true) === "gold", "stamp tiers");
  const sp = sparksFor(42);
  check(sp.length === 9 && sp.every((x) => x.dist >= 34 && x.dist <= 60 && x.size >= 3 && x.size <= 6), "gold sparks");
  // Exits: CLEAR right, HOLD up (back to the crosser), DETAIN down (the slot).
  const w = 400;
  check(exitFor("clear", w).x >= w && exitFor("hold", w).y < -200 && exitFor("detain", w).y > 300 && exitFor("timeout", w).opacity === 0, "papers leave the way the verdict sends them");
  check(trayHeight(0) === 0 && trayHeight(3) === 3 && trayHeight(50) === 8, "out-tray stops growing at 8 sheets");
}

// ---------- Weekend events ----------
{
  check(weekendEvent("2026-11-05") === null && weekendEvent("2026-11-09") === null, "no event on weekdays");
  check(weekendEvent("2026-11-07") !== null && weekendEvent("2026-11-07") === weekendEvent("2026-11-08"), "Saturday and Sunday share an event");
  const seenEv = new Set<string>();
  for (let w = 0; w < 8; w++) {
    const sat = new Date(Date.UTC(2026, 10, 7 + w * 7)).toISOString().slice(0, 10);
    const ev = weekendEvent(sat)!;
    seenEv.add(ev);
    const run = generateRun("daily", sat);
    check(run.event === ev && run.bulletin.policy[0].includes(WEEKEND_EVENTS[ev].name), `event ${ev} on ${sat} not in the run`);
    if (ev === "festival") check(run.config.clock === 100, "festival: 100 s clock");
    if (ev === "summit") {
      check(!!run.ctx.twists?.immunitySuspended && run.ctx.twists.ids.length === 2, "summit: immunity suspended, still two curveballs");
      check(run.cases.slice(0, 60).filter((c) => c.type === "diplomat").length >= 12, "summit: diplomats everywhere");
    }
    if (ev === "smugglers") check(run.cases.filter((c) => c.special === "bribe").length === 5, "smugglers: five bribes");
    if (ev === "forger") check(run.cases.filter((c) => c.special === "forger").length === 3, "forger weekend: three Forgers");
    check(JSON.stringify(run.cases) === JSON.stringify(generateRun("daily", sat, { salt: 9 }).cases), "weekend event differs between devices");
  }
  check(seenEv.size === 4, `only ${seenEv.size}/4 weekend events in 8 weeks`);
  check(!generateRun("rush", "2026-11-07", { salt: 1 }).event && !generateRun("ranked", "2026-11-07").event, "weekend events are Daily Rush only");
}

// ---------- The First Month ----------
{
  check(CAREER_DAYS.length === CAREER_LENGTH && CAREER_LENGTH === 60 && CAREER_DAYS.every((d, i) => d.day === i + 1 && d.memo.length >= 2), "60 career days (two months), each with a memo");
  for (const d of CAREER_DAYS) {
    const run = generateRun("career", "2026-11-05", { careerDay: d.day });
    const again = generateRun("career", "2027-03-01", { careerDay: d.day });
    check(JSON.stringify(run.cases) === JSON.stringify(again.cases), `career day ${d.day} isn't the same for everyone`);
    check(run.cases.length === d.cases && run.config.time === d.timer && run.config.timed === d.timer > 0, `career day ${d.day}: config`);
    check(run.cases.every((c) => d.types.includes(c.type) || c.special === "bribe"), `career day ${d.day}: an untaught document type`);
    if (!d.crime) check(run.cases.every((c) => c.severity !== "criminal"), `career day ${d.day}: a crime before the watch-list`);
    if (!d.forgery) check(run.cases.every((c) => !c.issueReason.startsWith("Forged") && !c.watermark), `career day ${d.day}: a forgery before day 6`);
    if (!d.uv) check(run.cases.every((c) => !c.issueReason.includes("UV lamp")), `career day ${d.day}: UV forgery before day 19`);
    if (!d.idFormat) check(run.cases.every((c) => !/characters|format/.test(c.issueReason)), `career day ${d.day}: number format before day 13`);
    check(run.cases.filter((c) => c.special === "forger").length === d.forgers, `career day ${d.day}: Forger count`);
    check(run.cases.filter((c) => c.special === "bribe").length === d.bribes, `career day ${d.day}: bribe count`);
    check(!!run.wanted === (d.wanted || d.ferryman), `career day ${d.day}: WANTED poster`);
    check(run.cases.filter((c) => c.special === "impostor").length === d.impostors && (d.day < 12) === (d.impostors === 0), `career day ${d.day}: impostors`);
    check(run.bulletins.length === (d.change ? 2 : 1), `career day ${d.day}: rule changes`);
    check(!!run.ctx.twists === d.twists, `career day ${d.day}: curveballs`);
    check(run.memo?.[0] === d.memo[0] && run.careerDay === d.day, `career day ${d.day}: memo`);
  }
  check([10, 20, 30].every((n) => CAREER_DAYS[n - 1].forgers === 1), "The Forger on days 10, 20 and 30");
  check(careerStars(10, 10) === 3 && careerStars(9, 10) === 2 && careerStars(7, 10) === 1 && careerStars(6, 10) === 0 && careerStars(0, 0) === 0, "career stars");
  const st = Array(30).fill(0);
  check(careerNext(st) === 1 && careerUnlocked(st, 1) && !careerUnlocked(st, 2), "career starts at day 1");
  st[0] = 1; st[1] = 3;
  check(careerNext(st) === 3 && careerUnlocked(st, 3) && !careerUnlocked(st, 4), "one star opens the next day");
}

// ---------- Progress: nation book, career, seasons, specials ----------
{
  const run: RunSummary = {
    ...base, mode: "ranked", score: 25, processed: 25, snaps: 4, caught: { wanted: 1, bribes: 2, forger: 1 },
    results: [
      { index: 0, type: "passport", severity: "clean", decision: "clear", bestDecision: "clear", outcome: "correct", flaggedCorrect: false, points: 0, hadIssue: false, reason: "", nation: "VOLSKA" },
      { index: 1, type: "visa", severity: "criminal", decision: "hold", bestDecision: "detain", outcome: "partial", flaggedCorrect: false, points: 0, hadIssue: true, reason: "", nation: "VOLSKA" },
      { index: 2, type: "passport", severity: "paperwork", decision: "clear", bestDecision: "hold", outcome: "mistake", flaggedCorrect: false, points: 0, hadIssue: true, reason: "", nation: "DRAVOST" },
    ],
  };
  const p1 = applyRun(DEFAULT_PROGRESS, run, 100, "2026-11-05");
  check(p1.nations.VOLSKA === 2 && !p1.nations.DRAVOST, "nation book counts correct calls only");
  check(p1.wantedCaught === 1 && p1.bribesRefused === 2 && p1.forgersCaught === 1 && p1.snaps === 4, "special and snap totals");
  check(p1.seasons["2026-11"] === 25 && p1.best.ranked === 25 && p1.xp === 100, "ranked season best");
  const p2 = applyRun(p1, { ...run, score: 12 }, 0, "2026-12-01");
  check(p2.seasons["2026-11"] === 25 && p2.seasons["2026-12"] === 12 && p2.best.ranked === 25, "new month, new season; the all-time best stays");
  const car = applyRun(p2, { ...base, mode: "career", careerDay: 3, stars: 2, results: [] }, 0, "2026-12-01");
  const car2 = applyRun(car, { ...base, mode: "career", careerDay: 3, stars: 1, results: [] }, 0, "2026-12-01");
  check(car.career[2] === 2 && car2.career[2] === 2, "career keeps the best stars");
  check(withDefaults({ xp: 5 } as any).career.length === CAREER_LENGTH && withDefaults(undefined).nations !== undefined, "old saves get the new fields");
  check(seasonKey("2026-11-05") === "2026-11" && seasonDaysLeft("2026-11-05") === 26 && seasonDaysLeft("2028-02-29") === 1, "season dates");
  check(seasonName("2026-11") === "NOVEMBER 2026", "season name");
  const ps = pastSeasons({ "2026-09": 10, "2026-11": 30, "2026-10": 22, "2026-12": 5 }, "2026-12");
  check(ps.map((x) => x.key).join() === "2026-11,2026-10,2026-09", "past seasons, newest first");
  check(stampFor(9) === null && stampFor(10)?.label === "VISITOR" && stampFor(150)?.label === "CITIZEN" && nextStamp(150) === null && nextStamp(60)?.label === "CITIZEN", "nation book stamps");
  // Cloud merge of the new fields.
  const mk = (over: Partial<CloudSave["progress"]>): CloudSave => normalizeSave({ v: 1, progress: { ...DEFAULT_PROGRESS, ...over }, prefsAt: 0 })!;
  const c1 = Array(30).fill(0); c1[0] = 3; c1[4] = 1;
  const c2 = Array(30).fill(0); c2[0] = 1; c2[4] = 2; c2[5] = 1;
  const m = mergeSaves(mk({ nations: { VOLSKA: 12, DRAVOST: 3 }, seasons: { "2026-11": 30 }, career: c1, forgersCaught: 2 }), mk({ nations: { VOLSKA: 7, KORVENIA: 9 }, seasons: { "2026-11": 18, "2026-10": 40 }, career: c2, forgersCaught: 1 }));
  check(m.progress.nations.VOLSKA === 12 && m.progress.nations.DRAVOST === 3 && m.progress.nations.KORVENIA === 9, "merge: nation book takes the highest per nation");
  check(m.progress.seasons["2026-11"] === 30 && m.progress.seasons["2026-10"] === 40, "merge: seasons take the highest per month");
  check(m.progress.career[0] === 3 && m.progress.career[4] === 2 && m.progress.career[5] === 1 && m.progress.forgersCaught === 2, "merge: career stars per day");
  const junk = normalizeSave({ progress: { nations: { X: "a", Y: -3, Z: 4 }, career: [9, "x"], seasons: null } })!;
  check(junk.progress.nations.Z === 4 && junk.progress.nations.X === undefined && junk.progress.career[0] === 3 && junk.progress.career[1] === 0 && junk.progress.career.length === CAREER_LENGTH, "merge: bad new fields are cleaned");
}

// ---------- 0.5: contracts, near-miss, cloud race ----------
{
  const { contractsFor, applyContracts, mergeContracts, CONTRACT_XP, ALL_CONTRACTS_XP, CONTRACTS } = require("../src/game/contracts");
  const { nearMiss } = require("../src/game/nearMiss");
  const seenIds = new Set<string>();
  for (let d = 1; d <= 120; d++) {
    const day = `2027-${String(1 + Math.floor((d - 1) / 28)).padStart(2, "0")}-${String(((d - 1) % 28) + 1).padStart(2, "0")}`;
    const list = contractsFor(day);
    check(list.length === 3 && new Set(list.map((c: any) => c.id)).size === 3, `contracts ${day}: three different`);
    check(JSON.stringify(list) === JSON.stringify(contractsFor(day)), "contracts are the same every time for a day");
    check(list.filter((c: any) => c.id === "daily" || c.id === "ranked").length <= 1, "at most one mode contract a day");
    list.forEach((c: any) => seenIds.add(c.id));
  }
  check(seenIds.size === CONTRACTS.length, `every contract comes up (${seenIds.size}/${CONTRACTS.length})`);
  // Play a day of runs until all three are done: XP is paid once each, plus the bonus once.
  const day = "2027-02-14";
  let st: any;
  let xp = 0;
  const run: any = generateRun("daily", day);
  for (let i = 0; i < 30; i++) {
    const s: any = { mode: i % 2 ? "ranked" : "daily", score: 40, points: 400, processed: 40, detains: 9, snaps: 13, maxStreak: 20, totalCases: 40, correctCases: 40, accuracy: 1, rushHours: 2, caught: { wanted: 1, bribes: 1, forger: 1, impostors: 1, micro: 1, prints: 1 }, results: [], dayKey: day, prevBest: 0, perfectBonus: 0, perfectShift: false, xpEarned: 0 };
    const r = applyContracts(st, s, day);
    st = r.state;
    xp += r.xp;
  }
  check(st.done.length === 3 && st.bonus && xp === 3 * CONTRACT_XP + ALL_CONTRACTS_XP, `contracts pay once (${xp})`);
  const prac = applyContracts(undefined, { mode: "practice", detains: 99, snaps: 99, processed: 99, maxStreak: 99, totalCases: 99, accuracy: 1, rushHours: 9, caught: {}, results: [] }, day);
  check(prac.xp === 0 && Object.keys(prac.state.got).length === 0, "practice doesn't count for contracts");
  check(applyContracts(st, { mode: "rush", detains: 1, snaps: 1, processed: 1, maxStreak: 1, totalCases: 1, accuracy: 1, caught: {}, results: [] }, "2027-02-15").state.day === "2027-02-15", "contracts reset on a new day");
  const m = mergeContracts({ day, got: { a: 2, b: 5 }, done: ["a"], bonus: false }, { day, got: { a: 4 }, done: ["c"], bonus: true });
  check(m.got.a === 4 && m.got.b === 5 && m.done.length === 2 && m.bonus, "contracts merge on the same day");
  check(mergeContracts({ day: "2027-01-01", got: {}, done: [], bonus: true }, { day: "2027-01-02", got: {}, done: [], bonus: false }).day === "2027-01-02", "the later day's contracts win");
  // Progress: contract XP lands in progress.xp, and survives the cloud merge.
  const p1 = applyRun(DEFAULT_PROGRESS, { mode: "rush", score: 30, points: 300, processed: 30, detains: 9, snaps: 13, maxStreak: 20, totalCases: 30, correctCases: 30, accuracy: 1, rushHours: 2, caught: { wanted: 2, bribes: 1, forger: 1 }, results: [], dayKey: null, prevBest: 0, perfectBonus: 0, perfectShift: false, xpEarned: 30 } as any, 30, day);
  const nDone = p1.contracts?.done.length ?? 0;
  check(nDone >= 1 && p1.xp === 30 + nDone * CONTRACT_XP + (p1.contracts?.bonus ? ALL_CONTRACTS_XP : 0), `contract XP in progress (${p1.xp}, ${nDone} done)`);
  // Near-miss lines.
  check(nearMiss({ mode: "rush", score: 25, prevBest: 22 })[0].text.startsWith("NEW PERSONAL BEST"), "near-miss: new best");
  check(nearMiss({ mode: "rush", score: 20, prevBest: 22 })[0].text === "2 CROSSERS OFF YOUR BEST OF 22", "near-miss: close");
  check(nearMiss({ mode: "rush", score: 5, prevBest: 30 }).length === 0, "near-miss: not close, nothing");
  check(nearMiss({ mode: "ranked", score: 18, prevBest: 40 }).some((l: any) => l.text === "2 CROSSERS SHORT OF SILVER"), "near-miss: next tier");
  check(nearMiss({ mode: "practice", score: 99, prevBest: 1 }).length === 0, "near-miss: practice has none");
}

// ---------- cosmetics pass (2026-11-12) ----------
{
  const lum = (h: string) => {
    const n = parseInt(h.slice(1, 7), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const b of BANNERS) check(contrast(b.ink, b.colors[0]) >= 4.4, `banner ${b.id}: name hard to read (${contrast(b.ink, b.colors[0]).toFixed(2)})`);
  for (const p of PAINTS) if (p.colors.length) check(contrast(p.ink, p.colors[0]) >= 4.4, `paint ${p.id}: name hard to read`);
  for (const e of EMBLEMS) if (e.color) check(contrast(e.fg, e.color) >= 3, `emblem ${e.id}: icon hard to see`);
  check(STAMPS.every((s) => ["wood", "gloss", "metal", "stone"].includes(s.finish)), "every stamp handle has a finish");
  check(BANNERS.filter((b) => b.pattern === "flag").every((b) => b.colors[0] === "#23262D"), "nation banners put the name on a dark plate");
}

// ---------- 0.4 Tools of the Trade ----------
{
  const NONE = { lens: false, prints: false };
  check(JSON.stringify(kitForLevel(1)) === JSON.stringify(NONE) && kitForLevel(KIT_LEVELS.prints).prints && kitForLevel(KIT_LEVELS.lens).lens && !kitForLevel(KIT_LEVELS.lens).prints, "kit by level");
  const seen = { micro: 0, prints: 0 };
  for (let n = 0; n < 30; n++) {
    const dk = `2027-01-${String((n % 28) + 1).padStart(2, "0")}`;
    // Shared runs: the same for everyone, whatever their level.
    for (const mode of ["daily", "ranked"] as const) {
      const a = generateRun(mode, dk, { salt: 1, kit: NONE, seed: n + 11 }), b = generateRun(mode, dk, { salt: 1, kit: FULL_KIT, seed: n + 11 });
      check(JSON.stringify(a.cases) === JSON.stringify(b.cases) && JSON.stringify(a.kit) === JSON.stringify(FULL_KIT), `${mode}: the kit changed a shared run`);
    }
    // Tool crossers only replace crossers; everyone else is unchanged.
    const none = generateRun("rush", dk, { salt: n + 5, kit: NONE, seed: n * 7919 });
    const full = generateRun("rush", dk, { salt: n + 5, kit: FULL_KIT, seed: n * 7919 });
    const toolSp = (c: any) => c.special === "micro" || c.special === "prints";
    check(!none.cases.some(toolSp), "rush: a tool crosser without the tool");
    check(none.cases.every((c, i) => toolSp(full.cases[i]) || JSON.stringify(c) === JSON.stringify(full.cases[i])), "rush: tools changed an ordinary crosser");
    const lv1 = generateRun("rush", dk, { salt: n + 5, kit: kitForLevel(1) });
    check(!lv1.cases.some(toolSp), "rush: lens/prints crossers before the level");
    const lv3 = generateRun("rush", dk, { salt: n + 5, kit: kitForLevel(KIT_LEVELS.lens), seed: n * 31 });
    check(!lv3.cases.some((c) => c.special === "prints"), "rush: print crossers before level 5");
    for (const run of [full, generateRun("daily", dk), generateRun("ranked", dk)]) {
      for (const c of run.cases) {
        if (c.special === "micro" || c.special === "prints") seen[c.special]++;
        if (c.coverNation) {
          check(!!c.micro && !!c.print && c.fields.some((f) => f.key === "print" && f.value === c.print), "passport-type papers without microprint or print class");
          if (c.special !== "micro") check((c.micro === genuineMicro(c.coverName ?? "")) === (c.uvSeal === true), "microprint and UV seal disagree");
          if (!c.special && !c.faceSeed) check(takenPrint(c) === c.print, "the ink pad disagrees with an honest crosser");
        } else check(!c.micro && !c.print, "microprint on a non-passport document");
        check(!("ask" in c), "questioning was taken out");
        if (c.special === "micro") check(c.uvSeal === true && c.microOk === false && c.micro !== genuineMicro(c.coverName ?? "") && c.bestDecision === "detain", "microprint forgery");
        if (c.special === "prints") check(!!c.printTaken && c.printTaken.split("-")[0] !== c.print!.split("-")[0] && takenPrint(c) === c.printTaken && c.bestDecision === "detain", "print mismatch");
      }
      const idx = run.cases.map((c, i) => (toolSp(c) ? i : -1)).filter((i) => i >= 0);
      check(idx.every((i) => i >= 2), "a tool crosser in the first two");
      if (idx.some((i) => run.cases[i].special === "micro")) check(run.bulletin.policy.some((l) => l.startsWith("MICROPRINT")), "microprint forgeries without the bulletin line");
    }
  }
  check(seen.micro > 20 && seen.prints > 10, `tool crossers seen ${JSON.stringify(seen)}`);
  // First Month: introduced over the month, and always the same.
  check(toolCounts({ kit: FULL_KIT, cases: 10, kind: "career", careerDay: 11 }, () => 0).micro === 0 && toolCounts({ kit: FULL_KIT, cases: 10, kind: "career", careerDay: 18 }, () => 0).prints === 1, "career: lens day 12, prints day 18");
  check(toolCounts({ kit: FULL_KIT, cases: 20, kind: "casual", specialsOn: false }, () => 0).micro === 0, "shift: special crossers off means no tool crossers");
  for (let s = 0; s < 400; s++) {
    check(/^(ARCH|LOOP|WHORL|TENTED|DOUBLE LOOP)-[1-9]$/.test(printFor(s)) && printFor(s) === printFor(s), "print class format");
    for (const st of Object.values(NATION_STYLES)) check(forgedMicro(st.state, s) !== genuineMicro(st.state), "a forged microprint reads genuine");
  }
  const crests = new Set(Object.values(NATION_STYLES).map((s) => s.design.crest));
  const pats = new Set(Object.values(NATION_STYLES).map((s) => s.design.pattern));
  check(crests.size === Object.keys(NATION_STYLES).length && pats.size === crests.size, "every state prints its own passport");
  // Fuller faces: details come from the seed and stay put.
  check([1, 42, 9999].every((s) => JSON.stringify(look(s)) === JSON.stringify(look(s))) && new Set(Array.from({ length: 200 }, (_, s) => look(s).cut)).size === 5, "face details");
  check(SPECIAL_BONUS.micro && SPECIAL_BONUS.prints ? true : false, "tool crossers earn a bonus");
}


// ---------- 0.5.1: playtest fixes ----------
{
  // A HOLD where DETAIN was right (partial) still counts toward accuracy,
  // but not toward "not a single mistake".
  check(careerStars(6, 6, 5) === 2 && careerStars(6, 6, 6) === 3 && careerStars(6, 6) === 3, "partial calls cost the third star");
  const base = { mode: "rush", processed: 25, rushHours: 0, totalCases: 25, correctCases: 25 } as unknown as RunSummary;
  check(achievementsFor({ ...base, cleanCases: 24 }, { processed: 0, detains: 0, dailyDays: 0 } as any).unlock.indexOf("by_the_book") < 0, "a partial call blocks By the Book");
  check(achievementsFor({ ...base, cleanCases: 25 }, { processed: 0, detains: 0, dailyDays: 0 } as any).unlock.indexOf("by_the_book") >= 0, "a clean run earns By the Book");
  const p0 = withDefaults(DEFAULT_PROGRESS);
  const run10 = { ...base, totalCases: 12, correctCases: 12, results: [], dayKey: null, accuracy: 1, maxStreak: 12, perfectShift: false, xpEarned: 0, score: 12, points: 0, prevBest: 0, perfectBonus: 0, detains: 0 } as unknown as RunSummary;
  check(applyRun(p0, { ...run10, cleanCases: 11 }, 0, day).perfectRuns === 0, "a partial call isn't a perfect run");
  check(applyRun(p0, { ...run10, cleanCases: 12 }, 0, day).perfectRuns === 1, "a clean run is a perfect run");
  // Season label: the full year, not "DEC 26".
  check(seasonShort("2026-12") === "DEC 2026", `season label ${seasonShort("2026-12")}`);
  // The bulletin says a banned nation is a HOLD.
  const rb = generateRun("rush", day, { salt: 7 }).bulletin;
  check(rb.passport.some((l) => /DENIED ENTRY TODAY .*HOLD/.test(l)) || !!rb.quick.onlyAllow, "bulletin: denied nations are a HOLD");
}

// 0.6 Holiday Rush: dates, season keys, progress, merge, ambience.
{
  check(isHoliday("2026-12-18") && isHoliday("2026-12-25") && isHoliday("2027-01-02"), "holiday: Dec 18 to Jan 2 are on");
  check(!isHoliday("2026-12-17") && !isHoliday("2027-01-03") && !isHoliday("2026-07-04"), "holiday: other days are off");
  check(holidayKey("2026-12-24") === "2026" && holidayKey("2027-01-01") === "2026", "holiday: Jan days belong to the December season");
  check(holidayDaysLeft("2026-12-18") === 16 && holidayDaysLeft("2027-01-02") === 1 && holidayDaysLeft("2026-12-12") === 0, `holiday days left ${holidayDaysLeft("2026-12-18")}`);
  const hb = { mode: "rush", processed: 30, rushHours: 0, totalCases: 30, correctCases: 30, results: [], dayKey: null, accuracy: 1, maxStreak: 30, perfectShift: false, xpEarned: 0, score: 30, points: 0, prevBest: 0, perfectBonus: 0, detains: 0 } as unknown as RunSummary;
  const h1 = applyRun(withDefaults(DEFAULT_PROGRESS), hb, 0, "2026-12-24");
  const h2 = applyRun(h1, hb, 0, "2027-01-01");
  const h3 = applyRun(h2, hb, 0, "2027-01-05");
  check(h3.holiday?.["2026"] === 60 && holidayCrossers(h3.holiday) === 60, `holiday progress ${JSON.stringify(h3.holiday)}`);
  check(earnedIds(h3).has("holiday_25") && !earnedIds(h3).has("holiday_100"), "holiday: 60 crossers earn Holiday Shift only");
  const hm = mergeSaves(normalizeSave({ progress: { holiday: { "2026": 40 } } })!, normalizeSave({ progress: { holiday: { "2026": 70, "2025": 5 } } })!);
  check(hm.progress.holiday?.["2026"] === 70 && hm.progress.holiday?.["2025"] === 5, "holiday: cloud merge keeps the highest");
  const amb = ambienceFor(new Date(2026, 11, 24, 21), "2026-12-24", null);
  check(amb.weather === "snow" && amb.lanterns, "holiday: snow and lights at the booth");
  const plain = ambienceFor(new Date(2026, 6, 4, 12), "2026-07-04", null);
  check(!plain.lanterns && plain.weather !== "snow", "holiday: none in July");
  // Holiday runs stay identical: rules and crossers don't depend on the event.
  const a1 = generateRun("daily", "2026-12-24", {}), a2 = generateRun("daily", "2026-12-24", {});
  check(JSON.stringify(a1.cases.map((c) => c.id)) === JSON.stringify(a2.cases.map((c) => c.id)), "holiday: the Daily is still the same for everyone");
}

// Playtest 2026-12-12: the First Month runs on consecutive days (day 2 was dated before day 1).
{
  const dates: string[] = [];
  for (let d = 1; d <= 30; d++) dates.push(generateRun("career", "2026-12-12", { careerDay: d }).bulletin.dateLabel);
  check(dates[0] === "01.03.1984" && dates[1] === "02.03.1984" && dates[29] === "30.03.1984", `career dates ${dates[0]} ${dates[1]} ${dates[29]}`);
  check(new Set(dates).size === 30, "career: every day has its own date");
  const again = generateRun("career", "2027-05-01", { careerDay: 7 });
  check(again.bulletin.dateLabel === dates[6], "career: a day's date doesn't depend on the real date");
  // No clean visa is issued after today, and an underage reason states the real age.
  const dnum = (s: string) => { const [d, m, y] = s.split(".").map(Number); return y * 10000 + m * 100 + d; };
  let future = 0, badAge = 0;
  const keys = ["2026-12-12", "2026-12-13", "2027-02-01", "2027-06-15"];
  const runs = [...Array.from({ length: 30 }, (_, i) => generateRun("career", "2026-12-12", { careerDay: i + 1 })),
    ...keys.map((k) => generateRun("daily", k, {})), ...keys.map((k) => generateRun("ranked", k, {}))];
  for (const run of runs) {
    for (const c of run.cases) {
      const today = dnum(run.bulletins[Math.min(c.ruleVersion ?? 0, run.bulletins.length - 1)]?.dateLabel ?? run.bulletin.dateLabel);
      const iss = c.fields.find((f) => f.key === "issue");
      if (c.type === "visa" && c.severity === "clean" && iss && dnum(iss.value) > today) future++;
      const m = /Traveller is (\d+), under/.exec(c.issueReason ?? "");
      const dob = c.fields.find((f) => f.key === "dob");
      if (m && dob) {
        const b = dnum(dob.value), age = Math.floor((today - b) / 10000);
        if (age !== Number(m[1])) badAge++;
      }
    }
  }
  check(future === 0, `no clean visa issued after today (${future} found)`);
  check(badAge === 0, `underage reasons state the real age (${badAge} wrong)`);
}

// 0.7 gentle start: the First Month shows only what it has taught.
{
  const d1 = generateRun("career", "2026-12-12", { careerDay: 1 });
  check(!d1.kit?.lens && !d1.kit?.prints, "career day 1: no LENS or INK PAD yet");
  check(d1.bulletin.policy.length === 2 && !d1.bulletin.policy.some((p) => p.includes("DETAIN")), `career day 1 standing rules: ${d1.bulletin.policy.join(" | ")}`);
  const d12 = generateRun("career", "2026-12-12", { careerDay: 12 });
  check(!!d12.kit?.lens && !d12.kit?.prints, "career day 12: the LENS arrives");
  check(careerNewTool(12) === "lens" && careerNewTool(18) === "prints" && careerNewTool(19) === "uv" && careerNewTool(5) === "scan" && careerNewTool(6) === null, "career: one NEW tool on its day");
  check(careerTools(30).uv && careerTools(30).lens && careerTools(30).prints && careerTools(30).scan, "career day 30: every tool");
  check(careerPolicy(14).some((p) => p.startsWith("Diplomats")) && !careerPolicy(13).some((p) => p.startsWith("Diplomats")), "career: the diplomat rule arrives with diplomats");
  // Microprint and print crossers only once their tool is handed out.
  for (let d = 1; d <= 30; d++) {
    const r = generateRun("career", "2026-12-12", { careerDay: d });
    const t = careerTools(d);
    const microBad = r.cases.some((c) => c.issueFieldKey === "micro") && !t.lens;
    const printBad = r.cases.some((c) => !!c.printTaken) && !t.prints;
    if (microBad || printBad) check(false, `career day ${d}: a tool crosser before the tool`);
  }
}

// 0.7: regulars at the window.
{
  let seen = 0, bad = 0, faults = 0;
  for (let k = 0; k < 40; k++) {
    const key = `2027-02-${String((k % 28) + 1).padStart(2, "0")}`;
    for (const m of ["rush", "daily", "practice"] as const) {
      const run = generateRun(m, key, {});
      for (const c of run.cases.filter((x) => x.regular)) {
        seen++;
        const ctxBanned = run.bulletins[c.ruleVersion ?? 0]?.quick.banned ?? [];
        if (c.severity === "criminal" || ctxBanned.includes(c.nation ?? "")) bad++;
        if (c.severity === "paperwork") { faults++; if (c.bestDecision !== "hold" || c.issueFieldKey !== "expiry") bad++; }
        if (Number(c.id.slice(1)) > 24) bad++;
      }
    }
  }
  check(seen > 150 && bad === 0, `regulars: ${seen} placed, ${bad} wrong`);
  check(faults > 0, "regulars: some weeks their passport has lapsed (HOLD)");
  const d1 = generateRun("daily", "2027-02-03", {}), d2 = generateRun("daily", "2027-02-03", {});
  check(JSON.stringify(d1.cases.map((c) => c.regular?.id ?? "")) === JSON.stringify(d2.cases.map((c) => c.regular?.id ?? "")), "regulars: the Daily's regulars are the same for everyone");
  for (const m of ["ranked", "career", "showdown"] as const) {
    const r = generateRun(m, "2027-02-03", { careerDay: 20 });
    check(!r.cases.some((c) => c.regular), `regulars: none in ${m}`);
  }
  const { REGULARS, regularBeat } = require("../src/game/regulars");
  check(regularBeat(REGULARS[0], "2027-02-03").index !== regularBeat(REGULARS[0], "2027-02-10").index, "regulars: a new beat each week");
  const rs = { mode: "rush", processed: 2, rushHours: 0, totalCases: 2, correctCases: 2, accuracy: 1, maxStreak: 2, perfectShift: false, xpEarned: 0, score: 2, points: 0, prevBest: 0, perfectBonus: 0, detains: 0, dayKey: null,
    results: [{ index: 3, type: "passport", severity: "clean", decision: "clear", bestDecision: "clear", outcome: "correct", flaggedCorrect: false, points: 0, hadIssue: false, reason: "", regular: { id: "adamova", beat: 2 } }] } as unknown as RunSummary;
  const pr = applyRun(withDefaults(DEFAULT_PROGRESS), rs, 0, "2027-02-03");
  check(pr.regulars?.adamova === 1 && pr.regularSeen?.adamova === 4, `regulars: progress ${JSON.stringify(pr.regulars)} ${JSON.stringify(pr.regularSeen)}`);
  const rm = mergeSaves(normalizeSave({ progress: { regularSeen: { adamova: 5 }, regulars: { adamova: 2 } } })!, normalizeSave({ progress: { regularSeen: { adamova: 2 }, regulars: { adamova: 7 } } })!);
  check(rm.progress.regularSeen?.adamova === 7 && rm.progress.regulars?.adamova === 7, "regulars: cloud merge keeps every beat seen and the highest count");
  // Review fix: no regular judged CLEAR while under the day's minimum age (Practice/Shift have the age rule).
  const parseD = (s: string) => { const [d, mo, y] = s.split(".").map(Number); return { d, m: mo, y }; };
  let aged = 0, under = 0, graced = 0, gracedBad = 0;
  for (let k = 0; k < 1500; k++) {
    const key = `20${26 + (k % 3)}-${String((k % 12) + 1).padStart(2, "0")}-${String((k % 28) + 1).padStart(2, "0")}`;
    for (const m of ["practice", "shift", "daily"] as const) {
      const run = generateRun(m, key, { seed: 7000 + k });
      const ctx = run.ctx;
      for (const c of run.cases.filter((x) => x.regular)) {
        if (ctx.checks.age) {
          aged++;
          const dob = parseD(c.fields.find((f) => f.key === "dob")!.value);
          const cur = ctx.currentDate;
          const age = cur.y - dob.y - (dob.m > cur.m || (dob.m === cur.m && dob.d > cur.d) ? 1 : 0);
          if (age < ctx.minAge) under++;
        }
        if (c.severity === "clean" && /grace day/.test(c.issueReason ?? "")) {
          graced++;
          const ex = parseD(c.fields.find((f) => f.key === "expiry")!.value);
          const cur = ctx.currentDate;
          if (!(ex.y < cur.y || (ex.y === cur.y && (ex.m < cur.m || (ex.m === cur.m && ex.d < cur.d))))) gracedBad++;
        }
      }
    }
  }
  check(aged > 100 && under === 0, `regulars: ${aged} met under an age rule, ${under} under age`);
  check(gracedBad === 0, `regulars: on a grace day a lapsed regular keeps the lapsed passport their note mentions (${graced} seen, ${gracedBad} wrong)`);
}

// 0.7: the Second Month (days 31-60): new papers and the Ferryman's ring.
{
  const { careerDate, careerMonth, MONTH_LENGTH } = require("../src/game/career");
  check(MONTH_LENGTH === 30 && careerMonth(31).name === "SECOND MONTH" && careerMonth(31).day === 1 && careerMonth(30).name === "FIRST MONTH", "career: two months of 30 days");
  const fmt = (x: { d: number; m: number; y: number }) => `${x.d}.${x.m}.${x.y}`;
  check(fmt(careerDate(31)) === "1.4.1984" && fmt(careerDate(60)) === "30.4.1984", "career: the Second Month is April 1984");
  let ring = 0, ferry = 0, types = new Set<string>(), bad = 0;
  for (const d of CAREER_DAYS.slice(30)) {
    const run = generateRun("career", "2026-12-12", { careerDay: d.day });
    const rc = run.cases.filter((c) => c.special === "ring");
    ring += rc.length;
    if (rc.length !== d.ring) check(false, `career day ${d.day}: ${rc.length} ring manifests, expected ${d.ring}`);
    if (rc.some((c) => c.type !== "manifest" || !c.stamps.includes("RIVER MARK") || c.bestDecision !== "detain")) bad++;
    if (run.cases.some((c) => c.special !== "ring" && c.stamps.includes("RIVER MARK"))) bad++;
    const fm = run.cases.filter((c) => c.special === "ferryman");
    ferry += fm.length;
    if (d.ferryman && (fm.length !== 1 || run.wanted?.seed !== fm[0].photoSeed)) bad++;
    for (const c of run.cases) {
      types.add(c.type);
      if (["workpermit", "medical", "pouch"].includes(c.type)) {
        const okSev = c.severity === "clean" ? c.bestDecision === "clear" : c.severity === "paperwork" ? c.bestDecision === "hold" : c.bestDecision === "detain";
        if (!okSev || (c.severity !== "clean" && !c.issueReason)) bad++;
      }
    }
    if (d.ring > 0) check(run.bulletin.policy.some((l) => l.startsWith("THE RIVER MARK")), `career day ${d.day}: the bulletin explains the RIVER MARK`);
  }
  check(ring >= 10 && ferry === 1 && bad === 0, `Second Month: ${ring} ring manifests, ${ferry} Ferryman, ${bad} wrong`);
  check(types.has("workpermit") && types.has("medical") && types.has("pouch"), "Second Month: all three new papers appear");
  for (const m of ["rush", "daily", "ranked", "practice"] as const) {
    const r = generateRun(m, "2026-12-12", {});
    check(!r.cases.some((c) => ["workpermit", "medical", "pouch"].includes(c.type) || c.special === "ring" || c.special === "ferryman"), `${m}: no Second Month papers`);
  }
  // Every Second Month paper is judged right by the generic checks, in many runs.
  let n = 0;
  for (let k = 0; k < 300; k++) {
    const run = generateRun("career", "2026-12-12", { careerDay: 31 + (k % 30), seed: 1000 + k });
    for (const c of run.cases) if (["workpermit", "medical", "pouch"].includes(c.type)) { n++; if (c.severity !== "clean" && !c.hasIssue) bad++; }
  }
  check(n > 200 && bad === 0, `Second Month papers in 300 runs: ${n}, ${bad} wrong`);
  // Review fix: a clean pouch is under 30 KG, as the memo says.
  let pouches = 0, heavyClean = 0;
  for (let k = 0; k < 300; k++) {
    const run = generateRun("career", "2026-12-12", { careerDay: 38 + (k % 23), seed: 5000 + k });
    for (const c of run.cases) if (c.type === "pouch") {
      pouches++;
      const w = parseInt(c.fields.find((f) => f.key === "weight")?.value ?? "0", 10);
      if (c.severity === "clean" && w >= 30) heavyClean++;
    }
  }
  check(pouches > 50 && heavyClean === 0, `pouches: ${pouches}, ${heavyClean} clean at 30 KG or more`);
  // Review fix: the ledger memos match the pages a perfect player finds.
  {
    const { ledgerPagesFound, LEDGER_PAGES } = require("../src/game/ferryman");
    let tot = 0; const pageOn: Record<number, number> = {};
    for (const d of CAREER_DAYS.slice(30)) { tot += d.ring; pageOn[d.day] = Math.min(tot, LEDGER_PAGES.length); }
    const memo = (day: number) => CAREER_DAYS[day - 1].memo.join(" ");
    check(/LAST LEDGER PAGE/.test(memo(57)) && pageOn[57] === 8 && pageOn[56] === 7 && !/LAST LEDGER PAGE/.test(memo(55)), `ledger: the last page arrives on the day the memo says (${JSON.stringify(pageOn)})`);
    void ledgerPagesFound;
  }
}

// 0.7 balance: bonus time capped at 60 s per run; Obsidian at 70, kept by anyone who reached the old 48.
{
  const { grantBonusTime, BONUS_TIME_CAP, playerTier, OBSIDIAN_AT } = require("../src/game/scoring");
  const { withDefaults, applyRun } = require("../src/state/progress");
  let used = 0;
  for (let i = 0; i < 200; i++) used += grantBonusTime(used, i % 3 === 0 ? 2 : i % 3 === 1 ? 0.5 : 5);
  check(used === BONUS_TIME_CAP && grantBonusTime(used, 3) === 0 && grantBonusTime(59, 2) === 1, `bonus time stops at the ${BONUS_TIME_CAP} s cap (granted ${used})`);
  check(OBSIDIAN_AT === 70 && tierIndex(69) === 3 && tierIndex(70) === 4 && tierIndex(48) === 3, "Obsidian starts at 70; 48-69 is Gold");
  const old55 = withDefaults({ best: { ranked: 55 }, seasons: { "2026-11": 55 } });
  const old30 = withDefaults({ best: { ranked: 30 }, seasons: { "2026-11": 30 } });
  check(old55.obsidianKept === true && playerTier(old55) === 4, "a pre-0.7 save at 55 keeps Obsidian");
  check(old30.obsidianKept === false && playerTier(old30) === 2, "a pre-0.7 save at 30 is not given Obsidian");
  // A 0.7 player who later scores 55 is Gold, and stays Gold after a reload and a cloud round trip.
  const fresh = withDefaults({});
  const run = { mode: "ranked", score: 55, points: 0, processed: 55, totalCases: 57, correctCases: 55, detains: 0, results: [] } as unknown as RunSummary;
  const after = withDefaults(JSON.parse(JSON.stringify(applyRun(fresh, run, 0, "2027-01-05"))));
  const cloud = normalizeSave({ v: 1, progress: after } as unknown as CloudSave)!.progress;
  check(after.obsidianKept === false && playerTier(after) === 3 && cloud.obsidianKept === false && playerTier(cloud) === 3, `a new player at 55 is Gold, also after reload and cloud (${after.obsidianKept}/${cloud.obsidianKept})`);
  const merged = mergeSaves(normalizeSave({ v: 1, progress: after } as unknown as CloudSave)!, normalizeSave({ v: 1, progress: old55 } as unknown as CloudSave)!).progress;
  check(merged.obsidianKept === true, "a cloud merge keeps a kept Obsidian");
  // A 0.6 device rewrites the cloud save without obsidianKept (it builds saves field by field):
  // a player who reached 55 after the move must still be Gold.
  const late = withDefaults(JSON.parse(JSON.stringify(applyRun(fresh, run, 0, "2027-02-05"))));
  const viaOld = JSON.parse(JSON.stringify(late)); delete viaOld.obsidianKept;
  const remerged = mergeSaves(normalizeSave({ v: 1, progress: late } as unknown as CloudSave)!, normalizeSave({ v: 1, progress: viaOld } as unknown as CloudSave)!).progress;
  check(remerged.obsidianKept === false && playerTier(remerged) === 3, "a 55 after the move stays Gold even when an older app version rewrites the cloud save");
}

// 0.7: Daily Rush reminders (a week ahead, skipping today once played or past) and the share text.
{
  const { reminderTimes } = require("../src/game/reminderSchedule");
  const { shareText } = require("../src/game/shareText");
  const morning = new Date(2027, 2, 10, 8, 0);
  const night = new Date(2027, 2, 10, 20, 0);
  const { todayKey: pk } = require("../src/game/rng");
  const a: Date[] = reminderTimes("evening", morning, null);
  const b: Date[] = reminderTimes("evening", morning, pk(new Date(2027, 2, 10, 18, 0)));
  const c: Date[] = reminderTimes("morning", night, null);
  check(a.length === 7 && a[0].getDate() === 10 && a[0].getHours() === 18, "reminder: today's evening reminder is set when today isn't played");
  check(b.length === 6 && b[0].getDate() === 11, "reminder: skipped today once today's Daily Rush is done");
  check(c.length === 6 && c[0].getDate() === 11 && c[0].getHours() === 9, "reminder: a time already past today starts tomorrow");
  check(reminderTimes("off", morning, null).length === 0, "reminder: off schedules nothing");
  // Whatever the phone's time zone, no reminder fires during a Daily Rush day (Pacific) already played,
  // and every other day's reminder stays (checked in a child process for Tokyo and London).
  const { execFileSync } = require("child_process");
  const rs = (require as unknown as { resolve: (m: string) => string }).resolve;
  const probe = `const {reminderTimes}=require(${JSON.stringify(rs("../src/game/reminderSchedule"))});const {todayKey}=require(${JSON.stringify(rs("../src/game/rng"))});const now=new Date(2027,2,10,20,0);const played=todayKey(now);const t=reminderTimes("morning",now,played).concat(reminderTimes("evening",now,played));console.log(t.every(d=>todayKey(d)!==played)&&t.length>=11?"ok":"bad "+t.map(d=>todayKey(d)).join(","))`;
  for (const tz of ["Asia/Tokyo", "Europe/London", "America/Los_Angeles"]) {
    let out = "";
    try { out = execFileSync(process.execPath, [...process.execArgv, "-e", probe], { env: { ...process.env, TZ: tz } }).toString().trim(); } catch (e) { out = String(e); }
    check(out === "ok", `reminder: no reminder on an already-played Daily day in ${tz} (${out})`);
  }
  const t = shareText({ mode: "daily", score: 27, processed: 27, accuracy: 0.9, dayKey: "2027-03-10", results: [] } as unknown as RunSummary);
  check(/27 crossers processed/.test(t) && /2027-03-10/.test(t) && /app\.checkpoint\.rush/.test(t) && !/megacity/i.test(t), `share text reads right (${t})`);
}

// 1.0 GRAPHICS setting: AUTO picks LOW on old or motion-reduced phones; no Skia always means LOW.
{
  const phone = { os: "android", apiLevel: 35, reduceMotion: false, skia: true };
  check(resolveGraphics("auto", phone) === "full", "graphics: AUTO on a recent phone is FULL");
  check(resolveGraphics(undefined, phone) === "full", "graphics: an older save (no setting) behaves as AUTO");
  check(resolveGraphics("auto", { ...phone, apiLevel: 28 }) === "low", "graphics: AUTO on Android 9 is LOW");
  check(resolveGraphics("auto", { ...phone, reduceMotion: true }) === "low", "graphics: AUTO with reduce motion is LOW");
  check(resolveGraphics("full", { ...phone, apiLevel: 26, reduceMotion: true }) === "full", "graphics: FULL is the player's choice");
  check(resolveGraphics("low", phone) === "low", "graphics: LOW is the player's choice");
  check(resolveGraphics("auto", { ...phone, slow: true }) === "low" && resolveGraphics("full", { ...phone, slow: true }) === "full", "graphics: slow runs move AUTO to LOW, never FULL");
  check(tooSlow([55, 32, 30]) && !tooSlow([30, 58]) && !tooSlow([30]), "graphics: two slow windows in a row count as slow");
  for (const m of GRAPHICS_MODES) {
    check(resolveGraphics(m, { ...phone, skia: false }) === "low", `graphics: ${m} without Skia draws LOW`);
    check(graphicsNote(m, resolveGraphics(m, phone), phone).length > 10, `graphics: ${m} has a note`);
  }
}

// 1.0 home: the week strip and day-7 double XP, the Ministry wire, postcards.
{
  check(!streakBonusDay(0) && !streakBonusDay(6) && streakBonusDay(7) && streakBonusDay(14) && !streakBonusDay(15), "streak: every 7th day pays double");
  const w0 = streakWeek(null, 0, "2027-03-10");
  check(w0.filled === 0 && !w0.playedToday && !w0.todayIsBonus, "streak week: nothing played");
  const w6 = streakWeek("2027-03-09", 6, "2027-03-10");
  check(w6.filled === 6 && w6.todayIsBonus, `streak week: six done, today pays double (${JSON.stringify(w6)})`);
  const w7 = streakWeek("2027-03-10", 7, "2027-03-10");
  check(w7.filled === 7 && w7.playedToday && !w7.todayIsBonus, "streak week: day 7 played fills the strip");
  const w8 = streakWeek("2027-03-10", 8, "2027-03-11");
  check(w8.filled === 1 && !w8.todayIsBonus, "streak week: a new week starts after day 7");
  const wBroken = streakWeek("2027-03-05", 6, "2027-03-10");
  check(wBroken.filled === 0, "streak week: a broken streak empties the strip");
  const base = { ...DEFAULT_PROGRESS, lastDailyDay: "2027-03-09", dailyStreak: 6 };
  const daily = { mode: "daily", dayKey: "2027-03-10" } as unknown as RunSummary;
  check(dailyStreakBonus(base, daily), "streak: the 7th Daily gets double XP");
  check(!dailyStreakBonus({ ...base, lastDailyDay: "2027-03-10", dailyStreak: 7 }, daily), "streak: a second Daily on day 7 doesn't double again");
  check(!dailyStreakBonus(base, { mode: "rush", dayKey: "2027-03-10" } as unknown as RunSummary), "streak: only the Daily Rush doubles");
  check(!dailyStreakBonus({ ...base, lastDailyDay: "2027-03-07" }, daily), "streak: a broken streak restarts at day 1");

  for (const day of ["2026-12-19", "2027-03-10", "2027-06-02"]) {
    const items = wireItems(DEFAULT_PROGRESS, day);
    check(items.length >= 5 && items.every((x) => x.length > 8 && !/megacity|undefined|NaN/i.test(x)), `wire: ${day} reads right`);
  }
  check(wireItems(DEFAULT_PROGRESS, "2026-12-19").some((x) => x.startsWith("HOLIDAY RUSH")), "wire: Holiday Rush on the wire in December");

  check(postcardFor(undefined, "2027-03-10") === null, "postcards: nobody writes before you've met them");
  check(postcardFor({ sokol: POSTCARD_AFTER - 1 }, "2027-03-10") === null, "postcards: not before enough right calls");
  const pc = postcardFor({ sokol: POSTCARD_AFTER }, "2027-03-10");
  check(!!pc && pc.regular.id === "sokol" && /Mila/.test(pc.text), "postcards: Mila writes after enough right calls");
  check(REGULARS.every((r) => hasPostcards(r.id)), "postcards: every regular has cards");
}

// 1.0 playtest fixes: replays can't count River Mark manifests twice (#23); no December snow in March shifts (#11).
{
  const day40 = { mode: "career", careerDay: 40, caught: { ring: 2 } } as unknown as RunSummary;
  const once = ringAfter(DEFAULT_PROGRESS, day40);
  check(once.ringCaught === 2 && once.ringDays["40"] === 2, "ledger: a ring day counts its manifests");
  const again = ringAfter({ ...DEFAULT_PROGRESS, ...once }, day40);
  check(again.ringCaught === 2, `ledger: replaying the same day adds nothing (${again.ringCaught})`);
  const better = ringAfter({ ...DEFAULT_PROGRESS, ...once }, { ...day40, caught: { ring: 3 } } as unknown as RunSummary);
  check(better.ringCaught === 3, "ledger: a better replay adds only the extra manifest");
  const old = ringAfter({ ...DEFAULT_PROGRESS, ringCaught: 5 }, day40);
  check(old.ringCaught === 7, "ledger: older saves keep the pages they had");
  check(dateLabelKey("05.03.1984") === "1984-03-05" && dateLabelKey("x") === null, "ambience: paper dates read as day keys");
  let snowInMarch = 0;
  for (let d = 1; d <= 30; d++) if (ambienceAt(new Date(2026, 11, 20, 12), `1984-03-${String(d).padStart(2, "0")}`).weather === "snow") snowInMarch++;
  check(snowInMarch === 0, `ambience: no snow on March shifts (${snowInMarch})`);
}

// 1.0 achievements read the player's progress after the run.
{
  const run = { mode: "rush", processed: 10, totalCases: 12, correctCases: 9, rushHours: 0, score: 10, caught: { wanted: 1 } } as unknown as RunSummary;
  const none = achievementsFor(run, { processed: 0, detains: 0, dailyDays: 0 }, DEFAULT_PROGRESS);
  check(none.unlock.includes("caught_wanted") && !none.unlock.includes("pen_pal") && !none.unlock.includes("week_of_duty"), "achievements 1.0: a WANTED catch, nothing else yet");
  const rich = {
    ...DEFAULT_PROGRESS,
    dailyStreak: 7,
    forgerFinale: true,
    ferrymanCaught: true,
    ringCaught: 8,
    career: Array(60).fill(1),
    regulars: Object.fromEntries(REGULARS.map((r) => [r.id, 3])),
    nations: Object.fromEntries(NATIONS.map((n) => [n, 99])),
    bribesRefused: 40,
  };
  const all = achievementsFor(run, { processed: 0, detains: 0, dailyDays: 0 }, rich);
  for (const k of ["week_of_duty", "forger_finale", "ferryman", "river_ledger", "senior_inspector", "pen_pal", "everyones_inspector", "full_book"] as const)
    check(all.unlock.includes(k), `achievements 1.0: ${k} unlocks`);
  check(all.steps.incorruptible === 25, "achievements 1.0: Incorruptible counts bribes, capped at 25");
  check(new Set(all.unlock).size === all.unlock.length, "achievements 1.0: no duplicate unlocks");
  check(!achievementsFor(run, { processed: 0, detains: 0, dailyDays: 0 }, { ...rich, career: Array(60).fill(1).map((x, i) => (i === 59 ? 0 : x)) }).unlock.includes("senior_inspector"), "achievements 1.0: Senior Inspector needs all 60 days");
}

// 1.0 event posters
{
  const sat = eventPoster("2027-03-13"); // a Saturday
  check(!!sat && sat.id.startsWith("weekend-") && /THIS WEEKEND/.test(sat.kicker), "event poster: Saturday shows the weekend event");
  const fri = eventPoster("2027-03-12");
  check(!!fri && fri.id === sat?.id && /TOMORROW/.test(fri.kicker), "event poster: Friday announces the same event");
  check(eventPoster("2027-03-10") === null, "event poster: none midweek, mid-season");
  check(eventPoster("2027-03-29")?.id === "season-end", "event poster: last week of the season");
  check(eventPoster("2027-02-03")?.id === "launch-1.0", "event poster: the 1.0 launch fortnight");
}

// 1.0 season rewards: only finished seasons count
{
  const { bestSeasonTier, nextSeasonReward, unlockedSet } = require("../src/game/locker") as typeof import("../src/game/locker");
  const p = { ...DEFAULT_PROGRESS, seasons: { "2027-01": 25, "2027-02": 40 } };
  check(bestSeasonTier(p, "2027-02-10") === tierIndex(25), "season reward: the month in progress doesn't count yet");
  check(bestSeasonTier(p, "2027-03-01") === tierIndex(40), "season reward: a finished month counts");
  check(nextSeasonReward(DEFAULT_PROGRESS, "2027-03-01")?.tier === 2, "season reward: first reward is at Silver");
  const silverDone = { ...DEFAULT_PROGRESS, seasons: { "2026-01": 25 } };
  check(unlockedSet({ progress: silverDone, supporter: false }).has("s_season"), "season reward: Silver season gives the stamp");
}

// 1.0 review fixes: High Contrast readable on every desk; ledger pages add up across devices; live streak shown
{
  const { highContrastText, luminance } = require("../src/game/contrast") as typeof import("../src/game/contrast");
  const { DESK_COLORS } = require("../src/cosmetics") as typeof import("../src/cosmetics");
  const ratio = (a: string, b: string) => {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  for (const d of DESKS) {
    const surface = (DESK_COLORS[d.id] as Record<string, string>).surface ?? "#E6DECA";
    const t = highContrastText(surface);
    check(ratio(t.onSurface, surface) >= 7, `high contrast: ${d.id} desk text is at least 7:1 (${ratio(t.onSurface, surface).toFixed(1)})`);
  }
  const a = normalizeSave({ progress: { ...DEFAULT_PROGRESS, ringCaught: 2, ringDays: { "40": 2 } } } as any);
  const b = normalizeSave({ progress: { ...DEFAULT_PROGRESS, ringCaught: 3, ringDays: { "41": 3 } } } as any);
  const m = mergeSaves(a!, b!);
  check(m.progress.ringCaught === 5, `cloud merge: ledger pages from two devices add up (${m.progress.ringCaught})`);
  const nine = streakWeek("2027-03-09", 9, "2027-03-10");
  check(nine.live === 9 && nine.filled === 2, "streak week: a 9-day streak shows 9, with 2 boxes this week");
}

// A perfect 90 s Rush at ~2.5 s per crosser should land around 36.
const perfect = Math.floor(90 / 2.5);
console.log(`Modes: ${MODE_ORDER.join(", ")} · daily key ${day} · perfect-play Rush estimate ${perfect}`);
console.log(problems === 0 ? "OK: 0 problems" : `${problems} problem(s)`);
process.exit(problems === 0 ? 0 : 1);
