import { Bulletin, DocField, DocType, GameCase, Mode, ModeConfig, Run, RuleChecks, RuleContext, RuleLevel, Severity, ShiftRules, Special, TwistId, Twists, Wanted, WeekendEventId } from "./types";
import { MODES } from "./modes";
import { makeRng, Rng, seedFromDate } from "./rng";
import {
  ANIMAL_CONTRABAND,
  ANIMAL_SPECIES,
  CARGO_CLASSES,
  CARGO_CONTENTS,
  CITIES,
  CONTRABAND,
  CRIMES,
  FIRST_NAMES,
  fmtDate,
  LAST_NAMES,
  makeForgedId,
  makePassId,
  NATIONS,
  RANKS,
  SHIPPERS,
  SPONSORS,
  VISA_TYPES,
} from "./data";
import { misspell, NATION_STYLES } from "./nations";
import { FORGER_SEED, FORGER_UNMASKED_SEED, lookKey, visibleDiff } from "./faces";
import { careerDate, careerDay, careerMonth, careerPolicy, careerTools } from "./career";
import { REGULARS, Regular, regularBeat, regularName } from "./regulars";
import { weeklyDirective, weeklyDirectiveInfo } from "./directive";
import { forgedMicro, FULL_KIT, genuineMicro, Kit, MICRO_WORD, otherPrint, printFor, toolCounts } from "./tools";

const PER_CRATE_MAX = 200;

// ---- rules ---------------------------------------------------------------
// Where each mode's rules come from (owner's decision, 2026-10-26):
//   RANKED:   one dossier per day, the SAME on every device (from the date only),
//             full rules, and each tier adds more. The competitive mode.
//   DAILY:    the shared daily challenge: same light rules and crossers for everyone.
//   RUSH:     light rules, new every day, random per device (date + install salt).
//   SHIFT:    rules the player chooses (ShiftRules), fresh values each run.
//   PRACTICE: random full rules each run.
export const RANKED_STAGE_AT = [0, 10, 20, 32, 48]; // rule stages (the Obsidian tier itself moved to 70 in 0.7; stages unchanged so Ranked runs stay the same)

export function stageForIndex(index: number): number {
  let s = 0;
  for (let i = 0; i < RANKED_STAGE_AT.length; i++) if (index >= RANKED_STAGE_AT[i]) s = i;
  return s;
}

function buildContext(rng: Rng, level: RuleLevel, stage: number): RuleContext {
  const currentDate = { d: rng.int(1, 28), m: rng.int(1, 12), y: rng.int(1981, 1986) };
  const light = level === "light";
  const bannedCount = light ? 1 : [2, 3, 3, 4, 5][stage] ?? 5;
  const embargoCount = light ? 1 : [2, 2, 2, 3, 3][stage] ?? 3;
  const watchCount = light ? 1 : stage >= 2 ? 2 : 1;
  const watchNames = rng.sample(LAST_NAMES, watchCount);
  // UV seal checks start at Silver in Ranked (the stage-2 rule change).
  const checks: RuleChecks = { idFormat: !light, age: !light, crate: !light, flags: !light, uv: !light && stage >= 2 };
  return {
    checks,
    level,
    stage,
    currentDate,
    idLen: rng.pick([8, 9]),
    maxWeight: rng.pick([4000, 5000, 6000]),
    banned: rng.sample(NATIONS, bannedCount),
    embargoed: rng.sample(CITIES, embargoCount),
    watchName: watchNames[0],
    watchNames,
    minAge: !light && stage >= 4 ? 21 : 18,
    oldestIssueYear: !light && stage >= 3 ? currentDate.y - rng.int(3, 5) : null,
  };
}

// The light rules are a subset of the same day's full rules, so the world is consistent.
function lightFrom(full: RuleContext): RuleContext {
  return {
    ...full,
    level: "light",
    stage: 0,
    banned: full.banned.slice(0, 1),
    embargoed: full.embargoed.slice(0, 1),
    watchName: full.watchNames[0],
    watchNames: full.watchNames.slice(0, 1),
    minAge: 18,
    oldestIssueYear: null,
    checks: { idFormat: false, age: false, crate: false, flags: false },
  };
}

// SHIFT: the player's own rule set, with fresh values (dates, names, nations) each run.
export function contextFromShift(rng: Rng, r: ShiftRules): RuleContext {
  const currentDate = { d: rng.int(1, 28), m: rng.int(1, 12), y: rng.int(1981, 1986) };
  const watchNames = rng.sample(LAST_NAMES, Math.max(0, Math.min(2, r.watch)));
  return {
    level: "full",
    stage: 0,
    currentDate,
    idLen: rng.pick([8, 9]),
    maxWeight: rng.pick([4000, 5000, 6000]),
    banned: rng.sample(NATIONS, Math.max(0, Math.min(5, r.denied))),
    embargoed: rng.sample(CITIES, Math.max(0, Math.min(3, r.embargo))),
    watchName: watchNames[0] ?? "",
    watchNames,
    minAge: 18,
    oldestIssueYear: r.issueDate ? currentDate.y - rng.int(3, 5) : null,
    checks: { idFormat: r.idFormat, age: r.age, crate: r.crate, flags: r.flags, uv: !!r.uv },
  };
}

// ---- Daily Rush curveballs ------------------------------------------------
// Two twists a day, the same for everyone. Each bends a usual rule.
const TWIST_POOL: TwistId[] = ["onlyAllow", "grace", "immunity", "watchFirst", "livestock", "sponsorAll", "validUntil", "inspectOrigin"];
const CLASHES: [TwistId, TwistId][] = [["grace", "validUntil"], ["grace", "onlyAllow"]];

export function pickTwists(rng: Rng, ctx: RuleContext, count = 2, force?: TwistId): RuleContext {
  let ids: TwistId[] = force ? [force] : [];
  for (let i = 0; i < 4; i++) rng.next(); // warm up: nearby dates give nearby seeds
  for (const t of rng.shuffle(TWIST_POOL)) {
    if (ids.includes(t)) continue;
    if (ids.length >= count) break;
    if (CLASHES.some(([a, b]) => (a === t && ids.includes(b)) || (b === t && ids.includes(a)))) continue;
    ids.push(t);
  }
  ids = ids.sort((a, b) => TWIST_POOL.indexOf(a) - TWIST_POOL.indexOf(b));
  const tw: Twists = { ids };
  const next: RuleContext = { ...ctx, twists: tw };
  for (const id of ids) {
    if (id === "onlyAllow") {
      tw.onlyAllow = rng.sample(NATIONS, 3);
      next.banned = NATIONS.filter((n) => !tw.onlyAllow!.includes(n));
    } else if (id === "grace") {
      tw.graceNation = rng.pick(NATIONS.filter((n) => !next.banned.includes(n)));
    } else if (id === "immunity") {
      tw.immunitySuspended = true;
    } else if (id === "watchFirst") {
      tw.watchFirst = rng.pick(FIRST_NAMES);
    } else if (id === "livestock") {
      tw.livestockBan = true;
    } else if (id === "sponsorAll") {
      tw.sponsorAll = true;
    } else if (id === "validUntil") {
      const c = ctx.currentDate;
      tw.validUntil = c.m === 12 ? { d: c.d, m: 1, y: c.y + 1 } : { d: c.d, m: c.m + 1, y: c.y };
    } else if (id === "inspectOrigin") {
      tw.inspectOrigin = rng.pick(CITIES.filter((x) => !ctx.embargoed.includes(x)));
    }
  }
  if (tw.immunitySuspended && !next.banned.length) next.banned = rng.sample(NATIONS, 1);
  return next;
}

function twistLines(tw?: Twists): { passport: string[]; cargo: string[]; quick: string[] } {
  const out = { passport: [] as string[], cargo: [] as string[], quick: [] as string[] };
  if (!tw) return out;
  if (tw.onlyAllow) { out.passport.push(`TODAY ONLY ${tw.onlyAllow.join(" / ")} MAY ENTER. ALL OTHERS DENIED.`); }
  if (tw.graceNation) { out.passport.push(`GRACE DAY · EXPIRED ${tw.graceNation} PASSPORTS ARE ACCEPTED.`); out.quick.push(`${tw.graceNation} EXPIRED = OK`); }
  if (tw.immunitySuspended) { out.passport.push("IMMUNITY SUSPENDED · DIPLOMATS FROM DENIED NATIONS: HOLD."); out.quick.push("DENIED DIPLOMATS: HOLD"); }
  if (tw.watchFirst) { out.passport.push(`DETAIN ANYONE WITH THE FIRST NAME ${tw.watchFirst}.`); out.quick.push(`FIRST NAME ${tw.watchFirst}: DETAIN`); }
  if (tw.sponsorAll) { out.passport.push("EVERY VISA NEEDS A SPONSOR TODAY, NOT JUST WORK VISAS."); out.quick.push("ALL VISAS NEED SPONSOR"); }
  if (tw.validUntil) { out.passport.push(`PASSPORTS MUST STILL BE VALID ON ${fmtDate(tw.validUntil)}.`); out.quick.push(`VALID TO ${fmtDate(tw.validUntil)}`); }
  if (tw.livestockBan) { out.cargo.push("ALL ANIMAL TRANSITS SUSPENDED TODAY · HOLD."); out.quick.push("ANIMALS: HOLD"); }
  if (tw.inspectOrigin) { out.cargo.push(`ALL CARGO FROM ${tw.inspectOrigin} · HOLD FOR INSPECTION.`); out.quick.push(`FROM ${tw.inspectOrigin}: HOLD`); }
  return out;
}

