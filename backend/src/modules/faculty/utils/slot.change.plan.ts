/**
 * Turns an approved change into slot operations. Checked again at approval time, because students
 * may have booked (or admin edited) since the tutor sent the request.
 */
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError } from "../../../core/errors/custom.error.js";
import type { FacultySlotAdminView, FacultySlotCreationProps } from "../../faculty-slot/types/faculty.slot.type.js";
import type { PendingProfileChange, SubjectOfferingItem } from "../types/faculty.type.js";
import { clashes, clockOf, slotKey } from "./profile.change.js";

export interface SlotChangePlan {
  retireIds: string[];
  reopenIds: string[];
  create: FacultySlotCreationProps[];
}

const conflict = (message: string) => new CustomError(message, HttpStatusCode.CONFLICT);

export const planSlotChange = (
  facultyId: string,
  change: PendingProfileChange,
  /** subjects the tutor will teach after approval */
  offeringAfter: SubjectOfferingItem[],
  liveSlots: FacultySlotAdminView[],
): SlotChangePlan => {
  const teaches = new Set(offeringAfter.map((s) => s.variantId));
  const removedSubjects = new Set(change.removedVariantIds);
  const removedTimes = new Set(change.removedSlots.map((s) => slotKey(s.variantId, s.day, clockOf(s.time))));

  const ofRemovedSubject = liveSlots.filter((s) => removedSubjects.has(s.variantId));
  if (ofRemovedSubject.some((s) => s.pool.length > 0)) throw conflict(ResponseMessages.FACULTY_SUBJECT_IN_USE);

  const removed = liveSlots.filter((s) => removedTimes.has(slotKey(s.variantId, s.day, s.time)));
  if (removed.some((s) => s.pool.length > 0)) throw conflict(ResponseMessages.FACULTY_SLOT_IN_USE);

  const retireIds = [...new Set([...ofRemovedSubject, ...removed].map((s) => s.id))];
  const kept = liveSlots.filter((s) => !retireIds.includes(s.id));
  const existing = new Map(kept.map((s) => [slotKey(s.variantId, s.day, s.time), s]));
  const newSubjects = new Set(change.addedSubjects.map((s) => s.variantId));

  const reopenIds: string[] = [];
  const create: FacultySlotCreationProps[] = [];
  for (const slot of change.addedSlots) {
    if (!teaches.has(slot.variantId)) continue;
    const same = existing.get(slotKey(slot.variantId, slot.day, clockOf(slot.time)));
    if (same) {
      // left over from when the tutor taught this subject before
      if (!same.isAvailable && newSubjects.has(slot.variantId)) reopenIds.push(same.id);
      continue;
    }
    if (!newSubjects.has(slot.variantId) && clashes(slot, kept)) throw conflict(ResponseMessages.SLOT_TIME_NOT_VALID);
    create.push({ facultyId, variantId: slot.variantId, day: slot.day, time: slot.time });
  }

  return { retireIds, reopenIds, create };
};
