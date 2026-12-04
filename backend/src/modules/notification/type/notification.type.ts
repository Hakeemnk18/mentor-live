import type { Weekday } from "../../../core/shared/type/weekday.type.js";

/** Input of NotifyBookingReceivedUseCase — sent right after a student books. */
export type NotifyBookingReceivedDto = {
  bookingId: string;
};

/** Input of NotifyPoolJoinedUseCase — a student was just added to a pool. */
export type NotifyPoolJoinedDto =
  | { mode: "slot"; slotId: string; newStudentId: string }
  | { mode: "chapter"; facultyId: string; chapterId: string; newStudentId: string };

/**
 * Input of NotifyBookingConfirmedUseCase — bookings the admin just confirmed together
 * (one booking for one-to-one, every booking of the pool for pooling).
 */
export type NotifyBookingConfirmedDto = {
  bookingIds: string[];
};

/** A class slot for messages: day of the week + time of day. */
export type SlotTime = { day: Weekday; time: Date };

/** What a class is, for messages: tutor, topic and the full fee (shared in a pool). */
export type ClassInfo = {
  tutorName: string;
  /** e.g. "Mathematics · Class 10 · CBSE", or the chapter name */
  topic: string;
  price: number;
};
