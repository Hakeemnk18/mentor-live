/**
 * Class times are only availability, so several subjects may share or overlap a time. A tutor can
 * teach one class at a time though: a confirmed booking closes every class that overlaps its hour.
 */
import { toMinutes, type ISlots } from "../../../core/utils/validate.time.slot.js";

const CLASS_MINUTES = 60;

/** Same day and less than an hour apart (11:00 and 11:30, not 11:00 and 12:00) */
export const overlaps = (a: ISlots, b: ISlots) =>
  a.day === b.day && Math.abs(toMinutes(a.time) - toMinutes(b.time)) < CLASS_MINUTES;

export interface DaySlot extends ISlots {
  id: string;
  variantId: string;
  isAvailable: boolean;
}

/**
 * Which closed slots may open after a booking of `released` was cancelled. A slot stays closed when
 * a confirmed booking still needs that hour, or when its own subject has an open class too close.
 */
export const slotsToReopen = (released: DaySlot, slots: DaySlot[], booked: DaySlot[]): string[] => {
  const open = slots.filter((s) => s.isAvailable);
  const closed = slots.filter((s) => !s.isAvailable && s.id !== released.id && overlaps(s, released));
  const ids: string[] = [];
  for (const slot of released.isAvailable ? closed : [released, ...closed]) {
    if (booked.some((b) => overlaps(b, slot))) continue;
    if (open.some((o) => o.variantId === slot.variantId && overlaps(o, slot))) continue;
    open.push(slot);
    ids.push(slot.id);
  }
  return ids;
};
