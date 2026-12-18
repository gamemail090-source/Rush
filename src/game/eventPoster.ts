// 1.0: which event poster is pinned on the home screen today. Pure data.
// Shows this weekend's event on Fridays to Sundays, the last week of a Ranked
// season, or the 1.0 launch fortnight; otherwise none.
import { weekendEvent, WEEKEND_EVENTS } from "./generator";
import { seasonDaysLeft, seasonShort } from "./season";
import { seasonKey } from "../state/progress";
import type { WeekendEventId } from "./types";

export interface EventPosterInfo {
  id: string; // "weekend-festival", "season-end", "launch-1.0"
  kicker: string;
  title: string;
  line: string;
  tone: "red" | "ink" | "teal" | "blue";
  icon: string;
}

const TONE: Record<WeekendEventId, EventPosterInfo["tone"]> = { festival: "red", smugglers: "ink", summit: "blue", forger: "teal" };

function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * 86400000).toISOString().slice(0, 10);
}

export const LAUNCH_FROM = "2027-02-01";
export const LAUNCH_TO = "2027-02-14";

export function eventPoster(today: string): EventPosterInfo | null {
  const dow = new Date(today + "T00:00:00Z").getUTCDay();
  // Friday: next day's event is announced; Saturday and Sunday: it's on
  const ev = weekendEvent(today) ?? (dow === 5 ? weekendEvent(addDays(today, 1)) : null);
  if (ev) {
    const e = WEEKEND_EVENTS[ev];
    return {
      id: `weekend-${ev}`,
      kicker: dow === 5 ? "TOMORROW · DAILY RUSH" : "THIS WEEKEND · DAILY RUSH",
      title: e.name,
      line: e.blurb,
      tone: TONE[ev],
      icon: e.icon,
    };
  }
  const left = seasonDaysLeft(today);
  if (left <= 7) {
    return {
      id: "season-end",
      kicker: `RANKED · ${seasonShort(seasonKey(today))} SEASON`,
      title: left <= 1 ? "LAST DAY OF THE SEASON" : `${left} DAYS LEFT IN THE SEASON`,
      line: "Your best Ranked run this month is your season result. One more shot at the next tier.",
      tone: "ink",
      icon: "calendar-alert",
    };
  }
  if (today >= LAUNCH_FROM && today <= LAUNCH_TO) {
    return {
      id: "launch-1.0",
      kicker: "MINISTRY OF ADMISSION · NOTICE",
      title: "GREYGATE REOPENS",
      line: "A new desk, a new window and crossers who look back at you. Race your friends on the new FRIENDS boards.",
      tone: "red",
      icon: "bullhorn",
    };
  }
  return null;
}
