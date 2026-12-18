// 1.0: the Ministry wire, the news ticker on the home screen. Built from what
// the game already knows: this week's directive, the season, the weekend
// event, the regulars, the Forger and the Ferryman. Pure data, same for every
// player on the same day apart from their own progress.

import { seasonKey, type Progress } from "../state/progress";
import { weeklyDirectiveInfo } from "./directive";
import { holidayDaysLeft, isHoliday } from "./holiday";
import { seasonDaysLeft, seasonShort } from "./season";
import { weekendEvent, WEEKEND_EVENTS } from "./generator";
import { REGULARS, regularBeat, regularName, regularWeek } from "./regulars";
import { cardsFound, lastJobOpen } from "./forger";
import { careerMonth, careerNext } from "./career";
import { ledgerPagesFound } from "./ferryman";
import { DAILY_MEDALS } from "./daily";

export function wireItems(p: Progress, today: string): string[] {
  const out: string[] = [];
  const d = weeklyDirectiveInfo(today);
  out.push(`WEEKLY DIRECTIVE · ${d.title}: ${d.text}`);
  const ev = weekendEvent(today);
  if (ev) out.push(`THIS WEEKEND · ${WEEKEND_EVENTS[ev].name}`);
  if (isHoliday(today)) out.push(`HOLIDAY RUSH · SNOW AT GREYGATE · ${holidayDaysLeft(today)} DAYS LEFT`);
  const gold = DAILY_MEDALS.find((m) => m.id === "gold");
  if (gold) out.push(`DAILY RUSH · GOLD AT ${gold.min} CROSSERS`);

  const reg = REGULARS[regularWeek(today) % REGULARS.length];
  out.push(`SEEN AT GREYGATE · ${regularName(reg).toUpperCase()}: ${regularBeat(reg, today).beat.note}`);

  if (p.forgerFinale) out.push("THE FORGER IS BEHIND BARS. THE MINISTRY THANKS YOU");
  else if (lastJobOpen(p.forgersCaught)) out.push("THE FORGER IS PLANNING ONE LAST JOB");
  else out.push(`THE FORGER · ${cardsFound(p.forgersCaught)} OF 5 CALLING CARDS FOUND`);

  const month = careerMonth(careerNext(p.career));
  if (month.index >= 1 && !p.ferrymanCaught) {
    out.push(`THE FERRYMAN WAS SEEN AT THE RIVER CROSSING · LEDGER ${ledgerPagesFound(p.ringCaught ?? 0)} OF 8 PAGES`);
  }
  out.push(`RANKED · ${seasonShort(seasonKey(today))} SEASON ENDS IN ${seasonDaysLeft(today)} DAYS`);
  return out;
}
