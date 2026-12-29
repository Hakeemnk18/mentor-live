import type { Weekday } from "../../../../core/shared/type/weekday.type.js";
import type { SubjectOfferingLabel } from "../../utils/subject.labels.js";

/** A subject the tutor teaches, or asked to teach, with the live (or requested) fee */
export type MySubjectView = SubjectOfferingLabel & { price: number };

export interface MySlotView {
  id: string;
  variantId: string;
  day: Weekday;
  /** HH:mm, India time */
  time: string;
  /** false = booked or blocked */
  isAvailable: boolean;
  /** students waiting; their identities are never sent to the tutor */
  booked: number;
  poolLimit: number;
}

export interface MyChapterClassView {
  id: string;
  name: string;
  isAvailable: boolean;
  booked: number;
  poolLimit: number;
}

export interface SlotChangeView {
  variantId: string;
  day: Weekday;
  time: string;
}

export interface MyPendingChangeView {
  submittedAt: string;
  prices: { variantId: string; price: number }[];
  addedSubjects: MySubjectView[];
  removedVariantIds: string[];
  addedSlots: SlotChangeView[];
  removedSlots: SlotChangeView[];
}

export interface MyFacultyProfileView {
  id: string;
  name: string;
  status: string;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: { url: string; publicId: string } | null;
  contactEmail: string | null;
  contactPhone: string | null;
  subjectOffering: MySubjectView[];
  slots: MySlotView[];
  chapterClasses: MyChapterClassView[];
  pendingChange: MyPendingChangeView | null;
  changeRejectionReason: string | null;
}

export interface IGetMyFacultyProfileUseCase {
  execute(userId: string): Promise<MyFacultyProfileView>;
}
