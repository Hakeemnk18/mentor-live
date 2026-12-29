/**
 * Rules for a tutor's subject, fee and class time changes. Pure functions: they compare what the
 * tutor wants with what is live, and say what admin has to approve.
 */
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError } from "../../../core/errors/custom.error.js";
import { toMinutes, validateOnCreate } from "../../../core/utils/validate.time.slot.js";
import type { FacultySlotAdminView } from "../../faculty-slot/types/faculty.slot.type.js";
import type { PendingProfileChange, SlotRef, SubjectOfferingItem } from "../types/faculty.type.js";

/** "17:30" from a stored slot time (UTC digits = IST wall clock) */
export const clockOf = (time: Date): string => new Date(time).toISOString().slice(11, 16);

export const slotKey = (variantId: string, day: string, clock: string) => `${variantId}|${day}|${clock}`;

const fail = (message: string) => new CustomError(message, HttpStatusCode.BAD_REQUEST);

/** A live slot as minutes after midnight, for the one-hour gap rule */
const liveMinutes = (slot: FacultySlotAdminView) => toMinutes(new Date(`1970-01-01T${slot.time}:00Z`));

/** True when a new time is less than an hour from a time the subject keeps on the same day */
export const clashes = (slot: SlotRef, kept: FacultySlotAdminView[]) =>
  kept.some(
    (k) => k.variantId === slot.variantId && k.day === slot.day && Math.abs(liveMinutes(k) - toMinutes(slot.time)) < 60,
  );

export interface ProfileChangeInput {
  offering: SubjectOfferingItem[];
  /** every stored slot of the tutor, blocked ones included */
  liveSlots: FacultySlotAdminView[];
  subjects: SubjectOfferingItem[];
  /** the open weekly timetable the tutor wants, for all their subjects */
  slots: SlotRef[];
}

export type ProfileChange = Omit<PendingProfileChange, "submittedAt">;

/**
 * What has to change to get from the live profile to the wanted one. Returns null when nothing does.
 * Refuses changes that would hurt students: removing a time or subject someone is waiting for.
 */
export const buildProfileChange = ({ offering, liveSlots, subjects, slots }: ProfileChangeInput): ProfileChange | null => {
  const livePrice = new Map(offering.map((s) => [s.variantId, s.price]));
  const wanted = new Set(subjects.map((s) => s.variantId));

  const prices = subjects.filter((s) => livePrice.has(s.variantId) && livePrice.get(s.variantId) !== s.price);
  const addedSubjects = subjects.filter((s) => !livePrice.has(s.variantId));
  const removedVariantIds = [...livePrice.keys()].filter((id) => !wanted.has(id));

  if (liveSlots.some((s) => removedVariantIds.includes(s.variantId) && s.pool.length > 0)) {
    throw fail(ResponseMessages.FACULTY_SUBJECT_IN_USE);
  }

  // times of subjects the tutor keeps; blocked or booked ones are not theirs to edit
  const current = liveSlots.filter((s) => livePrice.has(s.variantId) && wanted.has(s.variantId));
  const open = current.filter((s) => s.isAvailable);
  const closed = current.filter((s) => !s.isAvailable);

  const wantedKeys = new Set(slots.map((s) => slotKey(s.variantId, s.day, clockOf(s.time))));
  const openKeys = new Set(open.map((s) => slotKey(s.variantId, s.day, s.time)));
  const closedKeys = new Set(closed.map((s) => slotKey(s.variantId, s.day, s.time)));

  const removed = open.filter((s) => !wantedKeys.has(slotKey(s.variantId, s.day, s.time)));
  if (removed.some((s) => s.pool.length > 0)) throw fail(ResponseMessages.FACULTY_SLOT_IN_USE);

  const addedSlots = slots.filter((s) => !openKeys.has(slotKey(s.variantId, s.day, clockOf(s.time))));
  if (addedSlots.some((s) => closedKeys.has(slotKey(s.variantId, s.day, clockOf(s.time))))) {
    throw fail(ResponseMessages.FACULTY_SLOT_CLOSED);
  }

  const kept = current.filter((s) => !removed.includes(s));
  for (const { variantId } of subjects) {
    const own = addedSlots.filter((s) => s.variantId === variantId);
    const hasTime = own.length > 0 || kept.some((s) => s.variantId === variantId);
    if (!hasTime) throw fail(ResponseMessages.NEW_SUBJECT_NEEDS_SLOTS);
    if (!validateOnCreate(own) || own.some((s) => clashes(s, kept))) throw fail(ResponseMessages.SLOT_TIME_NOT_VALID);
  }

  const removedSlots: SlotRef[] = removed.map((s) => ({
    variantId: s.variantId,
    day: s.day,
    time: new Date(`1970-01-01T${s.time}:00Z`),
  }));

  const nothing = [prices, addedSubjects, removedVariantIds, addedSlots, removedSlots].every((l) => l.length === 0);
  return nothing ? null : { prices, addedSubjects, removedVariantIds, addedSlots, removedSlots };
};

/** Same request as before (order does not matter)? Used to keep the original request date. */
export const sameChange = (a: ProfileChange, b: ProfileChange): boolean => {
  const sign = (c: ProfileChange) =>
    [
      c.prices.map((p) => `p${p.variantId}:${p.price}`),
      c.addedSubjects.map((p) => `a${p.variantId}:${p.price}`),
      c.removedVariantIds.map((id) => `r${id}`),
      c.addedSlots.map((s) => `+${slotKey(s.variantId, s.day, clockOf(s.time))}`),
      c.removedSlots.map((s) => `-${slotKey(s.variantId, s.day, clockOf(s.time))}`),
    ]
      .flat()
      .sort()
      .join(",");
  return sign(a) === sign(b);
};