function buildBulletin(ctx: RuleContext): Bulletin {
  const c = ctx.checks;
  const passport = [`TODAY IS ${fmtDate(ctx.currentDate)}. NO EXPIRED DOCUMENTS.`];
  if (ctx.banned.length && !ctx.twists?.onlyAllow) passport.push(`DENIED ENTRY TODAY · ${ctx.banned.join(" / ")}: HOLD (paperwork, not a crime).`);
  if (ctx.watchNames.length) passport.push(`DETAIN WATCH-LIST · ${ctx.watchNames.join(" / ")}.`);
  if (c.idFormat) passport.push(`ID No. · ${ctx.idLen} CHARS, 2 LETTERS THEN DIGITS.`);
  if (c.age) passport.push(`MIN TRAVELLER AGE · ${ctx.minAge}.`);
  if (ctx.oldestIssueYear) passport.push(`NO DOCUMENTS ISSUED BEFORE ${ctx.oldestIssueYear}.`);
  if (c.flags) passport.push("COVER FLAG MUST MATCH THE NATION (SEE NATIONS).");
  if (c.uv) passport.push("UV SEAL CHECKS · GENUINE PASSPORTS SHOW THE MINISTRY SEAL UNDER THE UV LAMP. NO SEAL: DETAIN.");
  const cargo = [`MAX GROSS WEIGHT · ${ctx.maxWeight} KG.${c.crate ? ` MAX ${PER_CRATE_MAX} KG / CRATE.` : ""}`];
  if (ctx.embargoed.length) cargo.push(`EMBARGO · NO SHIPMENTS TO ${ctx.embargoed.join(" / ")}.`);
  const tl = twistLines(ctx.twists);
  passport.push(...tl.passport);
  cargo.push(...tl.cargo);
  return {
    dateLabel: fmtDate(ctx.currentDate),
    level: ctx.level,
    quick: {
      banned: ctx.banned,
      embargoed: ctx.embargoed,
      maxWeight: ctx.maxWeight,
      watch: ctx.watchNames.join(" / "),
      onlyAllow: ctx.twists?.onlyAllow,
      twists: tl.quick,
    },
    passport,
    cargo,
    policy: [
      "CLEAR valid travellers, cargo and transports.",
      "HOLD paperwork faults: expired, banned nation, overweight, embargoed, or anything marked NONE / MISSING / PENDING / EXPIRED.",
      "DETAIN crimes: watch-list names, contraband, escapees, and forged papers (cover doesn't match the nation, misspelled nation, SPECIMEN / COPY marks, no seal under the UV lamp).",
      "Diplomats with genuine papers: CLEAR. Never DETAIN for paperwork alone.",
      "BRIBERY is a crime: DETAIN anyone who tucks money in their papers.",
    ],
  };
}

// ---- documents -------------------------------------------------------------
type Built = {
  type: DocType;
  title: string;
  subtitle: string;
  hasPhoto: boolean;
  fields: DocField[];
  stamps: string[];
  severity: Severity;
  issueFieldKey: string | null;
  issueReason: string;
  nation?: string;
  coverNation?: string;
  coverName?: string;
  watermark?: string;
  diplomatic?: boolean;
  forged?: boolean; // no UV seal
};

function name(rng: Rng, avoid: string[] = [], avoidFirst?: string): string {
  let last = rng.pick(LAST_NAMES);
  let guard = 0;
  while (avoid.includes(last) && guard++ < 12) last = rng.pick(LAST_NAMES);
  let first = rng.pick(FIRST_NAMES);
  guard = 0;
  while (avoidFirst && first === avoidFirst && guard++ < 12) first = rng.pick(FIRST_NAMES);
  return `${last}, ${first}`;
}

// Innocent name for today: never on the watch-list, never today's watched first name.
function cleanName(rng: Rng, ctx: RuleContext): string {
  return name(rng, ctx.watchNames, ctx.twists?.watchFirst);
}

function bestFor(severity: Severity): "clear" | "hold" | "detain" {
  return severity === "clean" ? "clear" : severity === "paperwork" ? "hold" : "detain";
}

function allowedNation(rng: Rng, ctx: RuleContext): string {
  return rng.pick(NATIONS.filter((n) => !ctx.banned.includes(n)));
}

function otherNation(rng: Rng, n: string): string {
  return rng.pick(NATIONS.filter((x) => x !== n));
}

function cover(nation: string) {
  return { nation, coverNation: nation, coverName: NATION_STYLES[nation]?.state ?? nation };
}

type Tell = "cover" | "misspell" | "watermark" | "flag" | "idformat" | "uv";

// Forged papers always carry a visible tell. Light rules only use tells you
// can see on the document itself; full rules add the flag check and ID format.
function forge(
  rng: Rng,
  ctx: RuleContext,
  nation: string,
  idKey: string,
  label: string,
): { tell: Tell; field: string; reason: string; patch: Partial<Built>; nationValue: string; idValue?: string } {
  const tells: Tell[] = ["cover", "misspell", "watermark"];
  if (ctx.checks.flags) tells.push("flag");
  if (ctx.checks.idFormat) tells.push("idformat");
  if (ctx.checks.uv) tells.push("uv");
  const tell = rng.pick(tells);
  // Every forgery lacks the Ministry's UV seal, whatever its other tell.
  const base = { ...cover(nation), forged: true };
  if (tell === "uv") {
    return {
      tell, field: "nationality", nationValue: nation,
      reason: `Forged ${label}: it looks perfect, but there's no Ministry seal under the UV lamp. Detain.`,
      patch: base,
    };
  }
  if (tell === "cover") {
    const other = otherNation(rng, nation);
    return {
      tell, field: "nationality", nationValue: nation,
      reason: `Forged ${label}: the cover says ${NATION_STYLES[other].state} but the nation reads ${nation}. Detain.`,
      patch: { ...base, coverNation: other, coverName: NATION_STYLES[other].state },
    };
  }
  if (tell === "misspell") {
    const bad = misspell(nation, (n) => rng.int(0, n - 1));
    return {
      tell, field: "nationality", nationValue: bad,
      reason: `Forged ${label}: "${bad}" is a misspelling of ${nation}. Detain.`,
      patch: base,
    };
  }
  if (tell === "watermark") {
    const mark = rng.pick(["SPECIMEN", "COPY", "VOID"]);
    return {
      tell, field: "nationality", nationValue: nation,
      reason: `Forged ${label}: it's stamped "${mark}". Detain.`,
      patch: { ...base, watermark: mark },
    };
  }
  if (tell === "flag") {
    const other = otherNation(rng, nation);
    return {
      tell, field: "nationality", nationValue: nation,
      reason: `Forged ${label}: the cover shows the flag and colours of ${other}, not ${nation}. Detain.`,
      patch: { ...base, coverNation: other },
    };
  }
  const id = makeForgedId(rng, ctx.idLen);
  return {
    tell, field: idKey, nationValue: nation, idValue: id,
    reason: `Forged ${label}: number ${id} doesn't follow the 2 letters + digits format. Detain.`,
    patch: base,
  };
}

function genPassport(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  const cur = ctx.currentDate;
  let nationality = allowedNation(rng, ctx);
  let person = cleanName(rng, ctx);
  const minIssueY = ctx.oldestIssueYear ?? cur.y - 6;
  let issue = { d: rng.int(1, 28), m: rng.int(1, 12), y: rng.int(Math.max(minIssueY, cur.y - 6), cur.y - 1) };
  let expiry = { d: issue.d, m: issue.m, y: issue.y + rng.pick([8, 10]) };
  let dob = { d: rng.int(1, 28), m: rng.int(1, 12), y: rng.int(1935, cur.y - ctx.minAge - 1) };
  let passNo = makePassId(rng, ctx.idLen);
  let field: string | null = null;
  let reason = "All credentials valid. Cleared for entry.";
  let patch: Partial<Built> = {};
  let displayNation: string | null = null;

  const tw = ctx.twists;
  const curve = rng.chance(0.4); // how often a twist shows up on a case it could apply to
  if (tw?.graceNation && roll === "clean" && curve && !ctx.banned.includes(tw.graceNation)) {
    // Curveball: expired, but today's grace nation, so it's fine.
    nationality = tw.graceNation;
    expiry = { d: issue.d, m: issue.m, y: cur.y - rng.int(1, 2) };
    reason = `Expired, but ${nationality} has a grace day today. Clear.`;
  } else if (tw?.validUntil && roll === "paperwork" && curve) {
    // Curveball: still valid today, but not until the required date.
    const vu = tw.validUntil;
    // Somewhere after today but before the required date (vu is one month ahead).
    expiry = vu.d > 1 ? { d: rng.int(1, vu.d - 1), m: vu.m, y: vu.y } : { d: 28, m: cur.m, y: cur.y };
    field = "expiry"; reason = `Valid today, but it expires ${fmtDate(expiry)}; passports must be valid until ${fmtDate(vu)}.`;
  } else if (tw?.watchFirst && roll === "criminal" && curve) {
    person = `${rng.pick(LAST_NAMES)}, ${tw.watchFirst}`; field = "name"; reason = `First name ${tw.watchFirst} is on today's list. Detain.`;
  } else if (roll === "paperwork") {
    const kinds = ["expired"];
    if (ctx.banned.length) kinds.push("banned");
    if (ctx.checks.idFormat) kinds.push("idlen");
    if (ctx.checks.age) kinds.push("underage");
    if (ctx.oldestIssueYear) kinds.push("oldissue");
    const k = rng.pick(kinds);
    if (k === "expired") {
      if (tw?.graceNation && nationality === tw.graceNation) nationality = rng.pick(NATIONS.filter((n) => !ctx.banned.includes(n) && n !== tw.graceNation));
      expiry = { d: issue.d, m: issue.m, y: cur.y - rng.int(1, 3) }; field = "expiry"; reason = `Passport expired ${fmtDate(expiry)}; today is ${fmtDate(cur)}.`;
    }
    else if (k === "banned") { nationality = rng.pick(ctx.banned); field = "nationality"; reason = tw?.onlyAllow ? `Only ${tw.onlyAllow.join(", ")} may enter today.` : `Entry is banned for ${nationality} today.`; }
    else if (k === "idlen") { passNo = makePassId(rng, Math.max(5, ctx.idLen + rng.pick([-1, 1, 2]))); field = "id"; reason = `Passport No. must be ${ctx.idLen} characters; this one has ${passNo.length}.`; }
    else if (k === "underage") { const age = rng.int(8, ctx.minAge - 1); dob = { d: dob.d, m: dob.m, y: cur.y - age }; const realAge = dob.m > cur.m || (dob.m === cur.m && dob.d > cur.d) ? age - 1 : age; field = "dob"; reason = `Traveller is ${realAge}, under the minimum age of ${ctx.minAge}.`; }
    else { const y = (ctx.oldestIssueYear as number) - rng.int(1, 2); issue = { ...issue, y }; expiry = { ...expiry, y: y + 10 }; field = "issue"; reason = `Issued in ${y}; documents issued before ${ctx.oldestIssueYear} aren't accepted today.`; }
  } else if (roll === "criminal") {
    if (ctx.watchNames.length && (ctx.checks.forgery === false || rng.chance(0.4))) {
      person = `${rng.pick(ctx.watchNames)}, ${rng.pick(FIRST_NAMES)}`; field = "name"; reason = `${person.split(",")[0]} is on today's watch-list. Detain.`;
    } else {
      const f = forge(rng, ctx, nationality, "id", "passport");
      field = f.field; reason = f.reason; patch = f.patch;
      if (f.nationValue !== nationality) displayNation = f.nationValue;
      if (f.idValue) passNo = f.idValue;
    }
  }

  return {
    type: "passport", title: "PASSPORT", subtitle: nationality, hasPhoto: true,
    fields: [
      { key: "name", label: "NAME", value: person },
      { key: "nationality", label: "NATION", value: displayNation ?? nationality },
      { key: "dob", label: "DATE OF BIRTH", value: fmtDate(dob) },
      { key: "issue", label: "ISSUED", value: fmtDate(issue) },
      { key: "expiry", label: "EXPIRES", value: fmtDate(expiry) },
      { key: "id", label: "PASSPORT No.", value: passNo },
    ],
    stamps: rng.sample(["ENTRY · GREYGATE", "TRANSIT OK", "VISA 7", "PORT SEAL"], rng.int(1, 3)),
    severity: roll, issueFieldKey: field, issueReason: reason,
    ...cover(nationality), ...patch,
  };
}

