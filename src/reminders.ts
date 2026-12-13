// 0.7: an optional daily reminder that the Daily Rush is open. Off until the
// player turns it on (Settings, or the offer after their first Daily Rush);
// only then does Android ask for notification permission. Local notifications
// only: nothing is sent to or from a server.
//
// expo-notifications is a native module. It is loaded lazily and only when the
// build has it, so older dev builds and the web build keep working (the option
// just doesn't show).
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";

import { DAYS_AHEAD, reminderTimes, ReminderTime } from "./game/reminderSchedule";
export { REMINDER_HOUR, REMINDER_LABEL } from "./game/reminderSchedule";
export type { ReminderTime } from "./game/reminderSchedule";

const CHANNEL = "daily-rush";
const idFor = (i: number) => `daily-rush-${i}`;

// A few lines so the reminder doesn't read the same every day.
const LINES = [
  "Today's crossers are at the window. Same papers for every inspector.",
  "A new Daily Rush is on the desk. Keep your streak going.",
  "The Ministry has posted today's rules. Your booth is open.",
  "Fresh papers at Greygate. How many can you process today?",
];

type NotificationsModule = typeof import("expo-notifications");

let mod: NotificationsModule | null | undefined;
function notifications(): NotificationsModule | null {
  if (mod !== undefined) return mod;
  mod = null;
  if (Platform.OS === "web") return mod;
  try {
    if (!requireOptionalNativeModule("ExpoNotificationScheduler")) return mod;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require("expo-notifications") as NotificationsModule;
  } catch {
    mod = null;
  }
  return mod;
}

/** True when this build can schedule reminders. */
export function remindersAvailable(): boolean {
  return notifications() !== null;
}

async function cancelAll(N: NotificationsModule): Promise<void> {
  for (let i = 0; i < DAYS_AHEAD + 1; i++) await N.cancelScheduledNotificationAsync(idFor(i)).catch(() => {});
}

/**
 * Schedules (or cancels) the daily reminders. `ask` lets it show Android's
 * permission prompt (only when the player just turned reminders on). Resolves
 * to the time actually set: "off" if permission was refused or the build can't.
 */
export async function applyReminder(time: ReminderTime, lastDailyDay: string | null, ask: boolean): Promise<ReminderTime> {
  const N = notifications();
  if (!N) return "off";
  try {
    await cancelAll(N);
    if (time === "off") return "off";
    let perm = await N.getPermissionsAsync();
    if (!perm.granted && ask && perm.canAskAgain) perm = await N.requestPermissionsAsync();
    if (!perm.granted) return ask ? "off" : time; // on launch, keep the choice; they may allow it later
    if (Platform.OS === "android") {
      await N.setNotificationChannelAsync(CHANNEL, { name: "Daily Rush reminder", importance: N.AndroidImportance.DEFAULT });
    }
    const times = reminderTimes(time, new Date(), lastDailyDay);
    for (let i = 0; i < times.length; i++) {
      const at = times[i];
      await N.scheduleNotificationAsync({
        identifier: idFor(i),
        content: { title: "Daily Rush is open", body: LINES[(at.getDate() + at.getMonth()) % LINES.length] },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
    return time;
  } catch {
    return ask ? "off" : time;
  }
}
