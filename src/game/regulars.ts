// 0.7 "Regulars at the window": eight people who cross at Greygate again and
// again. Their story is told a line at a time, one beat a week (the same week
// for everyone), on their papers, at the booth and on the run report. No
// dialogue: Rush stays a game of papers.
//
// Fairness: regulars come from their own random stream and only replace a
// crosser, so every other crosser lands exactly where it did. Ranked, the First
// Month and the Last Job never get them. A regular whose nation is denied
// today, or whose name is on today's watch-list, stays home that day.

export interface RegularBeat {
  note: string; // one line, shown at the booth and on the report
  fault?: "expired"; // that week their passport has run out: HOLD
}

export interface Regular {
  id: string;
  first: string;
  last: string;
  nation: string;
  dob: { d: number; m: number; y: number };
  face: number; // the same face (and so the same print class) every visit
  role: string; // shown in the nation book
  beats: RegularBeat[]; // one a week, in order, then round again
}

export const REGULARS: Regular[] = [
  {
    id: "adamova", first: "LENA", last: "ADAMOVA", nation: "ISTREVA", dob: { d: 3, m: 4, y: 1951 }, face: 4359, role: "Night nurse at Kestgrad General",
    beats: [
      { note: "Night shift again. She looks like she hasn't slept." },
      { note: "She's humming. Someone on her ward pulled through." },
      { note: "Her passport ran out last week and she never noticed.", fault: "expired" },
      { note: "New passport, new photo. She cut her hair." },
      { note: "She left a flask of tea on the counter. Against regulations, and warm." },
      { note: "Last crossing before her leave. She waves from the barrier." },
    ],
  },
  {
    id: "belic", first: "ANTON", last: "BELIC", nation: "KORVENIA", dob: { d: 19, m: 11, y: 1959 }, face: 2124, role: "Courier, always late",
    beats: [
      { note: "Late again. He's already apologising before you open his papers." },
      { note: "On time, for once. He looks suspicious of himself." },
      { note: "A new bicycle chained outside. His boss finally paid him." },
      { note: "He drops a parcel, picks it up, drops it again." },
      { note: "His passport expired on the road. He swears it was fine yesterday.", fault: "expired" },
      { note: "Early. Ten minutes early. Nobody at the gate believes it." },
    ],
  },
  {
    id: "szekely", first: "OTTO", last: "SZEKELY", nation: "DRAVOST", dob: { d: 7, m: 2, y: 1914 }, face: 3048, role: "Visits a grave on the Kestrian side",
    beats: [
      { note: "Flowers in his coat pocket. Same as every week." },
      { note: "He asks if the cemetery gate is open today. It is." },
      { note: "He walks slower than last week." },
      { note: "He brought two bunches of flowers today and doesn't say why." },
      { note: "His papers lapsed. He didn't think he'd need them this long.", fault: "expired" },
      { note: "A younger man walks beside him today, holding his arm." },
    ],
  },
  {
    id: "sokol", first: "MILA", last: "SOKOL", nation: "VOLSKA", dob: { d: 22, m: 9, y: 1962 }, face: 4362, role: "Student, crosses for lectures",
    beats: [
      { note: "Textbooks under her arm, all of them overdue." },
      { note: "Exam week. She's mouthing dates under her breath." },
      { note: "She passed. She tells the whole queue." },
      { note: "Paint on her hands: she's changed courses." },
      { note: "She's carrying a suitcase. Moving into town for good?" },
      { note: "Her student passport ran out. She has a new one at home, somewhere.", fault: "expired" },
    ],
  },
  {
    id: "brandt", first: "JONAS", last: "BRANDT", nation: "TRESKAV", dob: { d: 30, m: 6, y: 1938 }, face: 4870, role: "Preacher with a new pamphlet every week",
    beats: [
      { note: "A pamphlet tucked behind his passport. It's only about the weather." },
      { note: "This week's pamphlet: patience. The queue could use it." },
      { note: "He blesses the booth. The stamp still works." },
      { note: "No pamphlet today. He looks lost without one." },
      { note: "He's printed a hundred pamphlets and none of them are for you." },
      { note: "His passport is older than the pamphlets. It lapsed in spring.", fault: "expired" },
    ],
  },
  {
    id: "ruska", first: "DANA", last: "RUSKA", nation: "MERESK", dob: { d: 14, m: 1, y: 1955 }, face: 5885, role: "Reporter for a border newspaper",
    beats: [
      { note: "A notebook in her hand. She's counting how long the queue takes." },
      { note: "She asks nothing today. She just watches." },
      { note: "Her story ran. The queue is a little shorter this week." },
      { note: "Her press pass expired, and her passport with it.", fault: "expired" },
      { note: "She's photographing the gate from the road, not the booth." },
      { note: "A new paper, a new city. This might be her last crossing." },
    ],
  },
  {
    id: "marek", first: "EMIL", last: "MAREK", nation: "ORVENYA", dob: { d: 5, m: 5, y: 1960 }, face: 6705, role: "Accordion player at Lantern Quay",
    beats: [
      { note: "An accordion case, and the case is the only thing he's nervous about." },
      { note: "He hums the tune he'll play tonight." },
      { note: "A tip jar full of coins. Good night at the Quay." },
      { note: "A broken strap, mended with string." },
      { note: "His passport ran out between two gigs.", fault: "expired" },
      { note: "A poster with his name on it, folded in his papers. A real concert." },
    ],
  },
  {
    id: "kral", first: "VERA", last: "KRAL", nation: "KASTOVIA", dob: { d: 28, m: 8, y: 1947 }, face: 7603, role: "Runs the bakery by the gate",
    beats: [
      { note: "Flour on her sleeves. The bakery opens at six." },
      { note: "She's carrying a cake box. Someone's birthday on the other side." },
      { note: "Her oven broke. She's crossing to buy a part." },
      { note: "She remembers your stamp from last week. She remembers everyone." },
      { note: "A new apprentice follows her across, carrying the bread." },
      { note: "Her passport expired years ago. Nobody ever checked.", fault: "expired" },
    ],
  },
];

const WEEK_ZERO = Date.UTC(2026, 0, 5); // a Monday

/** The week number of a day key ("2026-12-12"), the same for everyone. */
export function regularWeek(dayKey: string): number {
  const [y, m, d] = dayKey.split("-").map(Number);
  if (!y || !m || !d) return 0;
  return Math.max(0, Math.floor((Date.UTC(y, m - 1, d) - WEEK_ZERO) / (7 * 86400000)));
}

/** This week's beat for a regular. Each regular starts at a different point, so they don't all fault together. */
export function regularBeat(r: Regular, dayKey: string): { index: number; beat: RegularBeat } {
  const offset = REGULARS.findIndex((x) => x.id === r.id);
  const index = (regularWeek(dayKey) + offset) % r.beats.length;
  return { index, beat: r.beats[index] };
}

export function regularById(id: string): Regular | undefined {
  return REGULARS.find((r) => r.id === id);
}

/** Display name, e.g. "Lena Adamova". */
export function regularName(r: Regular): string {
  const t = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
  return `${t(r.first)} ${t(r.last)}`;
}

/** Bitmask helpers for the beats a player has seen (kept in progress, merged with OR). */
export function addSeen(mask: number, index: number): number {
  return (mask | (1 << index)) >>> 0;
}
export function seenBeats(mask: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < 31; i++) if (mask & (1 << i)) out.push(i);
  return out;
}
