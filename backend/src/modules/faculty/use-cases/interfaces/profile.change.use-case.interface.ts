import type { SlotChangeView } from "./get.my.faculty.profile.use-case.interface.js";

export interface ProfileChangeSubjectLine {
  variantId: string;
  subjectName: string;
  className: string;
  syllabusName: string;
  /** null = the subject is being added */
  oldPrice: number | null;
  /** null = the subject is being removed */
  newPrice: number | null;
  /** times that stay as they are, so admin sees the change next to the rest of the week */
  keptSlots: SlotChangeView[];
  addedSlots: SlotChangeView[];
  removedSlots: SlotChangeView[];
}

export interface ProfileChangeRequestView {
  facultyId: string;
  name: string;
  submittedAt: string;
  /** one line per subject that changes in any way */
  lines: ProfileChangeSubjectLine[];
}

export interface IListProfileChangesUseCase {
  execute(): Promise<ProfileChangeRequestView[]>;
}

export interface IReviewProfileChangeUseCase {
  /** `seenAt` = submittedAt of the request the admin looked at. Refused when the tutor changed it since. */
  approve(facultyId: string, seenAt: Date): Promise<void>;
  reject(facultyId: string, reason: string, seenAt: Date): Promise<void>;
}