function genManifest(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  let destination = rng.pick(CITIES.filter((c) => !ctx.embargoed.includes(c)));
  let origin = rng.pick(CITIES.filter((c) => c !== ctx.twists?.inspectOrigin));
  let contents = rng.pick(CARGO_CONTENTS);
  let weight = rng.int(5, Math.floor(ctx.maxWeight / 100)) * 100;
  let crates = Math.ceil(weight / PER_CRATE_MAX) + rng.int(0, 8);
  const cargoClass = rng.pick(CARGO_CLASSES);
  let seal = `SL-${rng.int(1000, 9999)}`;
  let permit = "OK";
  let field: string | null = null;
  let reason = "Manifest is in order. Cleared.";

  if (ctx.twists?.inspectOrigin && roll === "clean" && rng.chance(0.4)) {
    // Curveball: a perfect manifest, but from today's inspection district.
    origin = ctx.twists.inspectOrigin; roll = "paperwork"; field = "origin";
    reason = `Everything from ${origin} is held for inspection today.`;
  } else if (roll === "paperwork") {
    const kinds = ["overweight", "seal", "permit"];
    if (ctx.embargoed.length) kinds.push("embargo");
    if (ctx.checks.crate) kinds.push("percrate");
    const k = rng.pick(kinds);
    if (k === "overweight") { weight = ctx.maxWeight + rng.int(2, 20) * 100; crates = Math.ceil(weight / PER_CRATE_MAX) + rng.int(0, 6); field = "weight"; reason = `Gross weight ${weight} KG is over the ${ctx.maxWeight} KG limit.`; }
    else if (k === "embargo") { destination = rng.pick(ctx.embargoed); field = "destination"; reason = `${destination} is under embargo today.`; }
    else if (k === "seal") { seal = "NONE"; field = "seal"; reason = "No seal No. on the manifest."; }
    else if (k === "permit") { permit = "NONE"; field = "permit"; reason = "No transport permit for this cargo."; }
    else { crates = rng.int(1, 3); weight = crates * PER_CRATE_MAX + rng.int(1, 8) * 100; field = "crate"; reason = `${Math.round(weight / crates)} KG per crate is over the ${PER_CRATE_MAX} KG limit.`; }
  } else if (roll === "criminal") {
    contents = rng.pick(CONTRABAND); field = "contents"; reason = `Smuggling: "${contents}" is contraband. Detain.`;
  }

  return {
    type: "manifest", title: "CARGO MANIFEST", subtitle: destination, hasPhoto: false,
    fields: [
      { key: "shipper", label: "SHIPPER", value: rng.pick(SHIPPERS) },
      { key: "origin", label: "ORIGIN", value: origin },
      { key: "destination", label: "DESTINATION", value: destination },
      { key: "contents", label: "CONTENTS", value: contents },
      { key: "weight", label: "GROSS WT", value: `${weight} KG` },
      { key: "crate", label: "CRATES", value: `${crates}` },
      { key: "class", label: "CLASS", value: cargoClass },
      { key: "seal", label: "SEAL No.", value: seal },
      { key: "permit", label: "PERMIT", value: permit },
    ],
    stamps: rng.sample(["BONDED", "INSPECTED", "CUSTOMS 4", "PORT"], rng.int(1, 2)),
    severity: roll, issueFieldKey: field, issueReason: reason,
  };
}

/** The date, moved back to today if it falls after today (same random draws either way). */
function notAfter(date: { d: number; m: number; y: number }, cur: { d: number; m: number; y: number }) {
  if (date.y !== cur.y || date.m < cur.m || (date.m === cur.m && date.d <= cur.d)) return date;
  return { d: Math.min(date.d, cur.d), m: cur.m, y: cur.y };
}

function genVisa(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  const cur = ctx.currentDate;
  let nationality = allowedNation(rng, ctx);
  const issueY = Math.max(ctx.oldestIssueYear ?? 0, cur.y - rng.int(0, 2));
  let expiry = { d: rng.int(1, 28), m: rng.int(1, 12), y: cur.y + rng.pick([1, 2]) };
  let vtype = rng.pick(VISA_TYPES);
  const sponsorAll = !!ctx.twists?.sponsorAll;
  let sponsor = vtype === "WORK" || sponsorAll ? rng.pick(SPONSORS.filter((s) => s !== "NONE")) : rng.pick(SPONSORS);
  let visaNo = makePassId(rng, ctx.idLen);
  let field: string | null = null;
  let reason = "Visa is valid. Cleared.";
  let patch: Partial<Built> = {};
  let displayNation: string | null = null;

  if (roll === "paperwork") {
    const k = rng.pick(ctx.banned.length ? ["expired", "banned", "sponsor"] : ["expired", "sponsor"]);
    if (k === "expired") { expiry = { d: expiry.d, m: expiry.m, y: cur.y - rng.int(1, 2) }; field = "expiry"; reason = `Visa expired ${fmtDate(expiry)}.`; }
    else if (k === "banned") { nationality = rng.pick(ctx.banned); field = "nationality"; reason = `${nationality} is banned today.`; }
    else if (sponsorAll && vtype !== "WORK") { sponsor = "NONE"; field = "sponsor"; reason = `Every visa needs a sponsor today, even a ${vtype} visa.`; }
    else { vtype = "WORK"; sponsor = "NONE"; field = "sponsor"; reason = "A WORK visa needs a sponsor; it says NONE."; }
  } else if (roll === "criminal") {
    const f = forge(rng, ctx, nationality, "visaNo", "visa");
    field = f.field; reason = f.reason; patch = f.patch;
    if (f.nationValue !== nationality) displayNation = f.nationValue;
    if (f.idValue) visaNo = f.idValue;
  }

  return {
    type: "visa", title: "ENTRY VISA", subtitle: `${vtype} VISA`, hasPhoto: true,
    fields: [
      { key: "name", label: "NAME", value: cleanName(rng, ctx) },
      { key: "nationality", label: "NATION", value: displayNation ?? nationality },
      { key: "vtype", label: "VISA TYPE", value: vtype },
      { key: "sponsor", label: "SPONSOR", value: sponsor },
      { key: "issue", label: "ISSUED", value: fmtDate(notAfter({ d: rng.int(1, 28), m: rng.int(1, 12), y: issueY }, cur)) },
      { key: "expiry", label: "EXPIRES", value: fmtDate(expiry) },
      { key: "visaNo", label: "VISA No.", value: visaNo },
    ],
    stamps: rng.sample(["CONSULATE", "APPROVED", "STATE 2"], rng.int(1, 2)),
    severity: roll, issueFieldKey: field, issueReason: reason,
    ...cover(nationality), ...patch,
  };
}

function genMissing(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  // No passport. Paperwork (deny), or criminal: a photocopy marked as such.
  const criminal = roll === "criminal";
  const claims = rng.pick(NATIONS);
  return {
    type: "missing", title: "ENTRY SLIP", subtitle: "NO PASSPORT", hasPhoto: true,
    fields: [
      { key: "name", label: "NAME", value: cleanName(rng, ctx) },
      { key: "nationality", label: "CLAIMS", value: claims },
      { key: "document", label: "DOCUMENT", value: criminal ? "PHOTOCOPY" : "NONE" },
      { key: "reason", label: "STATED", value: rng.pick(["PASSPORT LOST", "STOLEN AT BORDER", "LEFT AT HOME"]) },
    ],
    stamps: ["UNVERIFIED"],
    severity: criminal ? "criminal" : "paperwork",
    issueFieldKey: "document",
    issueReason: criminal ? "A photocopied passport is a forgery. Detain." : "No passport. Hold.",
    watermark: criminal ? "COPY" : undefined,
  };
}

function genAnimal(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  let species = rng.pick(ANIMAL_SPECIES);
  let vaccination = "VALID";
  let permit = "OK";
  let quarantine = "CLEARED";
  let field: string | null = null;
  let reason = "Livestock papers are in order. Cleared.";

  if (ctx.twists?.livestockBan && roll === "clean") {
    // Curveball: perfect papers, but no animals cross today.
    roll = "paperwork"; field = "species"; reason = "Animal transits are suspended today, even with perfect papers. Hold.";
  } else if (roll === "paperwork") {
    const k = rng.pick(["vax", "permit", "quar"]);
    if (k === "vax") { vaccination = rng.pick(["EXPIRED", "NONE"]); field = "vaccination"; reason = `Vaccination ${vaccination}. Hold for quarantine.`; }
    else if (k === "permit") { permit = "NONE"; field = "permit"; reason = "No livestock transit permit."; }
    else { quarantine = "PENDING"; field = "quarantine"; reason = "Quarantine clearance is still PENDING."; }
  } else if (roll === "criminal") {
    species = rng.pick(ANIMAL_CONTRABAND); field = "species"; reason = `Wildlife smuggling: "${species}" is contraband. Detain.`;
  }

  return {
    type: "animal", title: "ANIMAL TRANSIT", subtitle: species, hasPhoto: false,
    fields: [
      { key: "species", label: "SPECIES", value: species },
      { key: "owner", label: "OWNER", value: cleanName(rng, ctx) },
      { key: "destination", label: "DESTINATION", value: rng.pick(CITIES) },
      { key: "vaccination", label: "VACCINE", value: vaccination },
      { key: "permit", label: "PERMIT", value: permit },
      { key: "quarantine", label: "QUARANTINE", value: quarantine },
    ],
    stamps: rng.sample(["VET", "LIVESTOCK BD"], rng.int(1, 2)),
    severity: roll, issueFieldKey: field, issueReason: reason,
  };
}

