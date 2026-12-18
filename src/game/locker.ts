// The player's card: a banner (with an optional paint), an icon (with an
// optional emblem colour), a title and a frame. They show on the leaderboards
// (carried in each score's tag), on the home screen and on the results. Plus
// the stamp: the handle of the rubber stamp you swing in runs (only you see it).
// Earned through service levels, commendations, Ranked tiers, the nation book,
// or the Supporter pack. Pure data: no React.
//
// CODES ARE PERMANENT: each item's `code` is what other players' phones read
// from the leaderboard, so never change or reuse one. New items get new codes.
import type { Progress } from "../state/progress";
import { COMMENDATIONS, earnedIds } from "./commendations";
import { levelInfo, playerTier } from "./scoring";
import { NATIONS } from "./data";
import { NATION_STYLES } from "./nations";
import { BOOK_STAMPS } from "./book";
import { tierIndex } from "./scoring";
import { todayKey } from "./rng";
import { pastSeasons } from "./season";

export type Unlock =
  | { kind: "free" }
  | { kind: "commendation"; id: string }
  | { kind: "tier"; tier: number }
  | { kind: "nation"; nation: string }
  | { kind: "level"; level: number }
  | { kind: "supporter" }
  | { kind: "season"; tier: number }; // 1.0: finish a Ranked season (a past month) at this tier or better

export interface IconItem {
  id: string;
  code: number;
  name: string;
  mdi: string;
  color: string;
  unlock: Unlock;
}

export type Pattern =
  | "plain" | "bands" | "hazard" | "chevron" | "border" | "dots" | "split" | "flag" | "rays"
  | "checker" | "pinstripe" | "seal" | "barcode" | "diamond" | "lines" | "corner";

export interface BannerItem {
  id: string;
  code: number;
  name: string;
  pattern: Pattern;
  colors: string[]; // [base, accent, ...]
  ink: string; // text colour on top
  unlock: Unlock;
}

export interface TitleItem {
  id: string;
  code: number;
  text: string;
  unlock: Unlock;
}

const FREE: Unlock = { kind: "free" };
const SUP: Unlock = { kind: "supporter" };
const LV = (level: number): Unlock => ({ kind: "level", level });
const TIER = (tier: number): Unlock => ({ kind: "tier", tier });

// The commendation that awards an item (filled in below from COMMENDATIONS).
function by(id: string): Unlock {
  const c = COMMENDATIONS.find((x) => x.reward === id);
  return c ? { kind: "commendation", id: c.id } : FREE;
}

