import type { ClassInfo, SlotTime } from "../type/notification.type.js";

/** Looks up what a class is (tutor, topic, fee) for notification messages. */
export interface IClassInfoService {
  /** Subject slot class: tutor + subject variant (fee from the tutor's offering). */
  forVariant(facultyId: string, variantId: string): Promise<ClassInfo | null>;

  /** Chapter class: tutor + chapter (fee from the chapter). */
  forChapter(facultyId: string, chapterId: string): Promise<ClassInfo | null>;

  /** Day + time of the given slots, in the same order, skipping missing ones. */
  slotTimes(slotIds: string[]): Promise<SlotTime[]>;
}
