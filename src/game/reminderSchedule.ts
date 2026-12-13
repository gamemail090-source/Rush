// 0.7: when the Daily Rush reminders fire (plain data, no React or native code,
// so tools/sim.ts can check it). Scheduling itself is in src/reminders.ts.
import { todayKey } from "./rng";

export type ReminderTime = "off" | "morning" | "evening";

export const REMINDER_HOUR: Record<Exclude<ReminderTime, "off">, number> = { morning: 9, evening: 18 };
export const REMINDER_LABEL: Record<ReminderTime, string> = { off: "OFF", morning: "9 AM", evening: "6 PM" };
export const DAYS_AHEAD = 7; // reminders stop after a week away: a nudge, not nagging

/**
 * The local times the next reminders fire: one a day at the chosen local hour
 * for the next week, skipping times already past and any time that falls on the
 * Daily Rush day (Pacific) the player has already played. Plain function so
 * tools/sim.ts can check it.
 */
export function reminderTimes(time: ReminderTime, now: Date, lastDailyDay: string | null): Date[] {
  if (time === "off") return [];
  const out: Date[] = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, REMINDER_HOUR[time], 0, 0, 0);
    if (at.getTime() <= now.getTime()) continue;
    if (lastDailyDay && todayKey(at) === lastDailyDay) continue;
    out.push(at);
  }
  return out;
}