export const ICONS: IconItem[] = [
  { id: "i_stamp", code: 1, name: "STAMP", mdi: "stamper", color: "#2E5AAC", unlock: FREE },
  { id: "i_passport", code: 2, name: "PASSPORT", mdi: "passport", color: "#7A2E22", unlock: FREE },
  { id: "i_key", code: 3, name: "KEY", mdi: "key-variant", color: "#8A6A3E", unlock: FREE },
  { id: "i_cat", code: 4, name: "BOOTH CAT", mdi: "cat", color: "#5B3A22", unlock: FREE },
  { id: "i_feather", code: 5, name: "QUILL", mdi: "feather", color: "#4A5A3A", unlock: by("i_feather") },
  { id: "i_lighthouse", code: 6, name: "LIGHTHOUSE", mdi: "lighthouse", color: "#B8432F", unlock: by("i_lighthouse") },
  { id: "i_coffee", code: 7, name: "COFFEE", mdi: "coffee", color: "#6B4A2E", unlock: by("i_coffee") },
  { id: "i_crown", code: 8, name: "CROWN", mdi: "crown", color: "#B8860B", unlock: by("i_crown") },
  { id: "i_hourglass", code: 9, name: "HOURGLASS", mdi: "timer-sand", color: "#A0522D", unlock: by("i_hourglass") },
  { id: "i_flash", code: 10, name: "BOLT", mdi: "flash", color: "#E0A23A", unlock: by("i_flash") },
  { id: "i_fire", code: 11, name: "FLAME", mdi: "fire", color: "#D2552B", unlock: by("i_fire") },
  { id: "i_handcuffs", code: 12, name: "CUFFS", mdi: "handcuffs", color: "#3B3F45", unlock: by("i_handcuffs") },
  { id: "i_magnify", code: 13, name: "LENS", mdi: "magnify", color: "#2E5AAC", unlock: by("i_magnify") },
  { id: "i_envelope", code: 14, name: "ENVELOPE", mdi: "email-outline", color: "#8A7238", unlock: by("i_envelope") },
  { id: "i_eye", code: 15, name: "EYE", mdi: "eye-outline", color: "#4F7E8C", unlock: by("i_eye") },
  { id: "i_incognito", code: 16, name: "INCOGNITO", mdi: "incognito", color: "#26262B", unlock: by("i_incognito") },
  { id: "i_calendar", code: 17, name: "CALENDAR", mdi: "calendar-check", color: "#4A6E3A", unlock: by("i_calendar") },
  { id: "i_medal", code: 18, name: "MEDAL", mdi: "medal", color: "#B8860B", unlock: by("i_medal") },
  { id: "i_pencil", code: 19, name: "PENCIL", mdi: "pencil", color: "#C98E2A", unlock: by("i_pencil") },
  { id: "i_compass", code: 20, name: "COMPASS", mdi: "compass-outline", color: "#4F6E8C", unlock: by("i_compass") },
  { id: "i_globe", code: 21, name: "GLOBE", mdi: "earth", color: "#2F7A5E", unlock: by("i_globe") },
  { id: "i_shield", code: 22, name: "SHIELD", mdi: "shield-star", color: "#6E7C8A", unlock: { kind: "tier", tier: 2 } },
  { id: "i_owl", code: 23, name: "NIGHT OWL", mdi: "owl", color: "#5E4566", unlock: { kind: "tier", tier: 3 } },
  { id: "i_chess", code: 24, name: "ROOK", mdi: "chess-rook", color: "#16171A", unlock: { kind: "tier", tier: 4 } },
  { id: "i_seal", code: 25, name: "SUPPORTER SEAL", mdi: "seal-variant", color: "#B04A3A", unlock: SUP },
  // added 2026-11-11
  { id: "i_train", code: 26, name: "NIGHT TRAIN", mdi: "train", color: "#3B5A7A", unlock: LV(2) },
  { id: "i_truck", code: 27, name: "FREIGHT", mdi: "truck", color: "#6B4A2E", unlock: LV(3) },
  { id: "i_lamp", code: 28, name: "DESK LAMP", mdi: "lamp", color: "#A0722D", unlock: LV(4) },
  { id: "i_anchor", code: 29, name: "ANCHOR", mdi: "anchor", color: "#1E4D5C", unlock: LV(5) },
  { id: "i_moon", code: 30, name: "MOON", mdi: "weather-night", color: "#2E3A5C", unlock: LV(6) },
  { id: "i_binoculars", code: 31, name: "BINOCULARS", mdi: "binoculars", color: "#4A5A3A", unlock: LV(7) },
  { id: "i_sun", code: 32, name: "SUN", mdi: "white-balance-sunny", color: "#D99A2B", unlock: LV(8) },
  { id: "i_bell", code: 33, name: "BELL", mdi: "bell", color: "#B8860B", unlock: LV(9) },
  { id: "i_bird", code: 34, name: "SPARROW", mdi: "bird", color: "#6B5A3E", unlock: LV(10) },
  { id: "i_candle", code: 35, name: "CANDLE", mdi: "candle", color: "#C98E2A", unlock: LV(11) },
  { id: "i_tree", code: 36, name: "PINE", mdi: "tree", color: "#2F5A45", unlock: LV(12) },
  { id: "i_snowflake", code: 37, name: "SNOWFLAKE", mdi: "snowflake", color: "#4F7E8C", unlock: LV(13) },
  { id: "i_umbrella", code: 38, name: "UMBRELLA", mdi: "umbrella", color: "#7A2E22", unlock: LV(14) },
  { id: "i_star", code: 39, name: "NORTH STAR", mdi: "star-four-points", color: "#5E4A8C", unlock: LV(15) },
  { id: "i_typewriter", code: 40, name: "TYPEWRITER", mdi: "typewriter", color: "#4A4F55", unlock: LV(16) },
  { id: "i_ghost", code: 41, name: "GHOST", mdi: "ghost", color: "#6E7C8A", unlock: LV(17) },
  { id: "i_radio", code: 42, name: "RADIO", mdi: "radio", color: "#6B4A2E", unlock: LV(18) },
  { id: "i_knight", code: 43, name: "KNIGHT", mdi: "chess-knight", color: "#26262B", unlock: LV(19) },
  { id: "i_phone", code: 44, name: "TELEPHONE", mdi: "phone-classic", color: "#2B211C", unlock: LV(20) },
  { id: "i_spade", code: 45, name: "ACE", mdi: "cards-spade", color: "#16171A", unlock: LV(21) },
  { id: "i_scales", code: 46, name: "SCALES", mdi: "scale-balance", color: "#8A7238", unlock: LV(22) },
  { id: "i_fedora", code: 47, name: "HAT", mdi: "hat-fedora", color: "#3B2F28", unlock: LV(23) },
  { id: "i_gavel", code: 48, name: "GAVEL", mdi: "gavel", color: "#5A3A22", unlock: LV(24) },
  { id: "i_dog", code: 49, name: "BOOTH DOG", mdi: "dog", color: "#8A6A3E", unlock: FREE },
  { id: "i_fingerprint", code: 50, name: "FINGERPRINT", mdi: "fingerprint", color: "#5E4566", unlock: by("i_fingerprint") },
  { id: "i_lock", code: 51, name: "PADLOCK", mdi: "lock", color: "#3B3F45", unlock: by("i_lock") },
  { id: "i_trophy", code: 52, name: "TROPHY", mdi: "trophy", color: "#B8860B", unlock: by("i_trophy") },
  { id: "i_briefcase", code: 53, name: "BRIEFCASE", mdi: "briefcase", color: "#6B4A2E", unlock: by("i_briefcase") },
  { id: "i_compass_rose", code: 54, name: "SHIP'S WHEEL", mdi: "ship-wheel", color: "#2C4A63", unlock: by("i_compass_rose") },
  { id: "i_mustache", code: 55, name: "MOUSTACHE", mdi: "mustache", color: "#3B2F28", unlock: SUP },
  // 0.6 Holiday Rush
  { id: "i_gift", code: 56, name: "GIFT", mdi: "gift", color: "#B3241B", unlock: by("i_gift") },
];

const NATION_BANNERS: BannerItem[] = NATIONS.map((n, i) => {
  const st = NATION_STYLES[n];
  return {
    id: `b_n_${n.toLowerCase()}`,
    code: 50 + i,
    name: n,
    pattern: "flag" as Pattern,
    // a dark plate for the name, the flag itself on the right (PlayerBanner)
    colors: ["#23262D", "#D8D0BC"],
    ink: "#FFFFFF",
    unlock: { kind: "nation", nation: n } as Unlock,
  };
});

