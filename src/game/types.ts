export type Mode = "rush" | "daily" | "ranked" | "shift" | "practice" | "career" | "showdown";

// How a mode is scored. "count" = correct inspections (crossers processed),
// the competitive stat. "points" = the classic breakdown score.
export type ScoreKind = "count" | "points";
export type DocType = "passport" | "manifest" | "visa" | "missing" | "animal" | "child" | "diplomat" | "prisoner" | "workpermit" | "medical" | "pouch";
export type Decision = "clear" | "hold" | "detain";
export type Severity = "clean" | "paperwork" | "criminal";
export type Outcome = "correct" | "partial" | "mistake" | "wrongful";

export interface DocField {
  key: string;
  label: string;
  value: string;
}

export interface GameCase {
  id: string;
  type: DocType;
  title: string;
  subtitle: string;
  hasPhoto: boolean;
  photoSeed: number;
  fields: DocField[];
  stamps: string[];
  severity: Severity;
  hasIssue: boolean;
  issueFieldKey: string | null;
  issueReason: string;
  bestDecision: Decision;
  ruleVersion: number;
  // Passport-type documents: the claimed nation and how the cover is drawn.
  // On a genuine document coverNation === nation and coverName is its state name.
  nation?: string;
  coverNation?: string;
  coverName?: string;
  watermark?: string; // e.g. "SPECIMEN" on an obvious forgery
  diplomatic?: boolean;
  // UV lamp: passport-type documents carry a Ministry seal that only shows
  // under UV light. true = genuine seal; false = no seal (every forgery);
  // undefined = not a passport-type document.
  uvSeal?: boolean;
  // Booth window: how the crosser looks and acts (cosmetic, from the case seed).
  nervous?: boolean;
  // Special crossers: the face on the WANTED poster, someone offering a bribe,
  // or The Forger (near-perfect papers, one tiny slip).
  special?: Special;
  bribe?: string; // what's tucked in the papers, e.g. "200 KR"
  // The face at the booth window when it isn't the face on the papers (impostors).
  faceSeed?: number;
  regular?: { id: string; beat: number; name: string; note: string }; // 0.7: a regular at the window
  // 0.4 tools. Passport-type documents carry a microprint line (read with the
  // LENS) and the holder's print class (checked with the INK PAD).
  micro?: string; // the microprint as printed on this document
  microOk?: boolean; // true = it reads as a genuine document's should
  print?: string; // the print class on the papers, e.g. "LOOP-4"
  printTaken?: string; // the print the pad takes, when it isn't the one their face implies
}

export type Special = "wanted" | "bribe" | "forger" | "impostor" | "micro" | "prints" | "ring" | "ferryman";

export interface Wanted {
  seed: number; // the face on the poster (photoSeed of the wanted crosser)
  crime: string;
  alias: string; // the name on their papers today
}

// Weekend events for Daily Rush: the same for everyone that weekend.
export type WeekendEventId = "festival" | "smugglers" | "summit" | "forger";

export type RuleLevel = "light" | "full";

export interface Bulletin {
  dateLabel: string;
  level: RuleLevel;
  quick: { banned: string[]; embargoed: string[]; maxWeight: number; watch: string; onlyAllow?: string[]; twists: string[] };
  passport: string[];
  cargo: string[];
  policy: string[];
}

export interface RuleContext {
  level: RuleLevel;
  currentDate: { d: number; m: number; y: number };
  idLen: number;
  maxWeight: number;
  banned: string[];
  embargoed: string[];
  watchName: string;
  watchNames: string[];
  stage: number; // Ranked tier stage 0–4 (more rules higher up); 0 elsewhere
  minAge: number;
  oldestIssueYear: number | null;
  checks: RuleChecks;
  twists?: Twists; // Daily Rush curveballs
}

export type TwistId = "onlyAllow" | "grace" | "immunity" | "watchFirst" | "livestock" | "sponsorAll" | "validUntil" | "inspectOrigin";

// Daily Rush curveballs: twists on the usual rules, the same for everyone that day.
export interface Twists {
  ids: TwistId[];
  onlyAllow?: string[]; // only these nations may enter (all others denied)
  graceNation?: string; // expired passports from this nation are accepted today
  immunitySuspended?: boolean; // diplomats from denied nations: HOLD
  watchFirst?: string; // detain anyone with this FIRST name
  livestockBan?: boolean; // every animal transit: HOLD
  sponsorAll?: boolean; // every visa needs a sponsor, not just WORK
  validUntil?: { d: number; m: number; y: number }; // passports must still be valid on this date
  inspectOrigin?: string; // all cargo FROM this district: HOLD
}