function genChild(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  let nationality = allowedNation(rng, ctx);
  let consent = "SIGNED";
  let guardian = cleanName(rng, ctx);
  let field: string | null = null;
  let reason = "The minor's papers are complete. Cleared.";

  if (roll === "paperwork") {
    const k = rng.pick(ctx.banned.length ? ["consent", "banned"] : ["consent"]);
    if (k === "consent") { consent = "MISSING"; field = "consent"; reason = "Guardian consent is MISSING."; }
    else { nationality = rng.pick(ctx.banned); field = "nationality"; reason = `${nationality} is banned today.`; }
  } else if (roll === "criminal" && !ctx.watchNames.length) {
    consent = "MISSING"; field = "consent"; reason = "Guardian consent is MISSING."; roll = "paperwork";
  } else if (roll === "criminal") {
    guardian = `${rng.pick(ctx.watchNames)}, ${rng.pick(FIRST_NAMES)}`; field = "guardian"; reason = `The guardian ${guardian.split(",")[0]} is on today's watch-list. Detain.`;
  }

  return {
    type: "child", title: "MINOR TRAVEL DOC", subtitle: "ACCOMPANIED MINOR", hasPhoto: true,
    fields: [
      { key: "child", label: "CHILD", value: cleanName(rng, ctx) },
      { key: "age", label: "AGE", value: `${rng.int(3, 15)}` },
      { key: "guardian", label: "GUARDIAN", value: guardian },
      { key: "nationality", label: "NATION", value: nationality },
      { key: "consent", label: "CONSENT", value: consent },
      { key: "docNo", label: "DOC No.", value: makePassId(rng, ctx.idLen) },
    ],
    stamps: ["FAMILY 3"],
    severity: roll, issueFieldKey: field, issueReason: reason,
    ...cover(nationality),
  };
}

function genDiplomat(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  // Usually genuine (CLEAR under immunity, even from a banned nation); a forged one is criminal.
  let severity: Severity = roll === "criminal" ? "criminal" : "clean";
  let nation = rng.pick(NATIONS);
  let credentialNo = makePassId(rng, ctx.idLen);
  let field: string | null = null;
  let reason = "Genuine diplomatic passport. Immunity applies: clear, don't detain.";
  if (ctx.twists?.immunitySuspended && severity === "clean" && ctx.banned.length) {
    if (rng.chance(0.5)) {
      // Curveball: a genuine diplomat, but from a denied nation, on the day immunity is suspended.
      nation = rng.pick(ctx.banned); severity = "paperwork"; field = "nationality";
      reason = `Immunity is suspended today for denied nations like ${nation}. Hold.`;
    } else {
      nation = rng.pick(NATIONS.filter((n) => !ctx.banned.includes(n)));
    }
  }
  let patch: Partial<Built> = {};
  let displayNation: string | null = null;
  if (severity === "criminal") {
    const f = forge(rng, ctx, nation, "credentialNo", "diplomatic passport");
    field = f.field; reason = f.reason; patch = f.patch;
    if (f.nationValue !== nation) displayNation = f.nationValue;
    if (f.idValue) credentialNo = f.idValue;
  }
  return {
    type: "diplomat", title: "DIPLOMATIC PASSPORT", subtitle: rng.pick(RANKS), hasPhoto: true,
    fields: [
      { key: "name", label: "NAME", value: cleanName(rng, ctx) },
      { key: "rank", label: "RANK", value: rng.pick(RANKS) },
      { key: "nationality", label: "MISSION", value: displayNation ?? nation },
      { key: "immunity", label: "IMMUNITY", value: "GRANTED" },
      { key: "credentialNo", label: "CREDENTIAL", value: credentialNo },
      { key: "expiry", label: "VALID TO", value: fmtDate({ d: rng.int(1, 28), m: rng.int(1, 12), y: ctx.currentDate.y + 2 }) },
    ],
    stamps: ["MIN. FOREIGN", "SEAL OF STATE"],
    severity, issueFieldKey: field, issueReason: reason,
    ...cover(nation), diplomatic: true, ...patch,
  };
}

function genPrisoner(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  let status = "IN CUSTODY";
  let warrant = `W-${rng.int(1000, 9999)}`;
  let field: string | null = null;
  let reason = "Prisoner transport authorised. Cleared through.";
  if (roll === "paperwork") { warrant = "EXPIRED"; field = "warrant"; reason = "Transport warrant EXPIRED. Hold the convoy."; }
  else if (roll === "criminal") { status = "ESCAPEE"; field = "status"; reason = "The prisoner is a flagged escapee. Detain."; }

  return {
    type: "prisoner", title: "PRISONER TRANSPORT", subtitle: rng.pick(CRIMES), hasPhoto: true,
    fields: [
      { key: "prisoner", label: "PRISONER", value: cleanName(rng, ctx) },
      { key: "crime", label: "CRIME", value: rng.pick(CRIMES) },
      { key: "escort", label: "ESCORT", value: `OFF. ${rng.pick(LAST_NAMES)}` },
      { key: "warrant", label: "WARRANT", value: warrant },
      { key: "destination", label: "TO", value: `${rng.pick(CITIES)} PRISON` },
      { key: "status", label: "STATUS", value: status },
    ],
    stamps: ["STATE PRISON", "ARMED ESCORT"],
    severity: roll, issueFieldKey: field, issueReason: reason,
  };
}

// ---- 0.7: the Second Month's papers (only the career draws these) ---------------
const EMPLOYERS = ["KESTRIAN RAIL", "GREYGATE HAUL", "LANTERN QUAY MILLS", "SALT DOCKS CO-OP", "KESTGRAD GENERAL", "OLD MARKET BAKERS", "NORTH YARD STEEL", "CANAL 9 PRINTWORKS"];
const TRADES = ["WELDER", "NURSE", "DOCKHAND", "BAKER", "TEACHER", "CLERK", "ENGINEER", "SEAMSTRESS"];
const VACCINES = ["TYPHUS", "CHOLERA", "YELLOW FEVER"];
const DOCTORS = ["DR. ANDRASI", "DR. WEISS", "DR. ORLOVA", "DR. BENEDEK", "DR. LAZAR", "DR. MOLNAR"];
export const POUCH_LIMIT_KG = 30;

function later(rng: Rng, cur: { d: number; m: number; y: number }) {
  return { d: rng.int(1, 28), m: rng.int(1, 12), y: cur.y + rng.int(1, 3) };
}
function lapsed(rng: Rng, cur: { d: number; m: number; y: number }) {
  return { d: rng.int(1, 28), m: rng.int(1, 12), y: cur.y - rng.int(1, 2) };
}

function genWorkPermit(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  const cur = ctx.currentDate;
  let nationality = allowedNation(rng, ctx);
  let holder = cleanName(rng, ctx);
  let employer = rng.pick(EMPLOYERS);
  let expiry = later(rng, cur);
  let field: string | null = null;
  let reason = "Work permit is valid and names an employer. Cleared.";
  if (roll === "criminal" && !ctx.watchNames.length) roll = "paperwork";
  if (roll === "paperwork") {
    const kinds = ["employer", "expired"];
    if (ctx.banned.length) kinds.push("banned");
    const k = rng.pick(kinds);
    if (k === "employer") { employer = "NONE"; field = "employer"; reason = "A work permit must name an EMPLOYER; this one says NONE."; }
    else if (k === "expired") { expiry = lapsed(rng, cur); field = "expiry"; reason = `Work permit expired ${fmtDate(expiry)}.`; }
    else { nationality = rng.pick(ctx.banned); field = "nationality"; reason = `${nationality} is denied today, permit or not.`; }
  } else if (roll === "criminal") {
    holder = `${rng.pick(ctx.watchNames)}, ${rng.pick(FIRST_NAMES)}`; field = "holder";
    reason = `${holder.split(",")[0]} is on today's watch-list. Detain.`;
  }
  return {
    type: "workpermit", title: "WORK PERMIT", subtitle: rng.pick(TRADES), hasPhoto: true,
    fields: [
      { key: "holder", label: "HOLDER", value: holder },
      { key: "nationality", label: "NATION", value: nationality },
      { key: "employer", label: "EMPLOYER", value: employer },
      { key: "expiry", label: "VALID TO", value: fmtDate(expiry) },
      { key: "permitNo", label: "PERMIT No.", value: makePassId(rng, ctx.idLen) },
    ],
    stamps: rng.sample(["LABOUR OFFICE", "APPROVED"], rng.int(1, 2)),
    severity: roll, issueFieldKey: field, issueReason: reason,
  };
}

function genMedical(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  const cur = ctx.currentDate;
  const nationality = allowedNation(rng, ctx);
  let status = "VALID";
  let quarantine = "NO";
  let expiry = later(rng, cur);
  let watermark: string | undefined;
  let field: string | null = null;
  let reason = "Vaccinated, no quarantine, certificate in date. Cleared.";
  if (roll === "paperwork") {
    const k = rng.pick(["vax", "quarantine", "expired"]);
    if (k === "vax") { status = rng.pick(["NONE", "PENDING"]); field = "status"; reason = `Vaccination ${status}. Hold until it's done.`; }
    else if (k === "quarantine") { quarantine = "YES"; field = "quarantine"; reason = "The certificate says QUARANTINE: YES. Hold."; }
    else { expiry = lapsed(rng, cur); field = "expiry"; reason = `Medical certificate expired ${fmtDate(expiry)}.`; }
  } else if (roll === "criminal") {
    watermark = rng.pick(["COPY", "SPECIMEN"]); field = null;
    reason = `It's stamped "${watermark}": a forged certificate. Detain.`;
  }
  return {
    type: "medical", title: "MEDICAL CERTIFICATE", subtitle: rng.pick(VACCINES), hasPhoto: true,
    fields: [
      { key: "holder", label: "HOLDER", value: cleanName(rng, ctx) },
      { key: "nationality", label: "NATION", value: nationality },
      { key: "status", label: "VACCINATION", value: status },
      { key: "quarantine", label: "QUARANTINE", value: quarantine },
      { key: "expiry", label: "VALID TO", value: fmtDate(expiry) },
      { key: "doctor", label: "DOCTOR", value: rng.pick(DOCTORS) },
    ],
    stamps: rng.sample(["HEALTH SERVICE", "EXAMINED"], rng.int(1, 2)),
    severity: roll, issueFieldKey: field, issueReason: reason, watermark,
  };
}

