// "The First Month": 30 fixed shifts that teach the job one rule at a time.
// 0.7: "The Second Month" (days 31-60) adds work permits, medical certificates,
// diplomatic pouches and the Ferryman's smuggling ring.
// Every day is the same for everyone (seeded from the day number), and each
// opens with a short memo from the Ministry. Stars: 1 at 70% correct,
// 2 at 85%, 3 for a shift with no mistakes. One star opens the next day.
import type { DocType } from "./types";

export const CAREER_LENGTH = 60;
/** Days in one month of the career (the First Month is days 1-30, the Second 31-60). */
export const MONTH_LENGTH = 30;

export interface CareerDay {
  day: number;
  title: string;
  cases: number;
  timer: number; // seconds per case, 0 = untimed
  types: DocType[]; // the document mix
  denied: number;
  watch: number;
  embargo: number;
  forgery: boolean;
  idFormat: boolean;
  age: boolean;
  flags: boolean;
  uv: boolean;
  crate: boolean;
  issueDate: boolean;
  change: boolean; // the rules change halfway through the shift
  twists: boolean; // two curveballs, like Daily Rush
  bribes: number;
  wanted: boolean;
  impostors: number; // crossers on someone else's passport (from day 12)
  forgers: number;
  crime: boolean; // criminal cases can appear (watch-list, contraband...)
  ring: number; // 0.7: manifests with the Ferryman's RIVER MARK
  ferryman: boolean; // 0.7: the Ferryman crosses in person (the last day)
  memo: string[]; // first line is the headline
}

// What each day adds. Everything learned stays for the rest of the month.
type Step = Partial<Omit<CareerDay, "day" | "memo" | "types">> & { add?: DocType[]; memo: string[] };

