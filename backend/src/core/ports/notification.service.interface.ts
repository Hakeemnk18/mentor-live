/**
 * A pool update for one student.
 * - "joined": a new student joined the pool, so the fee per student dropped (sent to the students already in it)
 * - "full":   the last seat was taken, the fee is final (sent to everyone in the pool)
 */
export type PoolUpdate = {
  kind: "joined" | "full";
  to: { name: string; phoneNumber: string };
  tutorName: string;
  /** What the class is about, e.g. "Mathematics · Class 10 · CBSE" or a chapter name */
  topic: string;
  /** Class time (subject slot pools only; chapter pools have no fixed time) */
  time: Date | null;
  poolCount: number;
  poolLimit: number;
  /** Fee per student now, and before this student joined */
  pricePerStudent: number;
  previousPricePerStudent: number;
};

export abstract class INotificationService {
  abstract sendBookingConfirmation(
    phoneNumber: string,
    bookingId: string
  ): Promise<void>;

  abstract sendPoolUpdate(update: PoolUpdate): Promise<void>;
}