export const BANNERS: BannerItem[] = [
  { id: "b_ministry", code: 1, name: "MINISTRY", pattern: "bands", colors: ["#2E5AAC", "#F1E7C8"], ink: "#FFFFFF", unlock: FREE },
  { id: "b_beige", code: 2, name: "OFFICE BEIGE", pattern: "plain", colors: ["#D9CDB0", "#BFAE88"], ink: "#2B211C", unlock: FREE },
  { id: "b_slate", code: 3, name: "SLATE", pattern: "border", colors: ["#3B4A52", "#7F99A6"], ink: "#FFFFFF", unlock: FREE },
  { id: "b_iron_gate", code: 4, name: "GREYGATE", pattern: "bands", colors: ["#3B3F45", "#6E7378", "#3B3F45"], ink: "#FFFFFF", unlock: by("b_iron_gate") },
  { id: "b_marble", code: 5, name: "MARBLE HALL", pattern: "border", colors: ["#E9E6DF", "#B8860B"], ink: "#2B211C", unlock: by("b_marble") },
  { id: "b_night_shift", code: 6, name: "NIGHT SHIFT", pattern: "dots", colors: ["#141A29", "#E8E2C6"], ink: "#E8E2C6", unlock: by("b_night_shift") },
  { id: "b_paper_trail", code: 7, name: "PAPER TRAIL", pattern: "bands", colors: ["#F4EEDD", "#C9BB98", "#F4EEDD", "#C9BB98"], ink: "#2B211C", unlock: by("b_paper_trail") },
  { id: "b_hazard", code: 8, name: "CHECKPOINT", pattern: "hazard", colors: ["#E0B33A", "#1E1B18"], ink: "#1E1B18", unlock: by("b_hazard") },
  { id: "b_ember", code: 9, name: "EMBER", pattern: "rays", colors: ["#7A2E22", "#D2552B"], ink: "#FFFFFF", unlock: by("b_ember") },
  { id: "b_forgers_ink", code: 10, name: "FORGER'S INK", pattern: "split", colors: ["#1A1A1E", "#7A1E14"], ink: "#E8DCC0", unlock: by("b_forgers_ink") },
  { id: "b_sunrise", code: 11, name: "SUNRISE", pattern: "bands", colors: ["#E2B48F", "#F2C46A", "#B98A7A"], ink: "#2B211C", unlock: by("b_sunrise") },
  { id: "b_bronze", code: 12, name: "BRONZE", pattern: "chevron", colors: ["#A0522D", "#D9A07A"], ink: "#FFFFFF", unlock: by("b_bronze") },
  { id: "b_iron", code: 13, name: "IRON", pattern: "chevron", colors: ["#4A4F55", "#8A9096"], ink: "#FFFFFF", unlock: by("b_iron") },
  { id: "b_silver", code: 14, name: "SILVER", pattern: "chevron", colors: ["#5F6C79", "#C9D2DA"], ink: "#FFFFFF", unlock: by("b_silver") },
  { id: "b_gold", code: 15, name: "GOLD", pattern: "chevron", colors: ["#B8860B", "#F2D27A"], ink: "#2B211C", unlock: by("b_gold") },
  { id: "b_obsidian", code: 16, name: "OBSIDIAN", pattern: "rays", colors: ["#16171A", "#5E4A8C"], ink: "#EBDDFF", unlock: by("b_obsidian") },
  { id: "b_gold_leaf", code: 17, name: "GOLD LEAF", pattern: "border", colors: ["#2B211C", "#E8C04A"], ink: "#E8C04A", unlock: by("b_gold_leaf") },
  { id: "b_terracotta", code: 18, name: "TERRACOTTA", pattern: "split", colors: ["#A85C42", "#E6CDBD"], ink: "#FFFFFF", unlock: SUP },
  // added 2026-11-11 (codes 19-49; 50-59 are the nations)
  { id: "b_ledger", code: 19, name: "LEDGER", pattern: "lines", colors: ["#E9E2CC", "#9BB0A0"], ink: "#2B211C", unlock: LV(3) },
  { id: "b_manifest", code: 20, name: "MANIFEST", pattern: "barcode", colors: ["#F4F1E8", "#22201C"], ink: "#22201C", unlock: LV(4) },
  { id: "b_ink_wash", code: 21, name: "INK WASH", pattern: "split", colors: ["#2A3340", "#5B6B80"], ink: "#FFFFFF", unlock: LV(5) },
  { id: "b_checker", code: 22, name: "BORDER CHECK", pattern: "checker", colors: ["#2B2F36", "#4A515A"], ink: "#FFFFFF", unlock: LV(6) },
  { id: "b_pinstripe", code: 23, name: "PINSTRIPE", pattern: "pinstripe", colors: ["#1F2A44", "#9AA7C7"], ink: "#FFFFFF", unlock: LV(8) },
  { id: "b_customs", code: 24, name: "CUSTOMS HOUSE", pattern: "bands", colors: ["#5A2E2E", "#D9C9A3", "#5A2E2E"], ink: "#FFFFFF", unlock: LV(9) },
  { id: "b_wax_seal", code: 25, name: "WAX SEAL", pattern: "seal", colors: ["#E8DCC0", "#9A2A1E"], ink: "#2B211C", unlock: LV(11) },
  { id: "b_lamplight", code: 26, name: "LAMPLIGHT", pattern: "rays", colors: ["#3A2614", "#E8B04A", "#F2D27A"], ink: "#F2E6C8", unlock: LV(12) },
  { id: "b_diamond_plate", code: 27, name: "DIAMOND PLATE", pattern: "diamond", colors: ["#5C636B", "#8C949C"], ink: "#FFFFFF", unlock: LV(13) },
  { id: "b_ticker", code: 28, name: "TICKER TAPE", pattern: "pinstripe", colors: ["#F1E7C8", "#C24A2E"], ink: "#2B211C", unlock: LV(14) },
  { id: "b_green_line", code: 29, name: "GREEN LINE", pattern: "lines", colors: ["#2F5A45", "#7FB59A"], ink: "#FFFFFF", unlock: LV(16) },
  { id: "b_harbour", code: 30, name: "HARBOUR", pattern: "pinstripe", colors: ["#1E4D5C", "#8FC3CF"], ink: "#FFFFFF", unlock: LV(18) },
  { id: "b_poppy", code: 31, name: "POPPY FIELD", pattern: "dots", colors: ["#7A1E14", "#E8B04A"], ink: "#FFFFFF", unlock: LV(20) },
  { id: "b_frost", code: 32, name: "FROST", pattern: "checker", colors: ["#D7E6EE", "#B4CCD8"], ink: "#22303A", unlock: LV(22) },
  { id: "b_night_train", code: 33, name: "NIGHT TRAIN", pattern: "barcode", colors: ["#121620", "#3A4A6A"], ink: "#D9E2F2", unlock: LV(24) },
  { id: "b_dog_ear", code: 34, name: "DOG-EAR", pattern: "corner", colors: ["#C9B98F", "#8A7A55"], ink: "#2B211C", unlock: FREE },
  { id: "b_copper", code: 35, name: "COPPER", pattern: "chevron", colors: ["#8A4B2A", "#D08A55"], ink: "#FFFFFF", unlock: TIER(1) },
  { id: "b_directors", code: 36, name: "DIRECTOR'S LIST", pattern: "border", colors: ["#14213D", "#E5C25A"], ink: "#E5C25A", unlock: by("b_directors") },
  { id: "b_conveyor", code: 37, name: "CONVEYOR", pattern: "hazard", colors: ["#3C3F44", "#E0A23A"], ink: "#FFFFFF", unlock: by("b_conveyor") },
  { id: "b_forgery", code: 38, name: "THE FORGERY", pattern: "seal", colors: ["#1A1A1E", "#B8860B"], ink: "#E8DCC0", unlock: by("b_forgery") },
  { id: "b_season", code: 39, name: "SEASON PASS", pattern: "diamond", colors: ["#3B2F5C", "#B79BE0"], ink: "#FFFFFF", unlock: by("b_season") },
  { id: "b_atlas", code: 40, name: "ATLAS", pattern: "lines", colors: ["#2C4A63", "#D9C99A"], ink: "#F2E6C8", unlock: by("b_atlas") },
  { id: "b_crimson", code: 41, name: "CRIMSON SEAL", pattern: "seal", colors: ["#5E1515", "#E0B04A"], ink: "#F2E6C8", unlock: SUP },
  { id: "b_royal_mail", code: 42, name: "ROYAL MAIL", pattern: "corner", colors: ["#7A1E14", "#E8C04A"], ink: "#F2E6C8", unlock: SUP },
  ...NATION_BANNERS,
  { id: "b_winter_lights", code: 43, name: "WINTER LIGHTS", pattern: "dots", colors: ["#1E3A2F", "#F2C46A"], ink: "#FFFFFF", unlock: by("b_winter_lights") },
];