const STEPS: Step[] = [
  /* 1 */ { title: "FIRST DAY", cases: 6, memo: ["WELCOME TO BOOTH 7, INSPECTOR.", "Today: passports only. Check today's date against EXPIRES. Valid: CLEAR. Expired: HOLD. Take your time; there's no clock yet."] },
  /* 2 */ { title: "DENIED NATIONS", denied: 1, memo: ["ONE NATION IS DENIED TODAY.", "Its citizens get HOLD, however good their papers. The denied nation is in the rule book (the book button below the papers)."] },
  /* 3 */ { title: "THE WATCH-LIST", watch: 1, crime: true, memo: ["YOUR FIRST CRIMINALS.", "Anyone whose surname is on the watch-list is DETAINED, not held. Paperwork faults: HOLD. Crimes: DETAIN."] },
  /* 4 */ { title: "CARGO", add: ["manifest", "manifest"], memo: ["THE PORT SENDS ITS MANIFESTS.", "Check the gross weight against the limit, and that SEAL No. and PERMIT aren't NONE. Contraband in CONTENTS is a crime: DETAIN."] },
  /* 5 */ { title: "EMBARGO", embargo: 1, cases: 8, memo: ["NO SHIPMENTS TO THE EMBARGOED DISTRICT.", "Cargo bound for it gets HOLD. Tip: the SCALE reads a manifest's weight for you."] },
  /* 6 */ { title: "FORGERIES", forgery: true, memo: ["FORGED PAPERS ARE CROSSING.", "A forgery always slips somewhere: a cover from another state, a misspelled nation, or SPECIMEN / COPY / VOID across the page. Forgeries are crimes: DETAIN.",] },
  /* 7 */ { title: "VISAS", add: ["visa", "visa"], timer: 30, memo: ["THE CONSULATE IS OPEN.", "Visas expire too, and a WORK visa needs a SPONSOR. From today the Ministry times each crosser: 30 seconds."] },
  /* 8 */ { title: "THE ENVELOPE", bribes: 1, memo: ["SOMEONE WILL TRY TO PAY YOU.", "An envelope of money tucked in the papers is a bribe, and bribery is a crime. DETAIN them, whatever else the papers say. Refusing earns a bonus."] },
  /* 9 */ { title: "LIVESTOCK", add: ["animal"], memo: ["ANIMALS AT THE GATE.", "Vaccine, permit and quarantine must all be in order. Protected species are smuggling: DETAIN."] },
  /* 10 */ { title: "THE FORGER", forgers: 1, memo: ["A WARNING FROM THE MINISTRY.", "A master forger calls himself THE FORGER: fedora, dark glasses. His papers are near-perfect. Check every date: one is always impossible."] },
  /* 11 */ { title: "NO PASSPORT", add: ["missing"], cases: 10, memo: ["TRAVELLERS WITHOUT PASSPORTS.", "An entry slip with no passport: HOLD. A PHOTOCOPY of a passport is a forgery: DETAIN."] },
  /* 12 */ { title: "FACES", wanted: true, impostors: 1, memo: ["LOOK AT THE FACES.", "A WANTED poster is up in your booth: the wanted crosser travels under a false name, so the face is all you have. And check every photo against the person at the window. Someone else's passport is identity fraud. DETAIN both.", "NEW TOOL, THE LENS: it reads the microprint along the bottom of a passport. Genuine papers read \"<STATE> · AUTHENTIC DOCUMENT\". Any slip is a forgery: DETAIN."] },
  /* 13 */ { title: "NUMBER FORMAT", idFormat: true, memo: ["PASSPORT NUMBERS HAVE A FORMAT.", "Two letters, then digits, and exactly the length in the rule book. Wrong length: HOLD. Digits first or letters inside: forged, DETAIN."] },
  /* 14 */ { title: "DIPLOMATS", add: ["diplomat"], memo: ["DIPLOMATIC PASSPORTS: BLACK AND GOLD.", "Diplomats have immunity: CLEAR them, even from a denied nation. A forged diplomatic passport is still a crime."] },
  /* 15 */ { title: "TIGHTER BORDERS", denied: 2, embargo: 2, timer: 25, memo: ["THE BORDERS TIGHTEN.", "Two denied nations and two embargoed districts from today. 25 seconds per crosser."] },
  /* 16 */ { title: "MINIMUM AGE", age: true, memo: ["TRAVELLERS MUST BE OF AGE.", "Work out the age from DATE OF BIRTH and today's date. Under the minimum: HOLD."] },
  /* 17 */ { title: "MINORS", add: ["child"], memo: ["CHILDREN TRAVELLING WITH A GUARDIAN.", "They need signed CONSENT. A guardian on the watch-list: DETAIN."] },
  /* 18 */ { title: "PRISONERS", add: ["prisoner"], memo: ["PRISON CONVOYS PASS THROUGH.", "A valid warrant: CLEAR. An expired warrant: HOLD. An ESCAPEE: DETAIN.", "NEW TOOL, THE INK PAD: tap PRINTS and compare the print it takes with PRINT CLASS on the papers. A different pattern means someone else's papers: DETAIN."] },
  /* 19 */ { title: "THE UV LAMP", uv: true, memo: ["YOU HAVE A UV LAMP.", "Every genuine passport, visa and diplomatic passport shows the Ministry seal under UV. Some forgeries look perfect: only the missing seal gives them away."] },
  /* 20 */ { title: "HE'S BACK", forgers: 1, bribes: 2, cases: 12, memo: ["THE FORGER HAS RETURNED.", "Reports say he's crossing again today, and the smugglers are getting generous. Stay sharp."] },
  /* 21 */ { title: "CRATES", crate: true, memo: ["A WEIGHT LIMIT PER CRATE.", "Divide the gross weight by the crates. Over the limit per crate: HOLD."] },
  /* 22 */ { title: "COVER FLAGS", flags: true, memo: ["CHECK THE FLAG ON THE COVER.", "It must be the flag of the nation inside. The NATIONS sheet in the rule book shows every flag."] },
  /* 23 */ { title: "OLD DOCUMENTS", issueDate: true, memo: ["OLD PAPERS ARE NO LONGER ACCEPTED.", "Anything issued before the year in the rule book: HOLD."] },
  /* 24 */ { title: "HIGH ALERT", denied: 3, watch: 2, timer: 20, memo: ["HIGH ALERT AT THE BORDER.", "Three denied nations, two watch-list names. 20 seconds per crosser."] },
  /* 25 */ { title: "NEW ORDERS", change: true, memo: ["ORDERS MAY CHANGE MID-SHIFT.", "When the regulations update, the booth warns you. Open the rule book and read it again before stamping."] },
  /* 26 */ { title: "CURVEBALLS", twists: true, memo: ["SPECIAL ORDERS TODAY.", "Two curveballs bend the usual rules, like Daily Rush. They're highlighted in the rule book."] },
  /* 27 */ { title: "BUSY DAY", cases: 16, timer: 18, memo: ["A HOLIDAY CROWD.", "Sixteen crossers, eighteen seconds each. Don't let the line rattle you."] },
  /* 28 */ { title: "LOCKDOWN", denied: 4, embargo: 3, memo: ["NEAR-LOCKDOWN.", "Four denied nations, three embargoed districts. Few will get through today."] },
  /* 29 */ { title: "DOUBLE SHIFT", cases: 18, timer: 16, bribes: 3, memo: ["THE NIGHT INSPECTOR IS SICK.", "You're covering a double shift. Eighteen crossers, sixteen seconds each."] },
  /* 30 */ { title: "FINAL INSPECTION", cases: 20, timer: 15, forgers: 1, memo: ["YOUR FINAL INSPECTION.", "Everything you've learned, twenty crossers, fifteen seconds each, and The Forger will try one last time. Pass, and you're a full Inspector."] },
  // ---- The Second Month: April 1984 ----
  /* 31 */ { title: "A NEW MONTH", cases: 12, timer: 20, memo: ["PROMOTED TO INSPECTOR.", "A new month at Booth 7. Everything you learned still applies, and the Ministry has new papers for you this month."] },
  /* 32 */ { title: "WORK PERMITS", add: ["workpermit", "workpermit"], memo: ["WORK PERMITS.", "Anyone crossing to work carries a WORK PERMIT. It must name an EMPLOYER and be valid today. EMPLOYER: NONE, or out of date: HOLD. A holder on the watch-list: DETAIN."] },
  /* 33 */ { title: "THE RIVER MARK", ring: 1, memo: ["A SMUGGLING RING ON THE RIVER.", "The Ferryman's ring moves goods by boat and lorry. Their manifests carry a small RIVER MARK stamp. However clean the papers look: DETAIN. Each one you stop gives up a page of his ledger."] },
  /* 34 */ { title: "SHIFT WORK", cases: 14, memo: ["THE FACTORIES ARE HIRING.", "Permits again today. Check the employer, check the date."] },
  /* 35 */ { title: "LEDGER PAGES", ring: 1, bribes: 1, memo: ["THE RING IS BUSY.", "Another RIVER MARK manifest is expected, and someone may try to pay their way. Both: DETAIN."] },
  /* 36 */ { title: "MEDICAL CERTIFICATES", add: ["medical", "medical"], memo: ["AN OUTBREAK BEYOND THE BORDER.", "Some travellers carry a MEDICAL CERTIFICATE. VACCINATION must be VALID (NONE or PENDING: HOLD), QUARANTINE must be NO (YES: HOLD), and it must be in date. A certificate stamped COPY or SPECIMEN is forged: DETAIN."] },
  /* 37 */ { title: "A LONG QUEUE", cases: 14, timer: 18, memo: ["THE QUEUE IS OUT THE DOOR.", "Fourteen crossers, eighteen seconds each."] },
  /* 38 */ { title: "DIPLOMATIC POUCHES", add: ["pouch"], memo: ["SEALED DIPLOMATIC POUCHES.", "Never open a pouch. Seal INTACT and under 30 KG: CLEAR. Seal BROKEN or over 30 KG: HOLD for the embassy. A courier on the watch-list: DETAIN."] },
  /* 39 */ { title: "FOUR BORDERS SHUT", denied: 4, memo: ["FOUR NATIONS ARE STILL DENIED.", "Permits and certificates don't change that: a denied nation is HOLD."] },
  /* 40 */ { title: "TWO OLD FRIENDS", ring: 1, forgers: 1, memo: ["THE FORGER IS BACK, AND THE RIVER IS BUSY.", "The Forger's impossible date, and a RIVER MARK manifest, on the same shift."] },
  /* 41 */ { title: "NIGHT CROSSING", cases: 14, timer: 17, memo: ["THE NIGHT CROSSING.", "Fewer lights, the same rules. Take your time with the stamps."] },
  /* 42 */ { title: "FACES AGAIN", wanted: true, impostors: 2, memo: ["CHECK EVERY FACE.", "A WANTED poster is up, and two people are travelling on someone else's papers."] },
  /* 43 */ { title: "SPECIAL ORDERS", twists: true, memo: ["SPECIAL ORDERS.", "Two curveballs today. Read them in the rule book before you start."] },
  /* 44 */ { title: "CHANGING ORDERS", change: true, memo: ["ORDERS MAY CHANGE MID-SHIFT.", "When the booth warns you, open the rule book again."] },
  /* 45 */ { title: "ANOTHER PAGE", ring: 1, memo: ["THE LEDGER GROWS.", "The ring's manifests are getting harder to spot. Look at every stamp."] },
  /* 46 */ { title: "FASTER", timer: 14, memo: ["FOURTEEN SECONDS.", "The Ministry wants the line moving. Fourteen seconds per crosser from today."] },
  /* 47 */ { title: "ENVELOPES", bribes: 3, memo: ["MONEY ON THE COUNTER.", "Three people will try to pay you today. Bribery is a crime: DETAIN."] },
  /* 48 */ { title: "THREE NAMES", watch: 3, memo: ["THREE NAMES ON THE WATCH-LIST.", "Permits, certificates and pouch couriers all carry a name. Check every one."] },
  /* 49 */ { title: "FULL HOUSE", cases: 18, memo: ["A FULL HOUSE.", "Eighteen crossers, every kind of paper."] },
  /* 50 */ { title: "THE RIVER RUNS HIGH", ring: 2, wanted: true, memo: ["TWO RIVER MARKS EXPECTED.", "And a WANTED poster. The ring is getting bold."] },
  /* 51 */ { title: "EVERY TOOL", memo: ["EVERY TOOL ON THE DESK.", "Lens, ink pad, UV lamp, scale: use them. The ring hires good forgers."] },
  /* 52 */ { title: "NEAR-LOCKDOWN", denied: 5, embargo: 3, memo: ["FIVE NATIONS DENIED.", "Five denied nations, three embargoed districts."] },
  /* 53 */ { title: "RUSH ORDERS", cases: 20, timer: 14, memo: ["TWENTY CROSSERS.", "Twenty crossers, fourteen seconds each. Don't let the queue rush your stamp."] },
  /* 54 */ { title: "PERMIT AUDIT", add: ["workpermit"], memo: ["THE LABOUR OFFICE IS AUDITING.", "More work permits than ever. An EMPLOYER: NONE gets HOLD, every time."] },
  /* 55 */ { title: "THE TIP-OFF", ring: 1, forgers: 1, memo: ["THE LEDGER IS NEARLY COMPLETE.", "One more RIVER MARK manifest might say when the Ferryman moves. And the Forger is crossing again."] },
  /* 56 */ { title: "STORM WARNING", cases: 18, timer: 13, memo: ["A STORM ON THE RIVER.", "The boats are in, so the lorries are busy. Thirteen seconds each."] },
  /* 57 */ { title: "THE LAST PAGE", wanted: true, ring: 1, memo: ["THE LAST LEDGER PAGE.", "The Ferryman crosses at the end of the month, in person. Stop his last manifest, and watch the poster."] },
  /* 58 */ { title: "DOUBLE SHIFT", cases: 22, timer: 13, bribes: 2, memo: ["ANOTHER DOUBLE SHIFT.", "Twenty-two crossers, thirteen seconds each."] },
  /* 59 */ { title: "THE EVE", cases: 20, change: true, memo: ["TOMORROW, HE CROSSES.", "The orders keep changing. Stay sharp."] },
  /* 60 */ { title: "THE FERRYMAN", cases: 24, timer: 12, ferryman: true, ring: 2, memo: ["THE FERRYMAN CROSSES TODAY.", "A weathered river captain: cap, beard, glasses. His face is on the poster in your booth. DETAIN him, whatever his papers say. Pass today, and you're a Senior Inspector."] },
];