function genPouch(rng: Rng, ctx: RuleContext, roll: Severity): Built {
  const embassy = allowedNation(rng, ctx);
  let courier = cleanName(rng, ctx);
  let seal = "INTACT";
  let weight = rng.int(3, POUCH_LIMIT_KG - 1); // under the limit, as the memo says
  let field: string | null = null;
  let reason = "A sealed pouch with its seal intact. Never opened. Cleared.";
  if (roll === "criminal" && !ctx.watchNames.length) roll = "paperwork";
  if (roll === "paperwork") {
    if (rng.chance(0.5)) { seal = "BROKEN"; field = "seal"; reason = "The pouch's seal is BROKEN. Hold it for the embassy."; }
    else { weight = POUCH_LIMIT_KG + rng.int(2, 25); field = "weight"; reason = `${weight} KG is over the ${POUCH_LIMIT_KG} KG pouch limit.`; }
  } else if (roll === "criminal") {
    courier = `${rng.pick(ctx.watchNames)}, ${rng.pick(FIRST_NAMES)}`; field = "courier";
    reason = `The courier, ${courier.split(",")[0]}, is on today's watch-list. Detain.`;
  }
  return {
    type: "pouch", title: "DIPLOMATIC POUCH", subtitle: `EMBASSY OF ${embassy}`, hasPhoto: false,
    fields: [
      { key: "courier", label: "COURIER", value: courier },
      { key: "embassy", label: "EMBASSY", value: embassy },
      { key: "seal", label: "SEAL", value: seal },
      { key: "weight", label: "WEIGHT", value: `${weight} KG` },
      { key: "contents", label: "CONTENTS", value: "DO NOT OPEN" },
    ],
    stamps: ["DIPLOMATIC BAG"],
    severity: roll, issueFieldKey: field, issueReason: reason,
  };
}

const BUILDERS: Record<DocType, (rng: Rng, ctx: RuleContext, roll: Severity) => Built> = {
  passport: genPassport,
  manifest: genManifest,
  visa: genVisa,
  missing: genMissing,
  animal: genAnimal,
  child: genChild,
  diplomat: genDiplomat,
  prisoner: genPrisoner,
  workpermit: genWorkPermit,
  medical: genMedical,
  pouch: genPouch,
};

// Light rules lean on passports and cargo; full rules use the whole mix.
const TYPE_POOL_FULL: DocType[] = [
  "passport", "passport", "passport",
  "manifest", "manifest", "manifest",
  "visa", "visa", "animal", "animal",
  "missing", "child", "diplomat", "prisoner",
];
const TYPE_POOL_LIGHT: DocType[] = [
  "passport", "passport", "passport", "passport",
  "manifest", "manifest", "manifest",
  "visa", "diplomat", "animal", "missing",
];

// Weekend events and the career can change the mix of documents and how
// often papers are faulty. Without a tune the draws are exactly as before.
interface Tune {
  pool?: DocType[];
  clean?: number; // share of clean cases (default 0.4)
  fault?: number; // clean + paperwork share (default 0.75); the rest are crimes
}

function rollSeverity(rng: Rng, t?: Tune): Severity {
  const r = rng.next();
  if (r < (t?.clean ?? 0.4)) return "clean";
  if (r < (t?.fault ?? 0.75)) return "paperwork";
  return "criminal";
}

function toCase(b: Built, photoSeed: number, index: number): GameCase {
  // 0.4: passport-type documents carry a microprint line and the holder's print
  // class. Worked out from the document, so
  // no random numbers are drawn and the rest of the run is unchanged.
  const passportType = !!b.coverNation;
  const print = passportType ? printFor(photoSeed) : undefined;
  const fields = print ? [...b.fields, { key: "print", label: "PRINT CLASS", value: print }] : b.fields;
  return {
    id: `c${index}`,
    type: b.type,
    title: b.title,
    subtitle: b.subtitle,
    hasPhoto: b.hasPhoto,
    photoSeed,
    fields,
    stamps: b.stamps,
    severity: b.severity,
    hasIssue: b.severity !== "clean",
    issueFieldKey: b.issueFieldKey,
    issueReason: b.issueReason,
    bestDecision: bestFor(b.severity),
    ruleVersion: 0,
    nation: b.nation,
    coverNation: b.coverNation,
    coverName: b.coverName,
    watermark: b.watermark,
    diplomatic: b.diplomatic,
    uvSeal: b.coverNation ? !b.forged : undefined,
    nervous: crosserNervous(b.severity, photoSeed),
    micro: passportType ? (b.forged ? forgedMicro(b.coverName ?? "", photoSeed) : genuineMicro(b.coverName ?? "")) : undefined,
    microOk: passportType ? !b.forged : undefined,
    print,
  };
}

function genCase(rng: Rng, ctx: RuleContext, index: number, tune?: Tune): GameCase {
  const type = rng.pick(tune?.pool ?? (ctx.level === "light" ? TYPE_POOL_LIGHT : TYPE_POOL_FULL));
  let roll = rollSeverity(rng, tune);
  if (type === "missing" && roll === "clean") roll = "paperwork"; // never clean
  const b = BUILDERS[type](rng, ctx, roll);
  const photoSeed = rng.int(0, 9999);
  return toCase(b, photoSeed, index);
}

// Booth window: some crossers fidget. Criminals usually do, honest people
// sometimes do too, so it's a hint, not an answer. Uses the photo seed, so it
// costs no randomness and is the same for everyone in shared runs.
export function crosserNervous(severity: Severity, photoSeed: number): boolean {
  const roll = (Math.imul(photoSeed + 1, 2654435761) >>> 0) % 100;
  if (severity === "criminal") return roll < 65;
  if (severity === "paperwork") return roll < 35;
  return roll < 15;
}

// ---- special crossers --------------------------------------------------------
// WANTED: a face on a poster in the booth; that crosser travels under a false
// name with otherwise good papers. Bribe: faulty papers with money tucked in
// (bribery is a crime: DETAIN). The Forger: near-perfect papers with one
// impossible date. They come from their own random stream, placed over the
// normal crossers, so every other crosser in a shared run stays the same.
export const WANTED_CRIMES = ["ARMED ROBBERY", "ARSON", "SMUGGLING RING", "FRAUD", "PRISON BREAK", "SABOTAGE", "BLACKMAIL", "TRAIN ROBBERY"];
const BRIBE_AMOUNTS = [50, 100, 150, 200, 300, 500];

export interface SpecialPlan {
  wantedAt: number | null;
  bribesAt: number[];
  forgerAt: number[];
  impostorsAt: number[];
}

// ---- 0.7: the Ferryman's smuggling ring (the Second Month) -------------------------
// Ring manifests look clean but carry the ring's RIVER MARK stamp: DETAIN. On
// the last day of the Second Month the Ferryman crosses in person, and his
// face is on the WANTED poster.
export const FERRYMAN_SEED = 134;
export const RIVER_MARK = "RIVER MARK";

function makeRingManifest(rng: Rng, ctx: RuleContext, index: number): GameCase {
  const b = genManifest(rng, ctx, "clean");
  const c = toCase({ ...b, stamps: [...b.stamps, RIVER_MARK] }, rng.int(0, 9999), index);
  c.severity = "criminal";
  c.hasIssue = true;
  c.bestDecision = "detain";
  c.issueFieldKey = null;
  c.issueReason = `Clean papers, but the ${RIVER_MARK} stamp: a manifest of the Ferryman's ring. Detain.`;
  c.special = "ring";
  c.nervous = true;
  return c;
}

function makeFerryman(rng: Rng, ctx: RuleContext, index: number): { c: GameCase; wanted: Wanted } {
  const b = genPassport(rng, ctx, "clean");
  const alias = b.fields.find((f) => f.key === "name")?.value ?? "";
  const c = specialCase(b, FERRYMAN_SEED, index, "ferryman", `The Ferryman himself, the face on the poster, travelling as ${alias}. Detain.`, "name");
  c.nervous = true;
  return { c, wanted: { seed: FERRYMAN_SEED, crime: "THE FERRYMAN", alias } };
}

// ---- 0.7: regulars at the window ----------------------------------------------
// Can this regular cross today under these rules? (Denied nation, watch-list,
// a first-name watch or an only-these-nations day keep them at home.)
function regularCanCross(r: Regular, ctx: RuleContext): boolean {
  if (ctx.banned.includes(r.nation)) return false;
  if (ctx.watchNames.includes(r.last)) return false;
  const tw = ctx.twists;
  if (tw?.watchFirst === r.first) return false;
  if (tw?.onlyAllow && !tw.onlyAllow.includes(r.nation)) return false;
  // Never send a regular to the window under the day's minimum age.
  if (ctx.checks.age) {
    const cur = ctx.currentDate;
    const age = cur.y - r.dob.y - (r.dob.m > cur.m || (r.dob.m === cur.m && r.dob.d > cur.d) ? 1 : 0);
    if (age < ctx.minAge) return false;
  }
  return true;
}

function makeRegular(rng: Rng, ctx: RuleContext, index: number, r: Regular, dayKey: string): GameCase {
  const cur = ctx.currentDate;
  const { index: beatIndex, beat } = regularBeat(r, dayKey);
  const minIssueY = Math.max(ctx.oldestIssueYear ?? 0, cur.y - 6);
  let issue = { d: rng.int(1, 28), m: rng.int(1, 12), y: rng.int(minIssueY, cur.y - 1) };
  let expiry = { d: issue.d, m: issue.m, y: issue.y + 10 };
  const passNo = makePassId(rng, ctx.idLen);
  const stamps = rng.sample(["ENTRY · GREYGATE", "TRANSIT OK", "VISA 7", "PORT SEAL"], rng.int(1, 3));
  // A lapsed passport is still fine on a grace day for their nation: the papers stay lapsed
  // (so the note still matches), but the right call is CLEAR.
  const lapsed = beat.fault === "expired";
  const graced = lapsed && ctx.twists?.graceNation === r.nation;
  const expired = lapsed && !graced;
  if (lapsed) {
    expiry = { d: rng.int(1, 28), m: rng.int(1, 12), y: cur.y - 1 };
    issue = { d: expiry.d, m: expiry.m, y: expiry.y - 10 };
  }
  const b: Built = {
    type: "passport", title: "PASSPORT", subtitle: r.nation, hasPhoto: true,
    fields: [
      { key: "name", label: "NAME", value: `${r.last}, ${r.first}` },
      { key: "nationality", label: "NATION", value: r.nation },
      { key: "dob", label: "DATE OF BIRTH", value: fmtDate(r.dob) },
      { key: "issue", label: "ISSUED", value: fmtDate(issue) },
      { key: "expiry", label: "EXPIRES", value: fmtDate(expiry) },
      { key: "id", label: "PASSPORT No.", value: passNo },
    ],
    stamps,
    severity: expired ? "paperwork" : "clean",
    issueFieldKey: expired ? "expiry" : null,
    issueReason: expired ? `Passport expired ${fmtDate(expiry)}; today is ${fmtDate(cur)}.`
      : graced ? `Expired, but ${r.nation} has a grace day today. Clear.`
      : "All credentials valid. Cleared for entry.",
    ...cover(r.nation),
  };
  const c = toCase(b, r.face, index);
  c.regular = { id: r.id, beat: beatIndex, name: regularName(r), note: beat.note };
  return c;
}