export const TITLES: TitleItem[] = [
  { id: "t_inspector", code: 1, text: "INSPECTOR", unlock: FREE },
  { id: "t_trainee", code: 2, text: "TRAINEE", unlock: FREE },
  { id: "t_clerk", code: 3, text: "CLERK OF THE GATE", unlock: by("t_clerk") },
  { id: "t_paper_pusher", code: 4, text: "PAPER PUSHER", unlock: by("t_paper_pusher") },
  { id: "t_lifer", code: 5, text: "LIFER", unlock: by("t_lifer") },
  { id: "t_desk_officer", code: 6, text: "DESK OFFICER", unlock: by("t_desk_officer") },
  { id: "t_senior", code: 7, text: "SENIOR INSPECTOR", unlock: by("t_senior") },
  { id: "t_by_the_book", code: 8, text: "BY THE BOOK", unlock: by("t_by_the_book") },
  { id: "t_rush_veteran", code: 9, text: "RUSH VETERAN", unlock: by("t_rush_veteran") },
  { id: "t_snap_judge", code: 10, text: "SNAP JUDGE", unlock: by("t_snap_judge") },
  { id: "t_the_wall", code: 11, text: "THE WALL", unlock: by("t_the_wall") },
  { id: "t_bounty", code: 12, text: "BOUNTY HUNTER", unlock: by("t_bounty") },
  { id: "t_unbribable", code: 13, text: "THE UNBRIBABLE", unlock: by("t_unbribable") },
  { id: "t_face_reader", code: 14, text: "FACE READER", unlock: by("t_face_reader") },
  { id: "t_forgers_bane", code: 15, text: "FORGER'S BANE", unlock: by("t_forgers_bane") },
  { id: "t_regular", code: 16, text: "DAILY REGULAR", unlock: by("t_regular") },
  { id: "t_streak", code: 17, text: "NEVER LATE", unlock: by("t_streak") },
  { id: "t_season_vet", code: 18, text: "SEASON VETERAN", unlock: by("t_season_vet") },
  { id: "t_full_inspector", code: 19, text: "FULL INSPECTOR", unlock: by("t_full_inspector") },
  { id: "t_traveller", code: 20, text: "WORLD TRAVELLER", unlock: by("t_traveller") },
  { id: "t_citizen", code: 21, text: "CITIZEN OF EVERYWHERE", unlock: by("t_citizen") },
  { id: "t_gold", code: 22, text: "GOLD INSPECTOR", unlock: { kind: "tier", tier: 3 } },
  { id: "t_obsidian", code: 23, text: "OBSIDIAN", unlock: { kind: "tier", tier: 4 } },
  { id: "t_patron", code: 24, text: "PATRON OF THE MINISTRY", unlock: SUP },
  // added 2026-11-11
  { id: "t_fresh_ink", code: 25, text: "FRESH INK", unlock: FREE },
  { id: "t_ink_stained", code: 26, text: "INK-STAINED", unlock: FREE },
  { id: "t_night_clerk", code: 27, text: "NIGHT CLERK", unlock: LV(3) },
  { id: "t_stamp_artist", code: 28, text: "STAMP ARTIST", unlock: LV(5) },
  { id: "t_greygate_regular", code: 29, text: "GREYGATE REGULAR", unlock: LV(7) },
  { id: "t_border_hawk", code: 30, text: "BORDER HAWK", unlock: LV(9) },
  { id: "t_cold_eyes", code: 31, text: "COLD EYES", unlock: LV(11) },
  { id: "t_fine_print", code: 32, text: "READS THE FINE PRINT", unlock: LV(13) },
  { id: "t_no_exceptions", code: 33, text: "NO EXCEPTIONS", unlock: LV(15) },
  { id: "t_doorman", code: 34, text: "THE DOORMAN", unlock: LV(17) },
  { id: "t_auditor", code: 35, text: "THE AUDITOR", unlock: LV(19) },
  { id: "t_seal_of_approval", code: 36, text: "SEAL OF APPROVAL", unlock: LV(21) },
  { id: "t_overtime", code: 37, text: "OVERTIME LEGEND", unlock: LV(23) },
  { id: "t_ledger_keeper", code: 38, text: "KEEPER OF THE LEDGER", unlock: LV(25) },
  { id: "t_iron_stamp", code: 39, text: "IRON STAMP", unlock: TIER(1) },
  { id: "t_silver_seal", code: 40, text: "SILVER SEAL", unlock: TIER(2) },
  { id: "t_institution", code: 41, text: "THE INSTITUTION", unlock: by("t_institution") },
  { id: "t_grade_two", code: 42, text: "INSPECTOR GRADE II", unlock: by("t_grade_two") },
  { id: "t_spotless", code: 43, text: "SPOTLESS", unlock: by("t_spotless") },
  { id: "t_quick_draw", code: 44, text: "QUICK DRAW", unlock: by("t_quick_draw") },
  { id: "t_poster_wall", code: 45, text: "POSTER WALL", unlock: by("t_poster_wall") },
  { id: "t_hundred_days", code: 46, text: "HUNDRED DAYS", unlock: by("t_hundred_days") },
  { id: "t_gold_star", code: 47, text: "GOLD STAR STUDENT", unlock: by("t_gold_star") },
  { id: "t_friend_kestria", code: 48, text: "FRIEND OF KESTRIA", unlock: by("t_friend_kestria") },
  { id: "t_ministers_own", code: 49, text: "THE MINISTER'S OWN", unlock: SUP },
  // 0.4 Tools of the Trade
  { id: "t_microscope", code: 51, text: "UNDER THE MICROSCOPE", unlock: by("t_microscope") },
  { id: "t_ridge_reader", code: 52, text: "RIDGE READER", unlock: by("t_ridge_reader") },
  { id: "t_holiday", code: 53, text: "HOLIDAY INSPECTOR", unlock: by("t_holiday") },
];

