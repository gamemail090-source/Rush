// Data pools for generated documents. Every place is invented: Kestria is the
// country whose border you guard (the checkpoint is at Greygate), the outer
// states are its neighbours, and the destinations are Kestrian towns and
// depots. Person names are generic Central-European forms.

export const FIRST_NAMES = [
  "JANOS", "PETRA", "MILOS", "KATYA", "DUSAN", "LENA", "RADEK", "IVANA",
  "TOMAS", "VERA", "GREGOR", "ANKA", "BORIS", "NADA", "OSKAR", "ZORAN",
  "MIRA", "LUKA", "DARIA", "HENRIK", "MAREK", "ELENA", "PAVEL", "YELENA",
];

export const LAST_NAMES = [
  "KOVAC", "NOVAK", "HORVAT", "KOWALSKI", "PETROV", "VARGA", "NAGY", "SZABO",
  "MARKOV", "DUDEK", "FISCHER", "RADIC", "BALAZS", "KALINA", "TOMOV", "PAVLIK",
  "SIMEK", "VOLKOV", "LESKO", "BRATU", "ILIC", "STOEV", "URBAN", "NEMEC",
];

// Origin states: the invented neighbours beyond the Kestrian border.
export const NATIONS = [
  "VOLSKA", "KORVENIA", "DRAVOST", "ISTREVA", "MERESK",
  "ZALOVIA", "TRESKAV", "ORVENYA", "KASTOVIA", "GRELNIK",
];

// Destinations: Kestrian towns and freight depots. (Keep the count at 10:
// the seeded runs pick from this list by position.)
export const CITIES = [
  "KESTGRAD", "TOLLBRIDGE", "LOWMARSH", "OLD MARKET", "GREYGATE",
  "LANTERN QUAY", "SAINT ORIN", "SALT DOCKS", "NORTH YARD", "CANAL 9",
];

export const SHIPPERS = [
  "KESTRIAN RAIL", "GREYGATE HAUL", "NOVAK TRANSIT", "KALINA LOGISTICS",
  "DUDEK & SONS", "STATE CARGO 7", "VOLKOV SHIPPING", "BRATU EXPORTS",
  "SZABO LINES", "MARKOV CO.",
];

export const CARGO_CLASSES = ["STANDARD", "PERISHABLE", "MACHINERY", "TEXTILE", "GRAIN"];

export const CARGO_CONTENTS = [
  "CANNED GOODS", "STEEL BEAMS", "COTTON BOLTS", "WHEAT SACKS", "RADIO PARTS",
  "GLASS PANES", "TOOL CRATES", "PAPER STOCK", "ENGINE BLOCKS", "SALT DRUMS",
];

export const CONTRABAND = [
  "FIREARMS", "NARCOTICS", "STOLEN RELICS", "EXPLOSIVES", "UNTAXED SPIRITS",
];

export const VISA_TYPES = ["WORK", "TOURIST", "TRANSIT", "STUDENT"];

export const ANIMAL_SPECIES = ["SHEEPDOG", "DRAFT HORSE", "DAIRY CATTLE", "HONEY BEES", "CARRIER PIGEON"];
export const ANIMAL_CONTRABAND = ["LIVE FALCON", "EXOTIC REPTILE", "WOLF PELTS", "IVORY TUSKS", "RARE SONGBIRD"];

export const RANKS = ["AMBASSADOR", "ATTACHE", "CONSUL", "ENVOY"];
export const SPONSORS = ["STATE WORKS", "VONEL IND.", "GRAIN BOARD", "RAIL MINISTRY", "NONE"];
export const CRIMES = ["SMUGGLING", "FORGERY", "DESERTION", "THEFT", "SEDITION"];

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "0123456789";

type IntRng = { int: (a: number, b: number) => number };

// Valid passport number: exactly 2 letters followed by digits.
export function makePassId(rng: IntRng, len: number): string {
  let s = LETTERS[rng.int(0, LETTERS.length - 1)] + LETTERS[rng.int(0, LETTERS.length - 1)];
  for (let i = 2; i < len; i++) s += DIGITS[rng.int(0, 9)];
  return s;
}

// Forged number: correct length but wrong structure (digit first, letter inside).
export function makeForgedId(rng: IntRng, len: number): string {
  const letterPos = rng.int(2, Math.max(2, len - 1));
  const chars: string[] = [DIGITS[rng.int(0, 9)], LETTERS[rng.int(0, LETTERS.length - 1)]];
  for (let i = 2; i < len; i++) {
    chars.push(i === letterPos ? LETTERS[rng.int(0, LETTERS.length - 1)] : DIGITS[rng.int(0, 9)]);
  }
  return chars.join("");
}

export function randAlnum(rng: IntRng, len: number): string {
  const chars = LETTERS + DIGITS;
  let out = "";
  for (let i = 0; i < len; i++) out += chars[rng.int(0, chars.length - 1)];
  return out;
}

export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function fmtDate(d: { d: number; m: number; y: number }): string {
  return `${pad(d.d)}.${pad(d.m)}.${d.y}`;
}

const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

/** The booth's date plate: "14.03.1984" (the papers' format) and "THURSDAY 14 JUNE". */
export function boothDate(d: { d: number; m: number; y: number }): { short: string; long: string } {
  const wd = new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay();
  return { short: fmtDate(d), long: `${DAYS[wd]} ${d.d} ${MONTHS[d.m - 1]}` };
}

export function dateNum(d: { d: number; m: number; y: number }): number {
  return d.y * 10000 + d.m * 100 + d.d;
}
