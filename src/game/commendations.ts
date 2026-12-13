// Commendations: Rush's own achievements. Every one is worked out from the
// player's progress (nothing extra to save), so they follow the Google account
// through the cloud save automatically. Each awards something for the player's
// card (shown on the leaderboards) or their stamp.
import type { Progress } from "../state/progress";
import { levelInfo, tierIndex } from "./scoring";
import { BOOK_STAMPS } from "./book";
import { NATIONS } from "./data";
import { MONTH_LENGTH } from "./career";
import { holidayCrossers } from "./holiday";

export type CommendationGroup = "SERVICE" | "SKILL" | "CRIME" | "DAILY" | "RANKED" | "CAREER" | "WORLD" | "HOLIDAY";

export interface Commendation {
  id: string;
  name: string;
  desc: string;
  group: CommendationGroup;
  icon: string; // MDI icon name for the list
  /** How far along the player is: have / need. */
  progress: (p: Progress) => [number, number];
  reward: string; // locker item id
}

const at = (have: number, need: number): [number, number] => [Math.max(0, Math.min(have, need)), need];
const nationsAt = (p: Progress, stamp: number) => NATIONS.filter((n) => (p.nations?.[n] ?? 0) >= BOOK_STAMPS[stamp].at).length;
// The First Month only (days 1-30); the Second Month has its own goals.
const careerStars = (p: Progress) => (p.career ?? []).slice(0, MONTH_LENGTH).reduce((t, s) => t + (s || 0), 0);
const careerDays = (p: Progress) => (p.career ?? []).slice(0, MONTH_LENGTH).filter((s) => s > 0).length;
const seasonsPlayed = (p: Progress) => Object.values(p.seasons ?? {}).filter((v) => v > 0).length;
const rankedTier = (p: Progress) => tierIndex(p.best?.ranked ?? 0);