// ---- detail options (added 2026-11-11) -------------------------------------
// Code 0 in each list is "none / the item's own look".

/** Paint: recolours whichever banner is chosen. */
export interface PaintItem {
  id: string;
  code: number;
  name: string;
  colors: string[]; // [] = the banner's own colours
  ink: string;
  unlock: Unlock;
}

export const PAINTS: PaintItem[] = [
  { id: "p_own", code: 0, name: "ITS OWN COLOURS", colors: [], ink: "", unlock: FREE },
  { id: "p_ministry", code: 1, name: "MINISTRY BLUE", colors: ["#2E5AAC", "#F1E7C8", "#1F3F7A"], ink: "#FFFFFF", unlock: FREE },
  { id: "p_charcoal", code: 2, name: "CHARCOAL", colors: ["#2A2C30", "#6A6E74", "#45484D"], ink: "#FFFFFF", unlock: FREE },
  { id: "p_ivory", code: 3, name: "IVORY", colors: ["#EDE6D3", "#B9A981", "#D6CBAE"], ink: "#2B211C", unlock: LV(2) },
  { id: "p_sand", code: 4, name: "DESERT SAND", colors: ["#D8C39A", "#9C7F4E", "#C4AA78"], ink: "#2B211C", unlock: LV(3) },
  { id: "p_oxblood", code: 5, name: "OXBLOOD", colors: ["#5A1A1A", "#C08A6A", "#7A2A24"], ink: "#FFFFFF", unlock: LV(4) },
  { id: "p_mustard", code: 6, name: "MUSTARD", colors: ["#C9952B", "#3A2A14", "#E0B24A"], ink: "#2B1E0E", unlock: LV(6) },
  { id: "p_teal", code: 7, name: "HARBOUR TEAL", colors: ["#1E5A60", "#9CC9C4", "#2E7A80"], ink: "#FFFFFF", unlock: LV(8) },
  { id: "p_plum", code: 8, name: "PLUM", colors: ["#4A2742", "#C9A0BE", "#6A3A5E"], ink: "#FFFFFF", unlock: LV(10) },
  { id: "p_rust", code: 9, name: "RUST", colors: ["#8A3E1E", "#E0A27A", "#A8522A"], ink: "#FFFFFF", unlock: LV(12) },
  { id: "p_navy_gold", code: 10, name: "NAVY & GOLD", colors: ["#16213D", "#D9B04A", "#24345C"], ink: "#E8C66A", unlock: LV(15) },
  { id: "p_mint", code: 11, name: "MINT", colors: ["#BFE0CF", "#5E8C76", "#A3CDB8"], ink: "#1E3A2C", unlock: LV(17) },
  { id: "p_rose", code: 12, name: "ROSE", colors: ["#E6B7B0", "#9A4A44", "#D69A92"], ink: "#3A1A18", unlock: LV(19) },
  { id: "p_arctic", code: 13, name: "ARCTIC", colors: ["#E6EEF2", "#7FA2B8", "#C9D9E2"], ink: "#22303A", unlock: LV(21) },
  { id: "p_forest", code: 14, name: "FOREST", colors: ["#1F3A2A", "#8DB07A", "#2E5A3E"], ink: "#E8F0DC", unlock: LV(23) },
  { id: "p_ledger", code: 15, name: "LEDGER GREEN", colors: ["#2F4F3A", "#B8C9A0", "#3E6A4C"], ink: "#F1EAD2", unlock: by("p_ledger") },
  { id: "p_signal", code: 16, name: "SIGNAL RED", colors: ["#B3241B", "#F2EDE4", "#8A1A14"], ink: "#FFFFFF", unlock: by("p_signal") },
  { id: "p_violet", code: 17, name: "MIDNIGHT VIOLET", colors: ["#1C1630", "#8F78D0", "#2E2450"], ink: "#E6DCFF", unlock: TIER(4) },
  { id: "p_gold", code: 18, name: "BLACK & GOLD", colors: ["#151412", "#E8C04A", "#2A2620"], ink: "#E8C04A", unlock: SUP },
];