function freeIndex(rng: Rng, lo: number, hi: number, used: Set<number>): number | null {
  if (hi < lo) return null;
  for (let tries = 0; tries < 30; tries++) {
    const i = rng.int(lo, hi);
    if (!used.has(i)) {
      used.add(i);
      return i;
    }
  }
  return null;
}

export function planSpecials(
  rng: Rng,
  config: ModeConfig,
  opts: {
    event?: WeekendEventId | null;
    career?: { bribes: number; wanted: boolean; forgers: number; impostors: number };
    shiftOn?: boolean;
    showdown?: boolean;
  },
): SpecialPlan {
  const used = new Set<number>([0]); // the first crosser is always an ordinary one
  const plan: SpecialPlan = { wantedAt: null, bribesAt: [], forgerAt: [], impostorsAt: [] };
  const n = config.cases;
  const add = (lo: number, hi: number) => freeIndex(rng, lo, Math.min(hi, n - 1), used);
  const impostors = (count: number, lo: number, hi: number) => {
    for (let k = 0; k < count; k++) {
      const i = add(lo, hi);
      if (i !== null) plan.impostorsAt.push(i);
    }
  };
  if (opts.showdown) {
    // The Forger's Last Job: he comes three times, with friends.
    for (const i of [4, 9, n - 1]) {
      used.add(i);
      plan.forgerAt.push(i);
    }
    impostors(2, 1, n - 2);
    for (let k = 0; k < 2; k++) {
      const i = add(1, n - 2);
      if (i !== null) plan.bribesAt.push(i);
    }
  } else if (opts.career) {
    const c = opts.career;
    if (c.forgers > 0) {
      const f = add(Math.ceil(n * 0.5), n - 1);
      if (f !== null) plan.forgerAt.push(f);
    }
    if (c.wanted) plan.wantedAt = add(1, n - 1);
    impostors(c.impostors, 1, n - 1);
    for (let k = 0; k < c.bribes; k++) {
      const i = add(1, n - 1);
      if (i !== null) plan.bribesAt.push(i);
    }
  } else if (config.clock) {
    // Rush and Daily Rush: one poster early on, two bribes, The Forger later.
    plan.wantedAt = add(6, 14);
    const bribes = opts.event === "smugglers" ? 5 : 2;
    for (let k = 0; k < bribes; k++) {
      const i = add(3, 34);
      if (i !== null) plan.bribesAt.push(i);
    }
    const spots: [number, number][] = opts.event === "forger" ? [[8, 12], [20, 26], [34, 40]] : [[16, 26]];
    for (const [lo, hi] of spots) {
      const i = add(lo, hi);
      if (i !== null) plan.forgerAt.push(i);
    }
    impostors(2, 4, 36);
  } else if (config.ranked) {
    plan.wantedAt = add(5, 12);
    for (let k = 0; k < 2; k++) {
      const i = add(3, 40);
      if (i !== null) plan.bribesAt.push(i);
    }
    const f = add(20, 34);
    if (f !== null) plan.forgerAt.push(f);
    impostors(2, 4, 40);
  } else if (opts.shiftOn !== false) {
    // Shift and Practice: now and then.
    if (rng.chance(0.6)) plan.wantedAt = add(1, n - 1);
    if (rng.chance(0.6)) {
      const i = add(1, n - 1);
      if (i !== null) plan.bribesAt.push(i);
    }
    if (rng.chance(0.4)) {
      const i = add(Math.ceil(n * 0.6), n - 1);
      if (i !== null) plan.forgerAt.push(i);
    }
    if (rng.chance(0.5)) impostors(1, 1, n - 1);
  }
  plan.impostorsAt.sort((a, b) => a - b);
  plan.bribesAt.sort((a, b) => a - b);
  plan.forgerAt.sort((a, b) => a - b);
  return plan;
}

function specialCase(b: Built, photoSeed: number, index: number, special: Special, reason: string, field: string | null): GameCase {
  const c = toCase(b, photoSeed, index);
  c.severity = "criminal";
  c.hasIssue = true;
  c.bestDecision = "detain";
  c.issueFieldKey = field;
  c.issueReason = reason;
  c.special = special;
  return c;
}

function makeWanted(rng: Rng, ctx: RuleContext, index: number, others: GameCase[]): { c: GameCase; wanted: Wanted } {
  const b = genPassport(rng, ctx, "clean");
  const taken = new Set(others.flatMap((o) => [lookKey(o.photoSeed), lookKey(o.faceSeed ?? o.photoSeed)]));
  let seed = rng.int(0, 9999);
  for (let tries = 0; tries < 60 && (seed === FORGER_SEED || taken.has(lookKey(seed))); tries++) seed = rng.int(0, 9999);
  const alias = b.fields.find((f) => f.key === "name")?.value ?? "";
  const crime = rng.pick(WANTED_CRIMES);
  const c = specialCase(b, seed, index, "wanted", `The face on the WANTED poster (${crime}), travelling as ${alias}. Detain.`, "name");
  c.nervous = true;
  return { c, wanted: { seed, crime, alias } };
}

function makeBribe(rng: Rng, ctx: RuleContext, index: number): GameCase {
  const pool: DocType[] = ["passport", "passport", "visa", "manifest"];
  const type = rng.pick(pool);
  const b = BUILDERS[type](rng, ctx, "paperwork");
  const amount = rng.pick(BRIBE_AMOUNTS);
  b.fields = [...b.fields, { key: "bribe", label: "TUCKED INSIDE", value: `ENVELOPE · ${amount} KR` }];
  const photoSeed = rng.int(0, 9999);
  const c = specialCase(
    b,
    photoSeed,
    index,
    "bribe",
    `A bribe of ${amount} KR is tucked in the papers to hide a fault (${b.issueReason.replace(/\.$/, "")}). Bribery is a crime: detain.`,
    "bribe",
  );
  c.bribe = `${amount} KR`;
  c.nervous = true;
  return c;
}

// An impostor: a genuine passport, but the photo is someone else. The face at
// the window must differ from the photo in at least two things a quick look
// catches (one of them the hair or hat, glasses or a moustache).
export function impostorFaceOk(photo: number, face: number): boolean {
  if (face === FORGER_SEED || face === FORGER_UNMASKED_SEED || lookKey(face) === lookKey(photo)) return false;
  const d = visibleDiff(photo, face);
  return d.count >= 2 && d.strong;
}

function makeImpostor(rng: Rng, ctx: RuleContext, index: number): GameCase {
  const b = genPassport(rng, ctx, "clean");
  const photoSeed = rng.int(0, 9999);
  let face = rng.int(0, 9999);
  for (let tries = 0; tries < 80 && !impostorFaceOk(photoSeed, face); tries++) face = rng.int(0, 9999);
  const c = specialCase(
    b,
    photoSeed,
    index,
    "impostor",
    "The photo on this passport isn't the person at the window: they're travelling on someone else's papers. Detain.",
    "name",
  );
  c.faceSeed = face;
  c.nervous = true;
  return c;
}

// ---- 0.4: crossers only the tools catch -------------------------------------------
// A face for a tool crosser that nobody could take for the WANTED poster.
function toolFace(rng: Rng, avoid: Set<string>): number {
  let seed = rng.int(0, 9999);
  for (let tries = 0; tries < 60 && (seed === FORGER_SEED || avoid.has(lookKey(seed))); tries++) seed = rng.int(0, 9999);
  return seed;
}

// A good forgery: even the UV seal is right, but the microprint has a slip. DETAIN.
function makeMicroForgery(rng: Rng, ctx: RuleContext, index: number, avoid: Set<string>): GameCase {
  const b = genPassport(rng, ctx, "clean");
  const seed = toolFace(rng, avoid);
  const c = toCase(b, seed, index);
  c.micro = forgedMicro(c.coverName ?? "", seed);
  c.microOk = false;
  c.severity = "criminal";
  c.hasIssue = true;
  c.bestDecision = "detain";
  c.issueFieldKey = "micro";
  c.issueReason = `A good forgery: even the UV seal is there, but under the lens the microprint reads "${c.micro}". Genuine papers read "${genuineMicro(c.coverName ?? "")}". Detain.`;
  c.special = "micro";
  return c;
}

// Someone who looks like the photo, but the ink pad says otherwise. DETAIN.
function makePrintMismatch(rng: Rng, ctx: RuleContext, index: number, avoid: Set<string>): GameCase {
  const b = genPassport(rng, ctx, "clean");
  const c = toCase(b, toolFace(rng, avoid), index);
  const papers = c.print ?? printFor(c.photoSeed);
  c.printTaken = otherPrint(papers, (n) => rng.int(0, n - 1));
  c.severity = "criminal";
  c.hasIssue = true;
  c.bestDecision = "detain";
  c.issueFieldKey = "print";
  c.issueReason = `A look-alike: the ink pad takes ${c.printTaken}, but the papers say ${papers}. These are someone else's papers. Detain.`;
  c.special = "prints";
  c.nervous = true;
  return c;
}

// Dates that can't exist: The Forger's one slip.
const IMPOSSIBLE: { d: number; m: number }[] = [
  { d: 31, m: 4 }, { d: 31, m: 6 }, { d: 31, m: 9 }, { d: 31, m: 11 }, { d: 30, m: 2 }, { d: 31, m: 2 },
];

function makeForger(rng: Rng, ctx: RuleContext, index: number): GameCase {
  const b = genPassport(rng, ctx, "clean");
  const cur = ctx.currentDate;
  const set = (key: string, v: string) => {
    b.fields = b.fields.map((f) => (f.key === key ? { ...f, value: v } : f));
  };
  const tell = rng.pick(["future", "badIssue", "badExpiry"] as const);
  let field = "issue";
  let detail: string;
  if (tell === "future") {
    const issue = cur.m < 12 ? { d: rng.int(1, 28), m: cur.m + 1, y: cur.y } : { d: rng.int(1, 28), m: 1, y: cur.y + 1 };
    set("issue", fmtDate(issue));
    set("expiry", fmtDate({ ...issue, y: issue.y + 10 }));
    detail = `it was issued ${fmtDate(issue)}, after today's date (${fmtDate(cur)})`;
  } else {
    const bad = rng.pick(IMPOSSIBLE);
    if (tell === "badIssue") {
      const v = fmtDate({ d: bad.d, m: bad.m, y: cur.y - rng.int(1, 4) });
      set("issue", v);
      // A clean passport can be expired on a grace day; his never looks expired.
      set("expiry", fmtDate({ d: rng.int(1, 28), m: rng.int(1, 12), y: cur.y + rng.int(2, 7) }));
      detail = `the issue date ${v} doesn't exist`;
    } else {
      field = "expiry";
      const v = fmtDate({ d: bad.d, m: bad.m, y: cur.y + rng.int(2, 6) });
      set("expiry", v);
      detail = `the expiry date ${v} doesn't exist`;
    }
  }
  b.forged = true;
  const c = specialCase(b, FORGER_SEED, index, "forger", `The Forger! Near-perfect papers, but ${detail}. Detain.`, field);
  c.uvSeal = false;
  c.nervous = false; // a professional
  c.stamps = ["ENTRY · GREYGATE", "TRANSIT OK"];
  return c;
}

