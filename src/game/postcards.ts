// 1.0: postcards from the regulars. Once you've made the right call on a
// regular a few times, they write to the booth now and then. One card shows
// on the home screen, changing with the week. Flavour only: no rewards.

import { REGULARS, Regular, regularWeek } from "./regulars";

export const POSTCARD_AFTER = 3; // right calls on a regular before they write

const CARDS: Record<string, { from: string; lines: string[] }> = {
  adamova: { from: "KESTGRAD", lines: [
    "The patient in bed nine went home today. I thought you'd want to know someone did. — Lena",
    "If you ever need stitches, ask for the night ward. I'll pretend not to know you. — Lena",
  ] },
  belic: { from: "TOVSK DEPOT", lines: [
    "Delivered everything on time this week. Well, nearly everything. — Anton",
    "My boss says I'm the fastest courier in Kestria. He was being sarcastic. — Anton",
  ] },
  szekely: { from: "HILL CEMETERY", lines: [
    "The roses came up this spring. She always said they would. Thank you for letting me through. — Otto",
    "My grandson walks me to the gate now. He says you have a kind stamp. — Otto",
  ] },
  sokol: { from: "TOVSK", lines: [
    "The bakery opened again. I saved you a seat by the window. — Mila",
    "Passed my exams. The library at Greygate is the only quiet place in the world. — Mila",
  ] },
  brandt: { from: "THE CHAPEL ROAD", lines: [
    "Fourteen came to hear me on Sunday. Fifteen if you count the dog. — Jonas",
    "I've stopped preaching at the barrier. Your supervisor asked very politely. — Jonas",
  ] },
  ruska: { from: "THE BORDER GAZETTE", lines: [
    "Wrote a piece about the inspectors at Greygate. You're in it. Unnamed, don't worry. — Dana",
    "My editor cut my story about the queue. Said nobody would believe it was that long. — Dana",
  ] },
  marek: { from: "LANTERN QUAY", lines: [
    "Played at a wedding on Saturday. They danced until the accordion gave up. — Emil",
    "Wrote a tune called 'The Inspector's Waltz'. It's mostly stamping. — Emil",
  ] },
  kral: { from: "THE BAKERY BY THE GATE", lines: [
    "Rye on Tuesdays, poppy seed on Fridays. Tell the guards. — Vera",
    "Kept a loaf back for the booth. It's on the counter if the supervisor hasn't found it. — Vera",
  ] },
};

export interface Postcard {
  regular: Regular;
  from: string;
  text: string;
}

/** This week's postcard, from a regular you've judged right often enough; null if nobody writes yet. */
export function postcardFor(regularCalls: Record<string, number> | undefined, today: string): Postcard | null {
  const writers = REGULARS.filter((r) => (regularCalls?.[r.id] ?? 0) >= POSTCARD_AFTER && CARDS[r.id]);
  if (writers.length === 0) return null;
  const week = regularWeek(today);
  const r = writers[week % writers.length];
  const c = CARDS[r.id];
  return { regular: r, from: c.from, text: c.lines[Math.floor(week / writers.length) % c.lines.length] };
}

export function hasPostcards(id: string): boolean {
  return !!CARDS[id];
}