/** Emblem: the colour behind the icon, sometimes with a metal ring. */
export interface EmblemItem {
  id: string;
  code: number;
  name: string;
  color: string; // "" = the icon's own colour
  ring: string;
  fg: string; // the icon's colour on top
  unlock: Unlock;
}

const RING = "rgba(255,255,255,0.85)";
export const EMBLEMS: EmblemItem[] = [
  { id: "e_own", code: 0, name: "ITS OWN COLOUR", color: "", ring: RING, fg: "#FFFFFF", unlock: FREE },
  { id: "e_ink", code: 1, name: "INK BLACK", color: "#1C1C20", ring: RING, fg: "#FFFFFF", unlock: FREE },
  { id: "e_ministry", code: 2, name: "MINISTRY", color: "#2E5AAC", ring: RING, fg: "#FFFFFF", unlock: FREE },
  { id: "e_red", code: 3, name: "SEAL RED", color: "#A3241B", ring: RING, fg: "#FFFFFF", unlock: LV(2) },
  { id: "e_green", code: 4, name: "LEDGER", color: "#2F5A45", ring: RING, fg: "#FFFFFF", unlock: LV(4) },
  { id: "e_amber", code: 5, name: "AMBER", color: "#C98E2A", ring: RING, fg: "#2B211C", unlock: LV(6) },
  { id: "e_slate", code: 6, name: "SLATE", color: "#4F6470", ring: RING, fg: "#FFFFFF", unlock: LV(8) },
  { id: "e_violet", code: 7, name: "VIOLET", color: "#5E4A8C", ring: RING, fg: "#FFFFFF", unlock: LV(10) },
  { id: "e_rose", code: 8, name: "ROSE", color: "#B5656B", ring: RING, fg: "#FFFFFF", unlock: LV(12) },
  { id: "e_sky", code: 9, name: "SKY", color: "#4C8DB8", ring: RING, fg: "#FFFFFF", unlock: LV(14) },
  { id: "e_cream", code: 10, name: "CREAM", color: "#E8DCC0", ring: "#8A7A55", fg: "#2B211C", unlock: LV(16) },
  { id: "e_jade", code: 11, name: "JADE", color: "#2E8A6E", ring: RING, fg: "#FFFFFF", unlock: by("e_jade") },
  { id: "e_ember", code: 12, name: "EMBER", color: "#D2552B", ring: "#F2C46A", fg: "#FFFFFF", unlock: by("e_ember") },
  { id: "e_bronze", code: 13, name: "BRONZE RING", color: "#4A3424", ring: "#D9A07A", fg: "#F2D9C2", unlock: TIER(0) },
  { id: "e_silver", code: 14, name: "SILVER RING", color: "#33414A", ring: "#C9D2DA", fg: "#E6ECF0", unlock: TIER(2) },
  { id: "e_gold", code: 15, name: "GOLD RING", color: "#2B211C", ring: "#E8C04A", fg: "#F2D27A", unlock: TIER(3) },
  { id: "e_obsidian", code: 16, name: "OBSIDIAN RING", color: "#16171A", ring: "#9B87D6", fg: "#D9CCFF", unlock: TIER(4) },
  { id: "e_patron", code: 17, name: "PATRON", color: "#7A1E14", ring: "#E8C04A", fg: "#F2E6C8", unlock: SUP },
];

export type FrameStyle = "none" | "line" | "double" | "dashed" | "dotted" | "thick" | "corners" | "rivets" | "notched" | "tape" | "wax" | "ceremonial";

/** Frame: the border around the card. */
export interface FrameItem {
  id: string;
  code: number;
  name: string;
  style: FrameStyle;
  color: string;
  unlock: Unlock;
}

export const FRAMES: FrameItem[] = [
  { id: "f_none", code: 0, name: "NO FRAME", style: "none", color: "", unlock: FREE },
  { id: "f_line", code: 1, name: "THIN LINE", style: "line", color: "#F1E7C8", unlock: FREE },
  { id: "f_double", code: 2, name: "DOUBLE RULE", style: "double", color: "#F1E7C8", unlock: LV(3) },
  { id: "f_stitched", code: 3, name: "STITCHED", style: "dashed", color: "#F1E7C8", unlock: LV(5) },
  { id: "f_perforated", code: 4, name: "PERFORATED", style: "dotted", color: "#F1E7C8", unlock: LV(7) },
  { id: "f_ticket", code: 5, name: "TICKET EDGE", style: "notched", color: "#E6DECA", unlock: LV(10) },
  { id: "f_hazard", code: 6, name: "HAZARD TAPE", style: "tape", color: "#E0B33A", unlock: LV(13) },
  { id: "f_iron", code: 7, name: "IRON", style: "thick", color: "#8A9096", unlock: TIER(1) },
  { id: "f_silver", code: 8, name: "SILVER", style: "thick", color: "#C9D2DA", unlock: TIER(2) },
  { id: "f_gold", code: 9, name: "GOLD", style: "thick", color: "#E8C04A", unlock: TIER(3) },
  { id: "f_obsidian", code: 10, name: "OBSIDIAN", style: "thick", color: "#8F78D0", unlock: TIER(4) },
  { id: "f_brass", code: 11, name: "BRASS CORNERS", style: "corners", color: "#C9A24A", unlock: by("f_brass") },
  { id: "f_rivets", code: 12, name: "RIVETED", style: "rivets", color: "#B9C1C8", unlock: by("f_rivets") },
  { id: "f_laurel", code: 13, name: "CEREMONIAL", style: "ceremonial", color: "#E8C04A", unlock: by("f_laurel") },
  { id: "f_wax", code: 14, name: "WAX RED", style: "wax", color: "#B3241B", unlock: SUP },
  { id: "f_garland", code: 15, name: "GARLAND", style: "double", color: "#3E9A5A", unlock: by("f_garland") },
  // 1.0 season rewards
  { id: "f_season_gold", code: 16, name: "SEASON LAUREL", style: "ceremonial", color: "#C9D2DA", unlock: { kind: "season", tier: 3 } },
  { id: "f_season_obsidian", code: 17, name: "SEASON OBSIDIAN", style: "ceremonial", color: "#8F78D0", unlock: { kind: "season", tier: 4 } },
];

