// 0.7: when the Daily Rush reminders fire (plain data, no React or native code,
// so tools/sim.ts can check it). Scheduling itself is in src/reminders.ts.
export type ReminderTime = "off" | "morning" | "evening";

export const REMINDER_HOUR: Record<Exclude<ReminderTime, "off">, number> = { morning: 9, evening: 18 };
export const REMINDER_LABEL: Record<ReminderTime, string> = { off: "OFF", morning: "9 AM", evening: "6 PM" };
export const DAYS_AHEAD = 7; // reminders stop after a week away: a nudge, not nagging

/**
 * The local times the next reminders fire: one a day at the chosen hour for the
 * next week, skipping today if it has passed or today's Daily Rush is done.
 * Plain function so tools/sim.ts can check it.
 */
export function reminderTimes(time: ReminderTime, now: Date, playedToday: boolean): Date[] {
  if (time === "off") return [];
  const out: Date[] = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, REMINDER_HOUR[time], 0, 0, 0);
    if (i === 0 && (playedToday || at.getTime() <= now.getTime())) continue;
    out.push(at);
  }
  return out;
}

