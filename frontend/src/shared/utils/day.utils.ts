import { formatTimeAMPM } from "./time.utils";

/** Days of the week a class slot can be on, Monday first (same values as the API). */
export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const DAY_SHORT: Record<Weekday, string> = {
  mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun",
};

export const DAY_LONG: Record<Weekday, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday",
};

export const isWeekday = (d: unknown): d is Weekday => WEEKDAYS.includes(d as Weekday);

/** "Fri" (or "" for a missing day) */
export const dayShort = (day?: string | null): string => (isWeekday(day) ? DAY_SHORT[day] : "");

/** 0 for Monday … 6 for Sunday, for sorting. */
export const dayOrder = (day?: string | null): number => {
  const i = WEEKDAYS.indexOf(day as Weekday);
  return i === -1 ? WEEKDAYS.length : i;
};

/** "Fri · 5:00 PM" — day + time of a class slot. */
export const formatSlotDayTime = (day: string | null | undefined, time: string | null | undefined): string => {
  const t = formatTimeAMPM(time ?? "");
  const d = dayShort(day);
  return d ? `${d} · ${t}` : t;
};

/** Today's weekday (in India), to pre-select the nearest day. */
export const todayWeekday = (): Weekday => {
  const name = new Date().toLocaleDateString("en-US", { weekday: "short", timeZone: "Asia/Kolkata" }).toLowerCase();
  return (isWeekday(name.slice(0, 3)) ? name.slice(0, 3) : "mon") as Weekday;
};