/** Stamp: the handle of the rubber stamp you swing in runs (only you see it). */
export interface StampItem {
  id: string;
  code: number;
  name: string;
  knob: string;
  knobEdge: string;
  neck: string;
  block: string;
  finish: "wood" | "gloss" | "metal" | "stone"; // how the handle catches the light
  unlock: Unlock;
}

export const STAMPS: StampItem[] = [
  { id: "s_wood", code: 0, name: "OFFICE WOOD", knob: "#6B4F35", knobEdge: "#4A3524", neck: "#5A422C", block: "#3B2E24", finish: "wood", unlock: FREE },
  { id: "s_black", code: 1, name: "BLACK LACQUER", knob: "#1E1E22", knobEdge: "#000000", neck: "#2A2A30", block: "#141416", finish: "gloss", unlock: LV(3) },
  { id: "s_red", code: 2, name: "RED ENAMEL", knob: "#A3241B", knobEdge: "#6A140E", neck: "#7A1C16", block: "#2A1614", finish: "gloss", unlock: LV(6) },
  { id: "s_brass", code: 3, name: "BRASS", knob: "#C9A24A", knobEdge: "#8A6A1E", neck: "#A88432", block: "#3E3220", finish: "metal", unlock: LV(9) },
  { id: "s_jade", code: 4, name: "JADE", knob: "#3E9A7A", knobEdge: "#1E5A44", neck: "#2E7A60", block: "#1E2A26", finish: "stone", unlock: LV(13) },
  { id: "s_bakelite", code: 5, name: "BAKELITE", knob: "#B5652A", knobEdge: "#6E3A14", neck: "#8A4A1E", block: "#2E1E14", finish: "wood", unlock: LV(18) },
  { id: "s_ivory", code: 6, name: "IVORY", knob: "#EDE6D3", knobEdge: "#B9A981", neck: "#D6CBAE", block: "#3B342A", finish: "stone", unlock: by("s_ivory") },
  { id: "s_chrome", code: 7, name: "CHROME", knob: "#D9DEE2", knobEdge: "#8A9298", neck: "#B4BBC1", block: "#2A2E33", finish: "metal", unlock: by("s_chrome") },
  { id: "s_ministry", code: 8, name: "MINISTRY BLUE", knob: "#2E5AAC", knobEdge: "#1A3A7A", neck: "#24488A", block: "#1A2233", finish: "gloss", unlock: by("s_ministry") },
  { id: "s_obsidian", code: 9, name: "OBSIDIAN", knob: "#2A2236", knobEdge: "#8F78D0", neck: "#1E1828", block: "#120E18", finish: "stone", unlock: TIER(4) },
  { id: "s_gold", code: 10, name: "GOLD", knob: "#E8C04A", knobEdge: "#9A7A1E", neck: "#C9A23A", block: "#2B2416", finish: "metal", unlock: SUP },
  { id: "s_candy", code: 11, name: "CANDY CANE", knob: "#D6332A", knobEdge: "#8E1E1E", neck: "#F4EFE3", block: "#2E5A3A", finish: "gloss", unlock: SUP },
  // 1.0 season reward
  { id: "s_season", code: 12, name: "SEASON SILVER", knob: "#C9D2DA", knobEdge: "#6E7C8A", neck: "#9AA6B0", block: "#22262B", finish: "metal", unlock: { kind: "season", tier: 2 } },
];

/** 1.0: the best tier this player finished any past Ranked season at (-1 if none). */
export function bestSeasonTier(p: Progress, today: string = todayKey()): number {
  const current = today.slice(0, 7);
  return pastSeasons(p.seasons ?? {}, current, 1000).reduce((t, x) => Math.max(t, tierIndex(x.best)), -1);
}

/** 1.0: the season reward still to earn above the player's best finished season, for the Ranked card. */
export function nextSeasonReward(p: Progress, today: string = todayKey()): { tier: number; name: string } | null {
  const have = bestSeasonTier(p, today);
  const all = [...FRAMES, ...STAMPS]
    .filter((x) => x.unlock.kind === "season")
    .map((x) => ({ tier: (x.unlock as { tier: number }).tier, name: x.name }))
    .sort((a, b) => a.tier - b.tier);
  return all.find((x) => x.tier > have) ?? null;
}

export interface Card {
  icon: string;
  banner: string;
  title: string;
  paint?: string; // PAINTS id (missing = its own colours)
  emblem?: string; // EMBLEMS id (missing = its own colour)
  frame?: string; // FRAMES id (missing = none)
}

export const DEFAULT_CARD: Card = { icon: "i_stamp", banner: "b_ministry", title: "t_inspector", paint: "p_own", emblem: "e_own", frame: "f_none" };
export const DEFAULT_STAMP = "s_wood";

/** Every item, of every kind (for unlocks and lookups). */
const ALL_ITEMS = (): { id: string; unlock: Unlock }[] => [...ICONS, ...BANNERS, ...TITLES, ...PAINTS, ...EMBLEMS, ...FRAMES, ...STAMPS];

export interface LockerAccess {
  progress: Progress;
  supporter: boolean;
}

/** Everything the player can use right now. */
export function unlockedSet(a: LockerAccess): Set<string> {
  const earned = earnedIds(a.progress);
  const tier = playerTier(a.progress);
  const level = levelInfo(a.progress.xp ?? 0).level;
  const seasonTier = bestSeasonTier(a.progress);
  const ok = (u: Unlock) =>
    u.kind === "free" ||
    (u.kind === "commendation" && earned.has(u.id)) ||
    (u.kind === "tier" && tier >= u.tier) ||
    (u.kind === "nation" && (a.progress.nations?.[u.nation] ?? 0) >= BOOK_STAMPS[0].at) ||
    (u.kind === "level" && level >= u.level) ||
    (u.kind === "supporter" && a.supporter) ||
    (u.kind === "season" && seasonTier >= u.tier);
  const out = new Set<string>();
  for (const x of ALL_ITEMS()) if (ok(x.unlock)) out.add(x.id);
  return out;
}