export const SHOWDOWN_MEMO = [
  "THE FORGER'S LAST JOB.",
  "He's in your queue three times tonight, in three different sets of papers, and he's brought friends: impostors and a couple of envelopes. Catch all three Forgers. Three mistakes and he walks.",
];

// ---- weekend events (Daily Rush, Saturdays and Sundays) ----------------------
export const WEEKEND_EVENTS: Record<WeekendEventId, { name: string; blurb: string; icon: string }> = {
  festival: {
    name: "FESTIVAL WEEKEND",
    blurb: "Lantern Festival crowds: 100 seconds on the clock, mostly travellers, and the queue grows fast.",
    icon: "party-popper",
  },
  smugglers: {
    name: "SMUGGLERS' MOON",
    blurb: "A dark night on the river: more contraband and forgeries, and five bribes in the line.",
    icon: "weather-night",
  },
  summit: {
    name: "DIPLOMATIC SUMMIT",
    blurb: "Delegations for the summit: diplomats everywhere, and immunity is suspended for denied nations.",
    icon: "account-tie",
  },
  forger: {
    name: "THE FORGER'S WEEKEND",
    blurb: "The Forger has been seen in the city. He'll try your booth three times.",
    icon: "incognito",
  },
};
const EVENT_ORDER: WeekendEventId[] = ["festival", "smugglers", "summit", "forger"];

/** The weekend event for a day key (Saturday and Sunday share one), or null on weekdays. */
export function weekendEvent(dayKey: string): WeekendEventId | null {
  const [y, m, d] = dayKey.split("-").map(Number);
  if (!y || !m || !d) return null;
  const t = Date.UTC(y, m - 1, d);
  const dow = new Date(t).getUTCDay();
  if (dow !== 0 && dow !== 6) return null;
  const saturday = dow === 6 ? t : t - 86400000;
  const week = Math.floor((saturday / 86400000 + 3) / 7); // weeks since the epoch, Monday-based
  return EVENT_ORDER[((week % 4) + 4) % 4];
}

const EVENT_TUNE: Partial<Record<WeekendEventId, Tune>> = {
  festival: {
    pool: ["passport", "passport", "passport", "passport", "passport", "visa", "visa", "visa", "manifest", "diplomat", "animal"],
    clean: 0.55,
    fault: 0.85,
  },
  smugglers: {
    pool: ["manifest", "manifest", "manifest", "manifest", "passport", "passport", "passport", "animal", "animal", "visa", "missing"],
    clean: 0.3,
    fault: 0.55,
  },
  summit: {
    pool: ["diplomat", "diplomat", "diplomat", "diplomat", "passport", "passport", "passport", "visa", "visa", "manifest", "manifest"],
  },
};

// ---- runs ------------------------------------------------------------------
// Rules: from the date only (same everywhere). Crossers: from the date in Daily
// Rush (same crossers for everyone), random otherwise.
export function rulesSeed(dayKey: string): number {
  return (seedFromDate(dayKey) ^ 0x9e3779b9) >>> 0;
}

export function dailyRules(dayKey: string, level: RuleLevel): RuleContext {
  const full = buildContext(makeRng(rulesSeed(dayKey)), "full", 0);
  return level === "light" ? lightFrom(full) : full;
}

export interface RunOptions {
  salt?: number; // per-install random number: makes Rush's daily rules unique to this device
  shift?: ShiftRules; // the player's Shift rules
  careerDay?: number; // 1-30
  kit?: Kit; // the player's tools (Rush, Shift, Practice); shared runs issue the full kit
  seed?: number; // tests only: fix a run that is normally random
}

// A career day's rules: the same values for everyone, only what has been taught so far.
function careerContext(rng: Rng, day: number): RuleContext {
  const cd = careerDay(day);
  // The First Month runs on consecutive days (1 to 30 March 1984), so day 2 is
  // the day after day 1. buildContext still draws its own random date, which
  // keeps the random stream (and so every other rule) the same as before.
  const base = { ...buildContext(rng, "full", 0), currentDate: careerDate(day) };
  const watchNames = base.watchNames.length >= cd.watch ? base.watchNames.slice(0, cd.watch) : rng.sample(LAST_NAMES, cd.watch);
  return {
    ...base,
    banned: rng.sample(NATIONS, cd.denied),
    embargoed: rng.sample(CITIES, cd.embargo),
    watchNames,
    watchName: watchNames[0] ?? "",
    minAge: 18,
    oldestIssueYear: cd.issueDate ? base.currentDate.y - rng.int(3, 5) : null,
    checks: { idFormat: cd.idFormat, age: cd.age, crate: cd.crate, flags: cd.flags, uv: cd.uv, forgery: cd.forgery },
  };
}

