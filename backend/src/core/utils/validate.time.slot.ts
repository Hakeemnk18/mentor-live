import { dayOrder, type Weekday } from "../shared/type/weekday.type.js";

/** A class slot: a day of the week + a time of day (UTC digits = IST wall clock). */
export type ISlots = {
  day: Weekday;
  time: Date;
};

export const toMinutes = (iso: Date) => {
  const d = new Date(iso);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
};

/**
 * Mongo filter for "same clock time", whatever date the slot was saved with. A weekly class is only
 * a day + a time: slots added on different days carry different dates and must still match.
 */
export const sameClockTime = (time: Date) => {
  const minutes = toMinutes(time);
  return {
    $expr: {
      $and: [
        { $eq: [{ $hour: "$time" }, Math.floor(minutes / 60)] },
        { $eq: [{ $minute: "$time" }, minutes % 60] },
      ],
    },
  };
};

export const validateTime = (prev: number | null, curr: number) => {
  const ONE_HOUR = 60;
  const DAY_END = 24 * 60;

  const currEnd = curr + ONE_HOUR;

  if (currEnd > DAY_END) {
    console.log("slot must end before 24:00");
    return false;
  }

  if (prev !== null && curr < prev + ONE_HOUR) {
    console.log("the time should have a one hour gap");
    return false;
  }

  return true;
};

/** Groups slots by day: the 1-hour gap rule only applies between slots on the same day. */
const byDay = <T extends { day: Weekday }>(slots: T[]) => {
  const groups = new Map<Weekday, T[]>();
  for (const s of slots) groups.set(s.day, [...(groups.get(s.day) ?? []), s]);
  return groups;
};

/**
 * New slots of one subject: on each day, times must be at least 1 hour apart
 * and end before midnight. Slots on different days never conflict.
 */
export const validateOnCreate = (slots: ISlots[]) => {
  for (const daySlots of byDay(slots).values()) {
    const minutes = daySlots.map((s) => toMinutes(s.time)).sort((a, b) => a - b);

    for (let i = 0; i < minutes.length; i++) {
      const curr = minutes[i];
      if (curr === undefined) continue;
      const prev = i > 0 ? minutes[i - 1] ?? null : null;

      if (!validateTime(prev, curr)) {
        return false;
      }
    }
  }
  return true;
};

/**
 * Ensures every new slot keeps a 1-hr gap from each slot already stored
 * for the same faculty + variant on the SAME day.
 */
export const validateAgainstExisting = (newSlots: ISlots[], existing: ISlots[]) => {
  const ONE_HOUR = 60;

  for (const slot of newSlots) {
    const curr = toMinutes(slot.time);
    const clash = existing.some(
      (e) => e.day === slot.day && Math.abs(toMinutes(e.time) - curr) < ONE_HOUR,
    );
    if (clash) return false;
  }
  return true;
};

/** Sort slots Monday → Sunday, then by time of day. */
export const sortByDayAndTime = <T extends ISlots>(slots: T[]): T[] =>
  [...slots].sort((a, b) => dayOrder(a.day) - dayOrder(b.day) || toMinutes(a.time) - toMinutes(b.time));