export function unlockLabel(u: Unlock): string {
  if (u.kind === "free") return "";
  if (u.kind === "supporter") return "SUPPORTER PACK";
  if (u.kind === "tier") return ["REACH BRONZE", "REACH IRON", "REACH SILVER", "REACH GOLD", "REACH OBSIDIAN"][u.tier] ?? "RANKED";
  if (u.kind === "nation") return `${u.nation}: VISITOR STAMP`;
  if (u.kind === "season") return `FINISH A RANKED SEASON AT ${["BRONZE", "IRON", "SILVER", "GOLD", "OBSIDIAN"][u.tier] ?? "RANK"}`;
  if (u.kind === "level") return `SERVICE LEVEL ${u.level}`;
  const c = COMMENDATIONS.find((x) => x.id === u.id);
  return c ? `COMMENDATION: ${c.name.toUpperCase()}` : "";
}

/** The card that actually shows: anything no longer unlocked falls back to the default. */
export function effectiveCard(c: Partial<Card> | undefined, a: LockerAccess): Card {
  const open = unlockedSet(a);
  const pick = (id: string | undefined, def: string) => (id && open.has(id) ? id : def);
  return {
    icon: pick(c?.icon, DEFAULT_CARD.icon),
    banner: pick(c?.banner, DEFAULT_CARD.banner),
    title: pick(c?.title, DEFAULT_CARD.title),
    paint: pick(c?.paint, "p_own"),
    emblem: pick(c?.emblem, "e_own"),
    frame: pick(c?.frame, "f_none"),
  };
}

/** The stamp handle to draw (falls back to plain wood if no longer unlocked). */
export function effectiveStamp(id: string | undefined, a: LockerAccess): string {
  return id && unlockedSet(a).has(id) ? id : DEFAULT_STAMP;
}

export const iconById = (id: string) => ICONS.find((x) => x.id === id) ?? ICONS[0];
export const bannerById = (id: string) => BANNERS.find((x) => x.id === id) ?? BANNERS[0];
export const titleById = (id: string) => TITLES.find((x) => x.id === id) ?? TITLES[0];
export const paintById = (id: string | undefined) => PAINTS.find((x) => x.id === id) ?? PAINTS[0];
export const emblemById = (id: string | undefined) => EMBLEMS.find((x) => x.id === id) ?? EMBLEMS[0];
export const frameById = (id: string | undefined) => FRAMES.find((x) => x.id === id) ?? FRAMES[0];
export const stampById = (id: string | undefined) => STAMPS.find((x) => x.id === id) ?? STAMPS[0];

export type LockerKind = "icon" | "banner" | "title" | "paint" | "emblem" | "frame" | "stamp";

/** The banner as it's drawn: its pattern in the chosen paint (if any). */
export function paintedBanner(bannerId: string, paintId?: string): BannerItem {
  const b = bannerById(bannerId);
  const p = paintById(paintId);
  if (!p.colors.length) return b;
  return { ...b, colors: b.colors.map((_, i) => p.colors[i % p.colors.length]), ink: p.ink };
}

export function lockerItem(id: string): { kind: LockerKind; name: string } | null {
  const i = ICONS.find((x) => x.id === id);
  if (i) return { kind: "icon", name: i.name };
  const b = BANNERS.find((x) => x.id === id);
  if (b) return { kind: "banner", name: b.name };
  const t = TITLES.find((x) => x.id === id);
  if (t) return { kind: "title", name: t.text };
  const p = PAINTS.find((x) => x.id === id);
  if (p) return { kind: "paint", name: p.name };
  const e = EMBLEMS.find((x) => x.id === id);
  if (e) return { kind: "emblem", name: e.name };
  const f = FRAMES.find((x) => x.id === id);
  if (f) return { kind: "frame", name: f.name };
  const st = STAMPS.find((x) => x.id === id);
  if (st) return { kind: "stamp", name: st.name };
  return null;
}

// ---- the score tag -----------------------------------------------------------
// v2: "r2" + b## i## t## p## e## f##, e.g. "r2b07i12t05p00e03f09" (20 chars).
// v1 (2026-11-09 builds): "r1b07i12t05", still read (paint, emblem and frame
// default). URI-safe and well under Play's 64-character limit. Unknown or
// garbled tags show the default card, so a bad tag can never break a board.
const two = (n: number) => String(Math.max(0, Math.min(99, n | 0))).padStart(2, "0");

export function encodeTag(c: Card): string {
  return (
    `r2b${two(bannerById(c.banner).code)}i${two(iconById(c.icon).code)}t${two(titleById(c.title).code)}` +
    `p${two(paintById(c.paint).code)}e${two(emblemById(c.emblem).code)}f${two(frameById(c.frame).code)}`
  );
}

export function decodeTag(tag: string | undefined | null): Card | null {
  if (!tag) return null;
  const m = /^r([12])b(\d\d)i(\d\d)t(\d\d)(?:p(\d\d)e(\d\d)f(\d\d))?$/.exec(tag);
  if (!m) return null;
  const v2 = m[1] === "2";
  if (v2 !== (m[5] !== undefined)) return null; // r1 has no extras; r2 must have them
  const b = BANNERS.find((x) => x.code === Number(m[2]));
  const i = ICONS.find((x) => x.code === Number(m[3]));
  const t = TITLES.find((x) => x.code === Number(m[4]));
  const p = v2 ? PAINTS.find((x) => x.code === Number(m[5])) : undefined;
  const e = v2 ? EMBLEMS.find((x) => x.code === Number(m[6])) : undefined;
  const f = v2 ? FRAMES.find((x) => x.code === Number(m[7])) : undefined;
  return {
    banner: (b ?? BANNERS[0]).id,
    icon: (i ?? ICONS[0]).id,
    title: (t ?? TITLES[0]).id,
    paint: (p ?? PAINTS[0]).id,
    emblem: (e ?? EMBLEMS[0]).id,
    frame: (f ?? FRAMES[0]).id,
  };
}
