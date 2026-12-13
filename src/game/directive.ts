// 0.7: the weekly Ministry directive. Every Rush run for a week carries the same
// kind of curveball (the details, like which nation, change by day). It is the
// same week for everyone; Daily Rush and Ranked are unchanged.
import type { TwistId } from "./types";
import { regularWeek } from "./regulars";

export const DIRECTIVES: { id: TwistId; title: string; text: string }[] = [
  { id: "onlyAllow", title: "OPEN BORDERS, NARROW GATE", text: "Only three nations may enter. Everyone else: HOLD." },
  { id: "watchFirst", title: "A NAME ON THE WIRE", text: "A first name is on the watch-list each day. DETAIN anyone who carries it." },
  { id: "sponsorAll", title: "SPONSORS FOR ALL", text: "Every visa needs a sponsor this week, not just WORK visas." },
  { id: "grace", title: "A WEEK OF GRACE", text: "One nation's expired passports are accepted each day." },
  { id: "inspectOrigin", title: "CARGO INSPECTIONS", text: "All cargo from one district is held for inspection each day." },
  { id: "validUntil", title: "LONG-STAY PAPERS", text: "Passports must still be valid a month from today." },
  { id: "livestock", title: "FOOT-AND-MOUTH ALERT", text: "No animal transits this week: HOLD them all." },
  { id: "immunity", title: "IMMUNITY SUSPENDED", text: "Diplomats from denied nations get HOLD this week." },
];

export function weeklyDirectiveInfo(dayKey: string): { id: TwistId; title: string; text: string } {
  return DIRECTIVES[regularWeek(dayKey) % DIRECTIVES.length];
}

export function weeklyDirective(dayKey: string): TwistId {
  return weeklyDirectiveInfo(dayKey).id;
}