const BASE: Omit<CareerDay, "day" | "memo" | "title"> = {
  cases: 6, timer: 0, types: ["passport"], denied: 0, watch: 0, embargo: 0, forgery: false, idFormat: false, age: false,
  flags: false, uv: false, crate: false, issueDate: false, change: false, twists: false, bribes: 0, wanted: false, impostors: 0, forgers: 0, crime: false,
  ring: 0, ferryman: false,
};

function build(): CareerDay[] {
  const out: CareerDay[] = [];
  let cur = { ...BASE, types: [...BASE.types], title: "" };
  STEPS.forEach((st, i) => {
    const { add, memo, ...rest } = st;
    // One-day events (The Forger, bribe counts) don't carry over automatically.
    cur = { ...cur, forgers: 0, ring: 0, ferryman: false, ...rest, types: add ? [...cur.types, ...add] : cur.types } as typeof cur;
    if (rest.bribes === undefined) cur.bribes = cur.bribes > 0 ? 1 : 0;
    if (i + 1 === 30) cur.bribes = 2;
    // One-day events: a WANTED poster, impostors and mid-shift changes don't
    // carry into the Second Month's quieter days unless the day asks again.
    if (i + 1 > 30) {
      if (rest.wanted === undefined) cur.wanted = false;
      if (rest.change === undefined) cur.change = false;
      if (rest.twists === undefined) cur.twists = false;
    }
    // Manifests bring contraband, so crime is on from the first criminal day.
    if (cur.watch > 0 || cur.forgery) cur.crime = true;
    out.push({ ...cur, day: i + 1, memo, types: cur.types.slice() });
  });
  return out;
}