export const COMMENDATIONS: Commendation[] = [
  // SERVICE: time on the job
  { id: "first_day", name: "First Day", desc: "Process your first crosser.", group: "SERVICE", icon: "door-open", progress: (p) => at(p.processed, 1), reward: "t_clerk" },
  { id: "proc_100", name: "Paper Pusher", desc: "Process 100 crossers.", group: "SERVICE", icon: "file-document-multiple-outline", progress: (p) => at(p.processed, 100), reward: "i_feather" },
  { id: "proc_500", name: "Regular Shift", desc: "Process 500 crossers.", group: "SERVICE", icon: "briefcase-outline", progress: (p) => at(p.processed, 500), reward: "t_paper_pusher" },
  { id: "proc_1000", name: "Greygate Veteran", desc: "Process 1,000 crossers.", group: "SERVICE", icon: "gate", progress: (p) => at(p.processed, 1000), reward: "b_iron_gate" },
  { id: "proc_2500", name: "Lifer", desc: "Process 2,500 crossers.", group: "SERVICE", icon: "account-clock-outline", progress: (p) => at(p.processed, 2500), reward: "t_lifer" },
  { id: "proc_5000", name: "Monument", desc: "Process 5,000 crossers.", group: "SERVICE", icon: "office-building-outline", progress: (p) => at(p.processed, 5000), reward: "i_lighthouse" },
  { id: "proc_10000", name: "The Gate Itself", desc: "Process 10,000 crossers.", group: "SERVICE", icon: "pillar", progress: (p) => at(p.processed, 10000), reward: "b_marble" },
  { id: "runs_10", name: "Clocking In", desc: "Finish 10 runs.", group: "SERVICE", icon: "clock-check-outline", progress: (p) => at(p.runs ?? 0, 10), reward: "i_coffee" },
  { id: "runs_100", name: "Overtime", desc: "Finish 100 runs.", group: "SERVICE", icon: "clock-plus-outline", progress: (p) => at(p.runs ?? 0, 100), reward: "b_night_shift" },
  { id: "level_5", name: "Desk Officer", desc: "Reach service level 5.", group: "SERVICE", icon: "chevron-triple-up", progress: (p) => at(levelInfo(p.xp).level, 5), reward: "t_desk_officer" },
  { id: "level_14", name: "Senior Inspector", desc: "Reach service level 14.", group: "SERVICE", icon: "account-tie", progress: (p) => at(levelInfo(p.xp).level, 14), reward: "t_senior" },
  { id: "level_20", name: "Chief Inspector", desc: "Reach service level 20.", group: "SERVICE", icon: "crown-outline", progress: (p) => at(levelInfo(p.xp).level, 20), reward: "i_crown" },

  // SKILL: speed and accuracy
  { id: "perfect_1", name: "By the Book", desc: "Finish a run of 10+ crossers with no mistakes.", group: "SKILL", icon: "book-check-outline", progress: (p) => at(p.perfectRuns ?? 0, 1), reward: "t_by_the_book" },
  { id: "perfect_25", name: "Flawless Record", desc: "25 runs of 10+ crossers with no mistakes.", group: "SKILL", icon: "check-decagram", progress: (p) => at(p.perfectRuns ?? 0, 25), reward: "b_paper_trail" },
  { id: "rush_25", name: "Busy Booth", desc: "Process 25 crossers in one Rush.", group: "SKILL", icon: "timer-sand", progress: (p) => at(p.best?.rush ?? 0, 25), reward: "i_hourglass" },
  { id: "rush_40", name: "Assembly Line", desc: "Process 40 crossers in one Rush.", group: "SKILL", icon: "timer-outline", progress: (p) => at(p.best?.rush ?? 0, 40), reward: "t_rush_veteran" },
  { id: "rush_60", name: "Human Turnstile", desc: "Process 60 crossers in one Rush.", group: "SKILL", icon: "rotate-3d-variant", progress: (p) => at(p.best?.rush ?? 0, 60), reward: "b_hazard" },
  { id: "snap_25", name: "Snap Judge", desc: "Make 25 Snap Calls.", group: "SKILL", icon: "flash", progress: (p) => at(p.snaps ?? 0, 25), reward: "i_flash" },
  { id: "snap_500", name: "Lightning Desk", desc: "Make 500 Snap Calls.", group: "SKILL", icon: "lightning-bolt", progress: (p) => at(p.snaps ?? 0, 500), reward: "t_snap_judge" },
  { id: "rushhour_1", name: "Rush Hour", desc: "Start a rush hour (10 in a row).", group: "SKILL", icon: "fire", progress: (p) => at(p.rushHours ?? 0, 1), reward: "i_fire" },
  { id: "rushhour_50", name: "Unstoppable", desc: "Start 50 rush hours.", group: "SKILL", icon: "fire-circle", progress: (p) => at(p.rushHours ?? 0, 50), reward: "b_ember" },

  // CRIME: catching people
  { id: "detain_50", name: "Watch-list", desc: "Detain 50 criminals.", group: "CRIME", icon: "handcuffs", progress: (p) => at(p.detains, 50), reward: "i_handcuffs" },
  { id: "detain_500", name: "The Wall", desc: "Detain 500 criminals.", group: "CRIME", icon: "wall", progress: (p) => at(p.detains, 500), reward: "t_the_wall" },
  { id: "wanted_1", name: "Most Wanted", desc: "Catch a crosser from the WANTED poster.", group: "CRIME", icon: "account-search-outline", progress: (p) => at(p.wantedCaught ?? 0, 1), reward: "i_magnify" },
  { id: "wanted_25", name: "Bounty Hunter", desc: "Catch 25 WANTED crossers.", group: "CRIME", icon: "target-account", progress: (p) => at(p.wantedCaught ?? 0, 25), reward: "t_bounty" },
  { id: "bribe_1", name: "Not for Sale", desc: "Refuse a bribe.", group: "CRIME", icon: "email-alert-outline", progress: (p) => at(p.bribesRefused ?? 0, 1), reward: "i_envelope" },
  { id: "bribe_50", name: "The Unbribable", desc: "Refuse 50 bribes.", group: "CRIME", icon: "cash-remove", progress: (p) => at(p.bribesRefused ?? 0, 50), reward: "t_unbribable" },
  { id: "impostor_1", name: "Face Reader", desc: "Catch an impostor.", group: "CRIME", icon: "account-switch-outline", progress: (p) => at(p.impostorsCaught ?? 0, 1), reward: "t_face_reader" },
  { id: "impostor_50", name: "Never Forget a Face", desc: "Catch 50 impostors.", group: "CRIME", icon: "face-recognition", progress: (p) => at(p.impostorsCaught ?? 0, 50), reward: "i_eye" },
  { id: "forger_1", name: "Calling Card", desc: "Catch The Forger.", group: "CRIME", icon: "card-account-details-outline", progress: (p) => at(p.forgersCaught ?? 0, 1), reward: "i_incognito" },
  { id: "forger_finale", name: "Case Closed", desc: "Win The Forger's Last Job.", group: "CRIME", icon: "folder-lock-outline", progress: (p) => at(p.forgerFinale ? 1 : 0, 1), reward: "b_forgers_ink" },
  { id: "forger_25", name: "Forger's Bane", desc: "Catch The Forger 25 times.", group: "CRIME", icon: "fountain-pen-tip", progress: (p) => at(p.forgersCaught ?? 0, 25), reward: "t_forgers_bane" },

  // DAILY
  { id: "daily_1", name: "Daily Duty", desc: "Finish a Daily Rush.", group: "DAILY", icon: "calendar-today", progress: (p) => at(p.dailyDays, 1), reward: "i_calendar" },
  { id: "daily_30", name: "Regular", desc: "Finish Daily Rush on 30 different days.", group: "DAILY", icon: "calendar-month-outline", progress: (p) => at(p.dailyDays, 30), reward: "t_regular" },
  { id: "streak_7", name: "A Week of Duty", desc: "A 7-day Daily Rush streak.", group: "DAILY", icon: "calendar-week", progress: (p) => at(p.bestDailyStreak ?? 0, 7), reward: "b_sunrise" },
  { id: "streak_30", name: "Never Missed a Shift", desc: "A 30-day Daily Rush streak.", group: "DAILY", icon: "calendar-check", progress: (p) => at(p.bestDailyStreak ?? 0, 30), reward: "t_streak" },
  { id: "daily_gold", name: "Gold Stamp", desc: "Earn a gold Daily Rush medal (32 crossers).", group: "DAILY", icon: "medal", progress: (p) => at(p.best?.daily ?? 0, 32), reward: "i_medal" },

  // RANKED
  { id: "rank_bronze", name: "Ranked", desc: "Finish a Ranked run.", group: "RANKED", icon: "shield-outline", progress: (p) => at(rankedTier(p) >= 0 ? 1 : 0, 1), reward: "b_bronze" },
  { id: "rank_iron", name: "Iron", desc: "Reach Iron in Ranked.", group: "RANKED", icon: "shield-half-full", progress: (p) => at(Math.max(0, rankedTier(p)), 1), reward: "b_iron" },
  { id: "rank_silver", name: "Silver", desc: "Reach Silver in Ranked.", group: "RANKED", icon: "shield-star-outline", progress: (p) => at(Math.max(0, rankedTier(p)), 2), reward: "b_silver" },
  { id: "rank_gold", name: "Gold", desc: "Reach Gold in Ranked.", group: "RANKED", icon: "shield-star", progress: (p) => at(Math.max(0, rankedTier(p)), 3), reward: "b_gold" },
  { id: "rank_obsidian", name: "Obsidian", desc: "Reach Obsidian in Ranked.", group: "RANKED", icon: "shield-crown", progress: (p) => at(Math.max(0, rankedTier(p)), 4), reward: "b_obsidian" },
  { id: "seasons_3", name: "Season Veteran", desc: "Play Ranked in 3 different seasons.", group: "RANKED", icon: "calendar-star", progress: (p) => at(seasonsPlayed(p), 3), reward: "t_season_vet" },

  // CAREER
  { id: "career_10", name: "Probation Over", desc: "Pass 10 days of The First Month.", group: "CAREER", icon: "school-outline", progress: (p) => at(careerDays(p), 10), reward: "i_pencil" },
  { id: "career_30", name: "Full Inspector", desc: "Pass all 30 days of The First Month.", group: "CAREER", icon: "certificate-outline", progress: (p) => at(careerDays(p), MONTH_LENGTH), reward: "t_full_inspector" },
  { id: "career_90", name: "Perfect Month", desc: "Three stars on all 30 days.", group: "CAREER", icon: "star-circle-outline", progress: (p) => at(careerStars(p), MONTH_LENGTH * 3), reward: "b_gold_leaf" },

  // WORLD: the nation book
  { id: "nation_1", name: "Visitor", desc: "Earn a VISITOR stamp for any nation.", group: "WORLD", icon: "passport", progress: (p) => at(nationsAt(p, 0), 1), reward: "i_compass" },
  { id: "nation_10v", name: "World Traveller", desc: "VISITOR stamps for all ten nations.", group: "WORLD", icon: "earth", progress: (p) => at(nationsAt(p, 0), NATIONS.length), reward: "t_traveller" },
  { id: "nation_5r", name: "Old Hand", desc: "RESIDENT stamps for five nations.", group: "WORLD", icon: "home-city-outline", progress: (p) => at(nationsAt(p, 1), 5), reward: "i_globe" },
  { id: "nation_10c", name: "Citizen of Everywhere", desc: "CITIZEN stamps for all ten nations.", group: "WORLD", icon: "earth-plus", progress: (p) => at(nationsAt(p, 2), NATIONS.length), reward: "t_citizen" },
  // ---- added 2026-11-11 (rewards: paints, emblem colours, frames, stamps and more) ----
  { id: "proc_20000", name: "The Institution", desc: "Process 20,000 crossers.", group: "SERVICE", icon: "office-building", progress: (p) => at(p.processed, 20000), reward: "t_institution" },
  { id: "runs_250", name: "Career Inspector", desc: "Finish 250 runs.", group: "SERVICE", icon: "briefcase-outline", progress: (p) => at(p.runs ?? 0, 250), reward: "i_briefcase" },
  { id: "runs_500", name: "Five Hundred Shifts", desc: "Finish 500 runs.", group: "SERVICE", icon: "briefcase-check-outline", progress: (p) => at(p.runs ?? 0, 500), reward: "f_brass" },
  { id: "level_10", name: "Inspector Grade II", desc: "Reach service level 10.", group: "SERVICE", icon: "chevron-double-up", progress: (p) => at(levelInfo(p.xp).level, 10), reward: "t_grade_two" },
  { id: "level_25", name: "Director's List", desc: "Reach service level 25.", group: "SERVICE", icon: "star-shooting-outline", progress: (p) => at(levelInfo(p.xp).level, 25), reward: "b_directors" },
  { id: "perfect_100", name: "Spotless", desc: "100 runs of 10+ crossers with no mistakes.", group: "SKILL", icon: "shimmer", progress: (p) => at(p.perfectRuns ?? 0, 100), reward: "t_spotless" },
  { id: "rush_50", name: "Conveyor Belt", desc: "Process 50 crossers in one Rush.", group: "SKILL", icon: "factory", progress: (p) => at(p.best?.rush ?? 0, 50), reward: "b_conveyor" },
  { id: "snap_100", name: "Quick Draw", desc: "Make 100 Snap Calls.", group: "SKILL", icon: "lightning-bolt-outline", progress: (p) => at(p.snaps ?? 0, 100), reward: "t_quick_draw" },
  { id: "snap_2000", name: "Faster Than Ink", desc: "Make 2,000 Snap Calls.", group: "SKILL", icon: "lightning-bolt-circle", progress: (p) => at(p.snaps ?? 0, 2000), reward: "s_chrome" },
  { id: "rushhour_10", name: "Peak Hours", desc: "Start 10 rush hours.", group: "SKILL", icon: "clock-fast", progress: (p) => at(p.rushHours ?? 0, 10), reward: "p_signal" },
  { id: "rushhour_200", name: "Rush Hour Regular", desc: "Start 200 rush hours.", group: "SKILL", icon: "fire-circle", progress: (p) => at(p.rushHours ?? 0, 200), reward: "e_ember" },
  { id: "detain_150", name: "Lockdown", desc: "Detain 150 criminals.", group: "CRIME", icon: "lock-outline", progress: (p) => at(p.detains, 150), reward: "i_lock" },
  { id: "detain_2000", name: "Detention Centre", desc: "Detain 2,000 criminals.", group: "CRIME", icon: "gate", progress: (p) => at(p.detains, 2000), reward: "f_rivets" },
  { id: "wanted_75", name: "Poster Wall", desc: "Catch 75 WANTED crossers.", group: "CRIME", icon: "account-search", progress: (p) => at(p.wantedCaught ?? 0, 75), reward: "t_poster_wall" },
  { id: "bribe_150", name: "Clean Hands", desc: "Refuse 150 bribes.", group: "CRIME", icon: "hand-wash-outline", progress: (p) => at(p.bribesRefused ?? 0, 150), reward: "s_ivory" },
  { id: "impostor_150", name: "Photo Memory", desc: "Catch 150 impostors.", group: "CRIME", icon: "camera-iris", progress: (p) => at(p.impostorsCaught ?? 0, 150), reward: "i_fingerprint" },
  // 0.4 Tools of the Trade
  { id: "micro_25", name: "The Fine Print", desc: "Catch 25 microprint forgeries with the LENS.", group: "CRIME", icon: "magnify-plus-outline", progress: (p) => at(p.microCaught ?? 0, 25), reward: "t_microscope" },
  { id: "prints_25", name: "Ridge Reader", desc: "Catch 25 crossers whose prints don't match.", group: "CRIME", icon: "fingerprint", progress: (p) => at(p.printsCaught ?? 0, 25), reward: "t_ridge_reader" },
  { id: "forger_75", name: "The Forger's Nemesis", desc: "Catch The Forger 75 times.", group: "CRIME", icon: "fountain-pen-tip", progress: (p) => at(p.forgersCaught ?? 0, 75), reward: "b_forgery" },
  { id: "daily_7", name: "Week One", desc: "Finish Daily Rush on 7 different days.", group: "DAILY", icon: "calendar-week", progress: (p) => at(p.dailyDays ?? 0, 7), reward: "p_ledger" },
  { id: "daily_100", name: "Hundred Days", desc: "Finish Daily Rush on 100 different days.", group: "DAILY", icon: "calendar-multiple-check", progress: (p) => at(p.dailyDays ?? 0, 100), reward: "t_hundred_days" },
  { id: "streak_14", name: "Fortnight", desc: "A 14-day Daily Rush streak.", group: "DAILY", icon: "calendar-range", progress: (p) => at(p.bestDailyStreak ?? 0, 14), reward: "e_jade" },
  { id: "streak_60", name: "Two Months Straight", desc: "A 60-day Daily Rush streak.", group: "DAILY", icon: "calendar-heart", progress: (p) => at(p.bestDailyStreak ?? 0, 60), reward: "f_laurel" },
  { id: "seasons_6", name: "Half a Year Ranked", desc: "Play Ranked in 6 different seasons.", group: "RANKED", icon: "calendar-star", progress: (p) => at(seasonsPlayed(p), 6), reward: "b_season" },
  { id: "seasons_12", name: "A Year of Ranked", desc: "Play Ranked in 12 different seasons.", group: "RANKED", icon: "trophy-variant-outline", progress: (p) => at(seasonsPlayed(p), 12), reward: "i_trophy" },
  { id: "career_45", name: "Gold Star Student", desc: "Earn 45 stars in The First Month.", group: "CAREER", icon: "star-half-full", progress: (p) => at(careerStars(p), 45), reward: "t_gold_star" },
  { id: "career_60", name: "Model Trainee", desc: "Earn 60 stars in The First Month.", group: "CAREER", icon: "star-face", progress: (p) => at(careerStars(p), 60), reward: "s_ministry" },
  { id: "nation_3v", name: "Three Borders", desc: "VISITOR stamps for three nations.", group: "WORLD", icon: "map-marker-multiple-outline", progress: (p) => at(nationsAt(p, 0), 3), reward: "i_compass_rose" },
  { id: "nation_10r", name: "Resident Everywhere", desc: "RESIDENT stamps for all ten nations.", group: "WORLD", icon: "home-group", progress: (p) => at(nationsAt(p, 1), 10), reward: "b_atlas" },
  { id: "nation_5c", name: "Friend of Kestria", desc: "CITIZEN stamps for five nations.", group: "WORLD", icon: "handshake-outline", progress: (p) => at(nationsAt(p, 2), 5), reward: "t_friend_kestria" },
  // HOLIDAY (0.6): crossers processed during Holiday Rush, Dec 18 to Jan 2, any year
  { id: "holiday_25", name: "Holiday Shift", desc: "Process 25 crossers during Holiday Rush.", group: "HOLIDAY", icon: "pine-tree", progress: (p) => at(holidayCrossers(p.holiday), 25), reward: "b_winter_lights" },
  { id: "holiday_100", name: "Snowed In", desc: "Process 100 crossers during Holiday Rush.", group: "HOLIDAY", icon: "snowflake", progress: (p) => at(holidayCrossers(p.holiday), 100), reward: "i_gift" },
  { id: "holiday_250", name: "Deck the Booth", desc: "Process 250 crossers during Holiday Rush.", group: "HOLIDAY", icon: "string-lights", progress: (p) => at(holidayCrossers(p.holiday), 250), reward: "f_garland" },
  { id: "holiday_500", name: "Night Before the Rush", desc: "Process 500 crossers during Holiday Rush.", group: "HOLIDAY", icon: "gift-outline", progress: (p) => at(holidayCrossers(p.holiday), 500), reward: "t_holiday" },
];

export function isEarned(c: Commendation, p: Progress): boolean {
  const [have, need] = c.progress(p);
  return have >= need;
}

export function earnedIds(p: Progress): Set<string> {
  return new Set(COMMENDATIONS.filter((c) => isEarned(c, p)).map((c) => c.id));
}

/** Commendations earned by going from `before` to `after` (shown on the results screen). */
export function newlyEarned(before: Progress, after: Progress): Commendation[] {
  const had = earnedIds(before);
  return COMMENDATIONS.filter((c) => !had.has(c.id) && isEarned(c, after));
}

export const GROUP_ORDER: CommendationGroup[] = ["SERVICE", "SKILL", "CRIME", "DAILY", "RANKED", "CAREER", "WORLD", "HOLIDAY"];
