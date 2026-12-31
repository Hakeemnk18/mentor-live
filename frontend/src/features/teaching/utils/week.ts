/** Rules for a week of 1-hour classes. */
import { DAY_SHORT, dayOrder, type Weekday } from "../../../shared/utils/day.utils";
import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { describeSchedule, describeTimes, toHHMM, toMinutes } from "../../faculty-form/utils/schedule.utils";
import type { ClassTime } from "../types";

/** Shown when Next or Save is pressed with a typed time that is not in the table */
export const NOT_ADDED = "You typed a time but did not add it. Press the add button, or empty the time.";

export const timeKey = (t: ClassTime) => `${t.day}|${t.time}`;

export const sortTimes = <T extends ClassTime>(times: T[]) =>
  [...times].sort((a, b) => dayOrder(a.day) - dayOrder(b.day) || a.time.localeCompare(b.time));

/** Start of every 1-hour class from `from` that ends by `to` (4 PM to 7 PM → 4, 5, 6 PM) */
export const hourlyStarts = (from: string, to: string) => {
  if (!from || !to) return [];
  const times: string[] = [];
  // an end of 12:00 AM is the end of the day
  const end = toMinutes(to) || 24 * 60;
  for (let m = toMinutes(from); m + 60 <= end; m += 60) times.push(toHHMM(m));
  return times;
};

const gap = (a: ClassTime, b: ClassTime) => (a.day === b.day ? Math.abs(toMinutes(a.time) - toMinutes(b.time)) : Infinity);

export const skippedNote = (skipped: string[]) =>
  `Skipped, less than 1 hour from another class of this subject: ${skipped.join(", ")}`;

/**
 * Adds classes to one subject's week. A class is skipped when it is less than an hour from another
 * class of this subject. Other subjects do not matter: times are only availability, and a confirmed
 * booking closes the overlapping times of the other subjects.
 */
export const addTimes = (week: ClassTime[], wanted: ClassTime[]) => {
  const added: ClassTime[] = [];
  const skipped: string[] = [];
  for (const slot of wanted) {
    const mine = [...week, ...added];
    if (mine.some((t) => timeKey(t) === timeKey(slot))) continue;
    if (mine.some((t) => gap(t, slot) < 60)) skipped.push(`${DAY_SHORT[slot.day]} ${formatTimeAMPM(slot.time)}`);
    else added.push(slot);
  }
  return { added, skipped };
};

/** Days that have the same times, together: Mon to Fri "4:00 PM – 7:00 PM", Sat "10:00 AM" */
export const groupWeek = (times: ClassTime[]) => {
  const byDay = new Map<Weekday, string[]>();
  for (const t of sortTimes(times)) byDay.set(t.day, [...(byDay.get(t.day) ?? []), t.time]);
  const groups = new Map<string, Weekday[]>();
  for (const [day, list] of byDay) groups.set(list.join(), [...(groups.get(list.join()) ?? []), day]);
  return [...groups].map(([key, days]) => {
    const list = key.split(",");
    return { days, label: describeTimes(list), perDay: list.length };
  });
};

/** ["Mon – Fri · 5:00 PM", "Sat · 10:00 AM"] */
export const describeWeek = (times: ClassTime[]) => {
  const byTime = new Map<string, Weekday[]>();
  for (const t of times) byTime.set(t.time, [...(byTime.get(t.time) ?? []), t.day]);
  return describeSchedule([...byTime].sort().map(([time, days]) => ({ time, days })));
};