export const CAREER_DAYS: CareerDay[] = build();

export function careerDay(n: number): CareerDay {
  return CAREER_DAYS[Math.max(1, Math.min(CAREER_LENGTH, Math.round(n))) - 1];
}

/** Stars for a finished career shift: 3 = no mistakes, 2 = 85%+, 1 = 70%+.
 *  A partial call (HOLD where DETAIN was right) counts toward accuracy but not
 *  toward the third star: "not a single mistake" means every call was the best one. */
export function careerStars(correct: number, total: number, clean: number = correct): number {
  if (total <= 0) return 0;
  const acc = correct / total;
  if (clean >= total) return 3;
  if (acc >= 0.85) return 2;
  if (acc >= 0.7) return 1;
  return 0;
}

/** The next day the player can play: the first without a star (or 30 when done). */
export function careerNext(stars: number[]): number {
  for (let i = 0; i < CAREER_LENGTH; i++) if (!(stars[i] > 0)) return i + 1;
  return CAREER_LENGTH;
}

export function careerUnlocked(stars: number[], day: number): boolean {
  return day === 1 || (stars[day - 2] ?? 0) > 0;
}

/** A career day's date: the First Month is 1-30 March 1984, the Second 1-30 April 1984. */
export function careerDate(day: number): { d: number; m: number; y: number } {
  const n = Math.min(CAREER_LENGTH, Math.max(1, Math.round(day)));
  return n <= MONTH_LENGTH ? { d: n, m: 3, y: 1984 } : { d: n - MONTH_LENGTH, m: 4, y: 1984 };
}

