// What the booth window shows behind the crosser: the real time of day, the
// day's weather (the same for everyone that day, by season) and lanterns on
// Festival Weekend. Cosmetic only.
import { seedFromDate } from "./rng";
import type { WeekendEventId } from "./types";
import { isHoliday } from "./holiday";

export type Sky = "dawn" | "day" | "dusk" | "night";
export type Weather = "clear" | "rain" | "snow" | "fog";

export interface Ambience {
  sky: Sky;
  weather: Weather;
  lanterns: boolean;
  holiday?: boolean; // 1.0: Holiday Rush: wreaths on the gate, a garland on the lantern line
}

export function skyAt(hour: number): Sky {
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "dusk";
  return "night";
}

/** The day's weather from the day key: snow only in winter, more rain in autumn. */
export function weatherFor(dayKey: string): Weather {
  const m = Number(dayKey.slice(5, 7));
  const roll = (Math.imul(seedFromDate(dayKey) ^ 0x3c6ef372, 2654435761) >>> 0) % 100;
  if (m === 12 || m <= 2) return roll < 35 ? "snow" : roll < 50 ? "fog" : roll < 60 ? "rain" : "clear";
  if (m <= 5) return roll < 25 ? "rain" : roll < 32 ? "fog" : "clear";
  if (m <= 8) return roll < 10 ? "rain" : "clear";
  return roll < 30 ? "rain" : roll < 45 ? "fog" : "clear";
}

export function ambience(now: Date, dayKey: string, event?: WeekendEventId | null): Ambience {
  // Holiday Rush: snow and string lights every day.
  if (isHoliday(dayKey)) return { sky: skyAt(now.getHours()), weather: "snow", lanterns: true, holiday: true };
  return { sky: skyAt(now.getHours()), weather: weatherFor(dayKey), lanterns: event === "festival" };
}

export const SKY_COLORS: Record<Sky, { top: string; bottom: string }> = {
  dawn: { top: "#B98A7A", bottom: "#E2B48F" },
  day: { top: "#7FA6C2", bottom: "#B7CBD6" },
  dusk: { top: "#5E4566", bottom: "#C07A5E" },
  night: { top: "#141A29", bottom: "#2A3346" },
};

/** "05.03.1984" → "1984-03-05" (the papers' date format to a day key); null if it isn't one. */
export function dateLabelKey(label: string): string | null {
  const [d, m, y] = label.split(".").map(Number);
  if (!d || !m || !y) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
