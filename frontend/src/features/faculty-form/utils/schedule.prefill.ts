import type { Weekday } from "../../../shared/utils/day.utils";
import { ALL_SUBJECTS } from "../constants";
import type { TimeRow } from "../types";
import { sortDays, toMinutes } from "./schedule.utils";

export type SavedSlot = { variantId?: string; day?: string; time: string };

/** Comparable form of a weekly timetable: "variant|day|HH:mm", sorted */
export const timetableSignature = (slots: SavedSlot[]) =>
  slots
    .map((s) => `${s.variantId}|${s.day}|${s.time}`)
    .sort()
    .join(",");

/**
 * Saved slots (day + "HH:mm" per subject) → the rows of the class times step.
 * When every subject has the same timetable they are shown as one shared schedule.
 */
export const scheduleFromSlots = (slots: SavedSlot[], variantIds: string[]) => {
  const own = (variantId: string) => slots.filter((s) => s.variantId === variantId);
  const signature = (variantId: string) => timetableSignature(own(variantId).map((s) => ({ ...s, variantId: "" })));
  const sameSchedule = variantIds.every((v) => signature(v) === signature(variantIds[0]));

  const keys = sameSchedule ? variantIds.slice(0, 1) : variantIds;
  const byTime = new Map<string, TimeRow>();
  for (const variantId of keys) {
    const key = sameSchedule ? ALL_SUBJECTS : variantId;
    for (const slot of own(variantId)) {
      const row = byTime.get(slot.time) ?? { time: slot.time, days: {} };
      row.days[key] = sortDays([...(row.days[key] ?? []), slot.day as Weekday]);
      byTime.set(slot.time, row);
    }
  }
  const rows = [...byTime.values()].sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
  return { rows, sameSchedule };
};