/** "FIRST MONTH" or "SECOND MONTH", and the day within it (1-30). */
export function careerMonth(day: number): { name: string; day: number; index: number } {
  return day <= MONTH_LENGTH ? { name: "FIRST MONTH", day, index: 0 } : { name: "SECOND MONTH", day: day - MONTH_LENGTH, index: 1 };
}

// ---- the gentle start: only what the month has taught so far ----------------------
// Each tool appears on the day its memo introduces it, with a NEW tag that day.
export type CareerTool = "scan" | "uv" | "lens" | "prints";
export const CAREER_TOOL_DAY: Record<CareerTool, number> = { scan: 5, lens: 12, prints: 18, uv: 19 };

/** Which booth tools a First Month day has handed out. */
export function careerTools(day: number): Record<CareerTool, boolean> {
  return { scan: day >= CAREER_TOOL_DAY.scan, lens: day >= CAREER_TOOL_DAY.lens, prints: day >= CAREER_TOOL_DAY.prints, uv: day >= CAREER_TOOL_DAY.uv };
}

/** The tool a day introduces, if any (for the NEW tag). */
export function careerNewTool(day: number): CareerTool | null {
  const hit = (Object.keys(CAREER_TOOL_DAY) as CareerTool[]).find((t) => CAREER_TOOL_DAY[t] === day);
  return hit ?? null;
}

