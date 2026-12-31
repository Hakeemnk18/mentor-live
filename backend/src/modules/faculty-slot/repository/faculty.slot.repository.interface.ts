import type { ClientSession } from "mongoose";
import type { FacultySlot } from "../entities/faculty.slot.entity.js";
import type {
  AvailableSlotView,
  FacultySlotAdminView,
  FacultySlotCreationProps,
} from "../types/faculty.slot.type.js";
import type { Weekday } from "../../../core/shared/type/weekday.type.js";

export interface IFacultySlotRepository {
  /**
   * Bulk-create slots (used during faculty creation and addSlots). A slot that overlaps a class
   * with a confirmed booking, of any subject, is created closed.
   */
  createMany(slots: FacultySlotCreationProps[]): Promise<void>;

  /** True when a booking uses this faculty or any of its slots. */
  hasBookingsForFaculty(facultyId: string): Promise<boolean>;

  /** Removes all slots of a faculty (only when it has no bookings). */
  deleteAllByFaculty(facultyId: string): Promise<void>;

  /** Removes slots from the timetable. A slot that a booking points to is blocked, not deleted. */
  retireSlots(slotIds: string[]): Promise<void>;

  /** Find a single slot by its _id */
  findById(slotId: string): Promise<FacultySlot | null>;

  /** All slots for a faculty+variant (admin view, includes unavailable) */
  findByFacultyAndVariant(
    facultyId: string,
    variantId: string,
  ): Promise<FacultySlot[]>;

  /** All slots for a faculty across all variants (admin full view) */
  findAllByFaculty(facultyId: string): Promise<FacultySlotAdminView[]>;

  /** Available slots for a faculty+variant (student picker) */
  getAvailableByFacultyAndVariant(
    facultyId: string,
    variantId: string,
  ): Promise<AvailableSlotView[]>;

  /** All available slots for a faculty across every variant (admin chapter-mode slot picker) */
  getAllAvailableByFaculty(facultyId: string): Promise<AvailableSlotView[]>;

  /** Set isAvailable on a single slot */
  setAvailability(slotId: string, isAvailable: boolean): Promise<void>;

  /** Opens a closed slot again, unless a confirmed booking of any subject needs that hour */
  openUnlessBooked(slotId: string): Promise<void>;

  /**
   * After a booking is confirmed: closes every open slot of the tutor that overlaps the booked
   * hour, in any subject. Returns the IDs of the closed slots, so their waiting bookings can expire.
   */
  closeOverlapping(
    booked: { facultyId: string; day: Weekday; time: Date },
    session: ClientSession,
  ): Promise<string[]>;

  /**
   * After a confirmed booking is cancelled: opens its slot and the ones that overlap it, except
   * the times another confirmed booking still needs. Save the cancelled booking first.
   */
  releaseSlot(slotId: string, session: ClientSession): Promise<void>;

  /**
   * Admin blocks a slot by hand. Cross-disable: set isAvailable=false on every slot that shares
   * (facultyId, day, time) but is NOT slotId. Other days are never touched.
   * Returns the IDs of the slots that were disabled.
   */
  crossDisable(
    facultyId: string,
    day: Weekday,
    time: Date,
    excludeSlotId: string,
  ): Promise<string[]>;

  /**
   * Admin unblocks a slot by hand. Cross-re-enable: set isAvailable=true on every slot that shares
   * (facultyId, day, time) but is NOT slotId. Other days are never touched.
   */
  crossEnable(
    facultyId: string,
    day: Weekday,
    time: Date,
    excludeSlotId: string,
  ): Promise<void>;

  /** Atomically push a student into the pool if slot is available and not full */
  addToPool(slotId: string, studentId: string, session?: ClientSession): Promise<void>;

  /** Pull a student from the pool */
  removeFromPool(
    slotId: string,
    studentId: string,
    session: ClientSession,
  ): Promise<void>;

  /**
   * Consume: set isAvailable=false and clear pool (used when session confirmed).
   * Also returns the day + time so callers can close the overlapping slots.
   */
  consumeSlot(slotId: string, session: ClientSession): Promise<{ day: Weekday; time: Date; facultyId: string }>;

  /**
   * Returns true if any slot for the given faculty+variants currently has
   * students in its pool (i.e. there are active unconfirmed bookings).
   * Used as a guard before removing a variant from a faculty's offerings.
   */
  hasActivePooledSlots(facultyId: string, variantIds: string[]): Promise<boolean>;

  /**
   * Hard-delete all slots for a faculty whose variantId is in the given list.
   * Called when subject variants are removed from a faculty's offerings.
   */
  deleteByFacultyAndVariants(facultyId: string, variantIds: string[]): Promise<void>;
}