export function generateRun(mode: Mode, dayKey: string, opts: RunOptions = {}): Run {
  const base = MODES[mode];
  const sr = opts.shift;
  const cd = mode === "career" ? careerDay(opts.careerDay ?? 1) : null;
  const event = mode === "daily" ? weekendEvent(dayKey) : null;
  let config: ModeConfig = base;
  if (mode === "shift" && sr) config = { ...base, cases: sr.cases, time: sr.timer, timed: sr.timer > 0, desc: `${sr.cases} CASES · YOUR RULES` };
  if (cd) config = { ...base, cases: cd.cases, time: cd.timer, timed: cd.timer > 0, label: `DAY ${careerMonth(cd.day).day} · ${cd.title}`, desc: `${careerMonth(cd.day).name} · DAY ${careerMonth(cd.day).day}` };
  if (event === "festival") config = { ...config, clock: 100, desc: "FESTIVAL WEEKEND · 100 SECONDS" };
  const randomSeed = () => (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  const showdown = mode === "showdown";
  const caseSeed = opts.seed !== undefined
    ? opts.seed >>> 0
    : config.daily
    ? seedFromDate(dayKey)
    : cd
      ? seedFromDate(`career-${cd.day}`)
      : showdown
        ? seedFromDate("forger-last-job")
        : randomSeed();
  const rng = makeRng(caseSeed);

  let ruleRng: Rng;
  let ctx: RuleContext;
  let tune: Tune | undefined = event ? EVENT_TUNE[event] : undefined;
  if (mode === "ranked" || mode === "daily") {
    // Shared by everyone today.
    ruleRng = makeRng(rulesSeed(dayKey));
    const fullBase = buildContext(ruleRng, "full", 0);
    ctx = config.rules === "light" ? lightFrom(fullBase) : fullBase;
    // Daily Rush: today's two curveballs (own rule stream, so Ranked isn't affected).
    if (mode === "daily") ctx = pickTwists(makeRng((rulesSeed(dayKey) ^ 0x51f15eed) >>> 0), ctx, 2, event === "summit" ? "immunity" : undefined);
  } else if (mode === "rush") {
    // New every day, but this device's own.
    ruleRng = makeRng((rulesSeed(dayKey) ^ Math.imul((opts.salt ?? 0) | 0, 2654435761)) >>> 0);
    ctx = lightFrom(buildContext(ruleRng, "full", 0));
    // 0.7: the weekly Ministry directive, one curveball for the whole week (own stream).
    ctx = pickTwists(makeRng((rulesSeed(dayKey) ^ 0xd17ec7 ^ Math.imul((opts.salt ?? 0) | 0, 40503)) >>> 0), ctx, 1, weeklyDirective(dayKey));
  } else if (mode === "shift" && sr) {
    ruleRng = makeRng(randomSeed());
    ctx = contextFromShift(ruleRng, sr);
  } else if (cd) {
    ruleRng = makeRng((caseSeed ^ 0x9e3779b9) >>> 0);
    ctx = careerContext(ruleRng, cd.day);
    if (cd.twists) ctx = pickTwists(ruleRng, ctx);
    tune = { pool: cd.types, ...(cd.crime ? {} : { clean: 0.5, fault: 1 }) };
  } else if (showdown) {
    // The same Last Job for everyone: Iron-level rules plus the UV lamp.
    ruleRng = makeRng((caseSeed ^ 0x9e3779b9) >>> 0);
    ctx = buildContext(ruleRng, "full", 1);
    ctx = { ...ctx, checks: { ...ctx.checks, uv: true } };
  } else {
    ruleRng = makeRng(randomSeed());
    ctx = buildContext(ruleRng, "full", 0);
    ctx = { ...ctx, checks: { ...ctx.checks, uv: true } }; // Practice teaches the UV lamp
  }
  const bulletins: Bulletin[] = [buildBulletin(ctx)];

  // Ranked: the rules change every 8–14 crossers, and always when you reach a
  // new tier, which also adds rules. The schedule comes from the day's rule seed.
  // Career days from 25 change once, halfway through.
  const changeAt = new Set<number>();
  if (config.ranked) {
    let at = ruleRng.int(8, 14);
    while (at < config.cases) {
      changeAt.add(at);
      at += ruleRng.int(8, 14);
    }
    RANKED_STAGE_AT.slice(1).forEach((i) => changeAt.add(i));
  }
  if (cd?.change) changeAt.add(Math.floor(config.cases / 2));
  const changePoints = [...changeAt].sort((a, b) => a - b);
  const ctxAt = new Map<number, RuleContext>();
  for (const at of changePoints) {
    if (cd) {
      let next = careerContext(ruleRng, cd.day);
      if (cd.twists) next = pickTwists(ruleRng, next);
      ctxAt.set(at, next);
    } else ctxAt.set(at, buildContext(ruleRng, "full", stageForIndex(at)));
  }

  let version = 0;
  const cases: GameCase[] = [];
  const ctxFor: RuleContext[] = [];
  for (let i = 0; i < config.cases; i++) {
    const next = ctxAt.get(i);
    if (next) {
      ctx = next;
      version += 1;
      bulletins.push(buildBulletin(ctx));
    }
    const c = genCase(rng, ctx, i, tune);
    c.ruleVersion = version;
    cases.push(c);
    ctxFor.push(ctx);
  }

  // Special crossers, from their own stream.
  const srng = makeRng((caseSeed ^ 0x5bec1a1) >>> 0);
  const plan = planSpecials(srng, config, {
    event,
    career: cd ? { bribes: cd.bribes, wanted: cd.wanted, forgers: cd.forgers, impostors: cd.impostors } : undefined,
    shiftOn: mode === "shift" ? sr?.specials !== false : true,
    showdown: mode === "showdown",
  });
  const place = (i: number, c: GameCase) => {
    c.ruleVersion = cases[i].ruleVersion;
    cases[i] = c;
  };
  let wanted: Wanted | undefined;
  for (const i of plan.forgerAt) place(i, makeForger(srng, ctxFor[i], i));
  for (const i of plan.bribesAt) place(i, makeBribe(srng, ctxFor[i], i));
  for (const i of plan.impostorsAt) place(i, makeImpostor(srng, ctxFor[i], i));
  if (plan.wantedAt !== null) {
    const i = plan.wantedAt;
    const w = makeWanted(srng, ctxFor[i], i, cases.filter((_, k) => k !== i));
    place(i, w.c);
    wanted = w.wanted;
  }
  // 0.4: crossers only the tools catch, from a third stream (so the special
  // crossers above land exactly where they did before).
  const shared = config.daily || config.ranked || !!cd || showdown;
  // The First Month hands out tools on the day it teaches them (the gentle start).
  const kit: Kit = cd ? { lens: careerTools(cd.day).lens, prints: careerTools(cd.day).prints } : shared ? FULL_KIT : opts.kit ?? FULL_KIT;
  const trng = makeRng((caseSeed ^ 0x700150) >>> 0);
  const counts = toolCounts(
    {
      kit,
      cases: config.cases,
      kind: showdown ? "showdown" : cd ? "career" : config.ranked ? "ranked" : config.clock ? "clock" : "casual",
      careerDay: cd?.day,
      specialsOn: mode === "shift" ? sr?.specials !== false : true,
    },
    () => trng.next(),
  );
  const taken = new Set<number>([0, ...plan.forgerAt, ...plan.bribesAt, ...plan.impostorsAt, ...(plan.wantedAt !== null ? [plan.wantedAt] : [])]);
  const spot = () => freeIndex(trng, 2, config.cases - 1, taken);
  const microAt: number[] = [];
  const printsAt: number[] = [];
  for (let k = 0; k < counts.micro; k++) {
    const i = spot();
    if (i !== null) microAt.push(i);
  }
  for (let k = 0; k < counts.prints; k++) {
    const i = spot();
    if (i !== null) printsAt.push(i);
  }
  // Only document types the player has been taught today (the First Month).
  const passports = !tune?.pool || tune.pool.includes("passport");
  const avoid = new Set<string>(wanted ? [lookKey(wanted.seed)] : []);
  if (!passports) {
    microAt.length = 0;
    printsAt.length = 0;
  }
  for (const i of microAt) place(i, makeMicroForgery(trng, ctxFor[i], i, avoid));
  for (const i of printsAt) place(i, makePrintMismatch(trng, ctxFor[i], i, avoid));

  // 0.7: the Second Month's ring manifests and the Ferryman, from a fifth stream.
  if (cd && (cd.ring > 0 || cd.ferryman)) {
    const frng = makeRng((caseSeed ^ 0xfe229a) >>> 0);
    for (const i of [...microAt, ...printsAt]) taken.add(i);
    for (let k = 0; k < cd.ring; k++) {
      const i = freeIndex(frng, 1, config.cases - 1, taken);
      if (i !== null) place(i, makeRingManifest(frng, ctxFor[i], i));
    }
    if (cd.ferryman) {
      const i = freeIndex(frng, Math.ceil(config.cases * 0.6), config.cases - 1, taken);
      if (i !== null) {
        const f = makeFerryman(frng, ctxFor[i], i);
        place(i, f.c);
        wanted = f.wanted;
      }
    }
  }

  // 0.7: regulars at the window, from a fourth stream (everything above stays put).
  // Not in Ranked, the First Month or the Last Job; Shift only with specials on.
  const regularsOn = !cd && !showdown && !config.ranked && (mode !== "shift" || sr?.specials !== false) && passports;
  if (regularsOn) {
    const rrng = makeRng((caseSeed ^ 0x5e6a1a) >>> 0);
    const want = mode === "rush" || mode === "daily" ? 2 : 1;
    for (const i of [...microAt, ...printsAt]) taken.add(i);
    const pool = rrng.sample(REGULARS, REGULARS.length);
    let placed = 0;
    for (const r of pool) {
      if (placed >= want) break;
      if (lookKey(r.face) === (wanted ? lookKey(wanted.seed) : "")) continue;
      // Early in the run, where every player reaches.
      const i = freeIndex(rrng, 2, Math.min(config.cases - 1, 24), taken);
      if (i === null) break;
      if (!regularCanCross(r, ctxFor[i])) { taken.delete(i); continue; }
      place(i, makeRegular(rrng, ctxFor[i], i, r, dayKey));
      placed++;
    }
  }

  const extra: string[] = [];
  if (wanted && !cd?.ferryman) extra.push("WANTED: DETAIN the face on the poster in your booth, whatever name the papers give.");
  if (microAt.length) extra.push(`MICROPRINT: check it with the LENS. Genuine papers read "<STATE> · ${MICRO_WORD}". DETAIN a slip.`);
  if (printsAt.length) extra.push("PRINTS: use the INK PAD. If their print doesn't match the PRINT CLASS on the papers, DETAIN.");
  if (plan.impostorsAt.length) extra.push("IMPOSTORS: the photo must be the face at the window. DETAIN anyone on someone else's passport.");
  if (plan.forgerAt.length) extra.push("THE FORGER is at large: near-perfect papers, but one date is always impossible. DETAIN.");
  if (cd && cd.ring > 0) extra.push(`THE RIVER MARK: any manifest stamped ${RIVER_MARK} belongs to the Ferryman's ring. DETAIN, however clean the papers.`);
  if (cd?.ferryman) extra.push("THE FERRYMAN crosses today. His face is on the poster in your booth. DETAIN him, whatever his papers say.");
  if (event) extra.unshift(`WEEKEND EVENT · ${WEEKEND_EVENTS[event].name}: ${WEEKEND_EVENTS[event].blurb}`);
  if (mode === "rush") {
    const dv = weeklyDirectiveInfo(dayKey);
    extra.unshift(`MINISTRY DIRECTIVE, THIS WEEK · ${dv.title}: ${dv.text}`);
  }
  // The First Month's standing rules cover only what it has taught so far.
  const standing = cd ? careerPolicy(cd.day) : null;
  const withExtra = bulletins.map((bl) => {
    const policy = standing ?? bl.policy;
    return extra.length || standing ? { ...bl, policy: [...extra, ...policy] } : bl;
  });

  return {
    mode,
    seed: caseSeed,
    ctx,
    bulletin: withExtra[0],
    bulletins: withExtra,
    cases,
    config,
    wanted,
    event: event ?? undefined,
    careerDay: cd?.day,
    memo: cd?.memo ?? (showdown ? SHOWDOWN_MEMO : undefined),
    kit,
  };
}

export function trainingCases(): { bulletin: Bulletin; cases: GameCase[] } {
  const ctx: RuleContext = {
    level: "light",
    stage: 0,
    currentDate: { d: 14, m: 6, y: 1984 },
    idLen: 8,
    maxWeight: 5000,
    banned: ["ZALOVIA"],
    embargoed: ["GREYGATE"],
    watchName: "VOLKOV",
    watchNames: ["VOLKOV"],
    minAge: 18,
    oldestIssueYear: null,
    checks: { idFormat: false, age: false, crate: false, flags: false, uv: false },
  };
  const bulletin = buildBulletin(ctx);
  const mk = (over: Partial<GameCase> & { fields: DocField[]; severity: Severity; issueReason: string; issueFieldKey: string | null }): GameCase => ({
    id: over.id ?? "t", type: "passport", title: "PASSPORT", subtitle: "KORVENIA", hasPhoto: true, photoSeed: 12,
    stamps: ["ENTRY · GREYGATE"], hasIssue: over.severity !== "clean", bestDecision: bestFor(over.severity), ruleVersion: 0, ...over,
  });
  const cases: GameCase[] = [
    mk({
      id: "t0", subtitle: "KORVENIA", severity: "clean", issueFieldKey: null, ...cover("KORVENIA"),
      issueReason: "All credentials valid. Cleared for entry.",
      fields: [
        { key: "name", label: "NAME", value: "KOVAC, MAREK" },
        { key: "nationality", label: "NATION", value: "KORVENIA" },
        { key: "dob", label: "DATE OF BIRTH", value: "03.09.1950" },
        { key: "issue", label: "ISSUED", value: "10.01.1980" },
        { key: "expiry", label: "EXPIRES", value: "10.01.1990" },
        { key: "id", label: "PASSPORT No.", value: "KR482017" },
      ],
    }),
    mk({
      id: "t1", subtitle: "ZALOVIA", severity: "paperwork", issueFieldKey: "nationality", ...cover("ZALOVIA"),
      issueReason: "Entry denied: ZALOVIA is banned today. Paperwork faults get HOLD.",
      fields: [
        { key: "name", label: "NAME", value: "RADIC, ELENA" },
        { key: "nationality", label: "NATION", value: "ZALOVIA" },
        { key: "dob", label: "DATE OF BIRTH", value: "22.11.1958" },
        { key: "issue", label: "ISSUED", value: "05.03.1979" },
        { key: "expiry", label: "EXPIRES", value: "05.03.1989" },
        { key: "id", label: "PASSPORT No.", value: "ZL339122" },
      ],
    }),
    mk({
      id: "t2", subtitle: "DRAVOST", severity: "criminal", issueFieldKey: "name", ...cover("DRAVOST"),
      issueReason: "VOLKOV is on the watch-list. DETAIN crimes for the most points (HOLD still counts, for less).",
      fields: [
        { key: "name", label: "NAME", value: "VOLKOV, BORIS" },
        { key: "nationality", label: "NATION", value: "DRAVOST" },
        { key: "dob", label: "DATE OF BIRTH", value: "11.07.1949" },
        { key: "issue", label: "ISSUED", value: "02.02.1981" },
        { key: "expiry", label: "EXPIRES", value: "02.02.1991" },
        { key: "id", label: "PASSPORT No.", value: "DR771230" },
      ],
    }),
  ];
  return { bulletin, cases };
}