/** The ALWAYS rules for a First Month day, in the bulletin's words, covering only what's been taught. */
export function careerPolicy(day: number): string[] {
  const cd = careerDay(day);
  const has = (t: DocType) => cd.types.includes(t);
  const cargo = has("manifest");
  const out: string[] = [];
  out.push(cargo ? "CLEAR valid travellers and cargo." : "CLEAR valid travellers.");
  const hold = ["expired"];
  if (cd.denied > 0) hold.push("banned nation");
  if (cargo) hold.push("overweight");
  if (cd.embargo > 0) hold.push("embargoed");
  if (cargo || has("visa")) hold.push("or anything marked NONE / MISSING / PENDING / EXPIRED");
  out.push(`HOLD paperwork faults: ${hold.join(", ")}.`);
  if (cd.crime) {
    const crimes: string[] = [];
    if (cd.watch > 0) crimes.push("watch-list names");
    if (cargo) crimes.push("contraband");
    if (has("prisoner")) crimes.push("escapees");
    if (cd.forgery) {
      const tells = ["cover doesn't match the nation", "misspelled nation", "SPECIMEN / COPY marks"];
      if (cd.uv) tells.push("no seal under the UV lamp");
      crimes.push(`forged papers (${tells.join(", ")})`);
    }
    if (crimes.length) out.push(`DETAIN crimes: ${crimes.join(", ")}.`);
  }
  if (has("diplomat")) out.push("Diplomats with genuine papers: CLEAR. Never DETAIN for paperwork alone.");
  if (has("workpermit")) out.push("WORK PERMITS: must name an EMPLOYER and be in date, or HOLD.");
  if (has("medical")) out.push("MEDICAL CERTIFICATES: VACCINATION VALID and QUARANTINE NO, in date, or HOLD. Stamped COPY or SPECIMEN: forged, DETAIN.");
  if (has("pouch")) out.push(`DIPLOMATIC POUCHES: never opened. Seal BROKEN or over 30 KG: HOLD. A courier on the watch-list: DETAIN.`);
  if (day >= 33) out.push("THE RIVER MARK: a manifest with that stamp is the Ferryman's ring. DETAIN.");
  if (day >= 8) out.push("BRIBERY is a crime: DETAIN anyone who tucks money in their papers.");
  return out;
}