// Which optional rule families are active.
export interface RuleChecks {
  idFormat: boolean; // passport No. length + 2 letters then digits
  age: boolean; // minimum traveller age
  crate: boolean; // per-crate weight limit
  flags: boolean; // cover flag must match the nation
  uv?: boolean; // UV seal checks: some forgeries only show under the UV lamp
  forgery?: boolean; // false: no forged papers (the career's first week); default on
}

// Player-chosen rules for SHIFT (saved on the device).
export interface ShiftRules {
  cases: number; // 10 or 20
  timer: number; // seconds per case, 0 = untimed
  denied: number; // 0–5 denied nations
  watch: number; // 0–2 watch-list names
  embargo: number; // 0–3 embargoed districts
  idFormat: boolean;
  age: boolean;
  crate: boolean;
  flags: boolean;
  issueDate: boolean; // "no documents issued before YEAR"
  uv?: boolean; // UV seal checks (some forgeries only show under the UV lamp)
  specials?: boolean; // WANTED posters, bribes and The Forger
}

export const DEFAULT_SHIFT_RULES: ShiftRules = {
  cases: 10,
  timer: 25,
  denied: 2,
  watch: 1,
  embargo: 1,
  idFormat: true,
  age: true,
  crate: false,
  flags: true,
  issueDate: false,
  uv: false,
  specials: true,
};

export interface Run {
  mode: Mode;
  seed: number;
  ctx: RuleContext;
  bulletin: Bulletin;
  bulletins: Bulletin[];
  cases: GameCase[];
  config: ModeConfig;
  wanted?: Wanted; // today's WANTED poster, if any
  event?: WeekendEventId; // Daily Rush weekend event
  careerDay?: number; // 1-30 in the First Month career
  memo?: string[]; // the Ministry's memo for a career day
  kit?: { lens: boolean; prints: boolean }; // the tools this run issues (0.4)
}

export interface ModeConfig {
  key: Mode;
  label: string;
  cases: number;
  time: number; // per-case seconds (0 = no per-case timer)
  clock?: number; // whole-run countdown in seconds (Rush modes)
  penalty?: number; // seconds taken off the run clock for a mistake
  strikes: number;
  timed: boolean; // per-case timer on
  scoring: ScoreKind;
  rules: RuleLevel; // light = few rules (quick runs), full = everything
  fast?: boolean; // no feedback card between cases: flash and auto-advance
  daily?: boolean;
  practice?: boolean;
  ranked?: boolean;
  desc: string;
  icon: string;
}

export interface CaseResult {
  index: number;
  type: DocType;
  severity: Severity;
  decision: Decision | "timeout";
  bestDecision: Decision;
  outcome: Outcome;
  flaggedCorrect: boolean;
  points: number;
  hadIssue: boolean;
  reason: string;
  nation?: string; // passport-type documents: the real nation (for the nation book)
  special?: Special;
  snap?: boolean; // a correct call within the Snap Call window
  regular?: { id: string; beat: number }; // 0.7: this crosser was a regular
}

export interface RunSummary {
  mode: Mode;
  score: number; // leaderboard score: processed count for "count" modes, points otherwise
  points: number;
  processed: number; // crossers credited (rush hour counts double)
  rushHours: number;
  prevBest: number; // this mode's best before the run (for promotions)
  perfectBonus: number;
  totalCases: number;
  correctCases: number;
  cleanCases?: number; // 0.5.1: correct calls that weren't partial (a HOLD where DETAIN was right)
  detains: number;
  accuracy: number;
  maxStreak: number;
  perfectShift: boolean;
  xpEarned: number;
  xpBoosted?: boolean; // Overtime Pay doubled it
  xpStreakBonus?: boolean; // 1.0: a streak's 7th Daily doubled it
  dayKey: string | null;
  results: CaseResult[];
  snaps?: number; // Snap Calls this run
  caught?: { wanted: number; bribes: number; forger: number; impostors?: number; micro?: number; prints?: number; ring?: number; ferryman?: number }; // specials stopped correctly
  finale?: boolean; // The Forger's Last Job: all three Forgers caught without striking out
  earned?: string[]; // commendations earned by this run
  contracts?: string[]; // 0.5: daily contracts this run completed
  contractXp?: number; // XP they paid (on top of xpEarned)
  careerDay?: number;
  stars?: number; // career: 0-3
  event?: WeekendEventId;
}
