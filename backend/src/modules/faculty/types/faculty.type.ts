import Types from "mongoose";
import type { FacultyStatus } from "../infrastructure/faculty.public.filter.js";
import type {
  IdNameView,
  IdOnlyView,
} from "../../../core/shared/type/id.type.js";
import type { ImageValue } from "../../../core/shared/type/image.type.js";
import type { Weekday } from "../../../core/shared/type/weekday.type.js";
import type { SubjectVariantWithSubjectView } from "../../subject-variant/type/subject.variant.type.js";
import type { IFaculty } from "../infrastructure/faculty.schema.js";
import type { AllFiltersBase } from "../../../core/shared/type/find.all.with.filters.js";
import type { FacultySlotAdminView } from "../../faculty-slot/types/faculty.slot.type.js";

export interface ChapterSlotProps {
  id?: string;
  chapterId: string;
  isAvailable: boolean;
  pool: string[];
  poolLimit: number;
  poolCycle: number;
}

export interface SubjectOfferingItem {
  variantId: string;
  price: number;
}

/** One weekly class time of one subject. Only the time of day matters (UTC digits = IST wall clock). */
export interface SlotRef {
  variantId: string;
  day: Weekday;
  time: Date;
}

/**
 * What a tutor asked to change about subjects, fees and class times, waiting for admin approval.
 * Stored as differences from the live profile, so admin edits made meanwhile are kept.
 */
export interface PendingProfileChange {
  /** new fees of subjects the tutor already teaches */
  prices: SubjectOfferingItem[];
  addedSubjects: SubjectOfferingItem[];
  removedVariantIds: string[];
  addedSlots: SlotRef[];
  removedSlots: SlotRef[];
  submittedAt: Date;
}

export interface FacultyProps {
  id: string | null;
  name: string;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: ImageValue;
  subjectOffering: SubjectOfferingItem[];
  chapterSlots: ChapterSlotProps[];
  isDeleted: boolean;
  isFeatured: boolean;
  /** Defaults to "approved" when omitted (admin-created faculty). */
  status?: FacultyStatus;
  submittedAt?: Date | null;
  reviewedAt?: Date | null;
  reviewedBy?: string | null;
  rejectionReason?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  pendingChange?: PendingProfileChange | null;
  changeRejectionReason?: string | null;
}

/** One row of the admin "Faculty requests" tab. */
export type FacultyRequestView = {
  id: string;
  name: string;
  qualifications: string[];
  description: string;
  image: { url: string; publicId: string };
  status: FacultyStatus;
  contactEmail: string | null;
  contactPhone: string | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
  /** Last completed form step (0-5). Shows how far a draft has got. */
  draftStep: number;
  /** 0-100: how much of the form is filled in (see draftCompletionPercent). */
  completion: number;
};

/** A faculty record as the draft flow sees it (all statuses, including drafts). Values may be unfinished. */
export type DraftRecord = {
  id: string;
  name: string;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: { url: string; publicId: string } | null;
  isFeatured: boolean;
  subjects: SubjectOfferingItem[];
  chapterIds: string[];
  status: FacultyStatus;
  contactEmail: string | null;
  contactPhone: string | null;
  draftStep: number;
  rejectionHistory: { reason: string; at: Date }[];
  rejectionReason: string | null;
  reviewedAt: Date | null;
};

export type FacultyChapterSlotView = Omit<
  ChapterSlotProps,
  "chapterId" | "pool"
> & {
  id: string;
  isAvailable: boolean;
  chapter: IdNameView;
  pool: IdOnlyView[];
};

export type FacultyView = {
  id: string | null;
  name: string;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: {
    url: string;
    publicId: string;
  };
  isDeleted: boolean;
  isFeatured: boolean;
};

export type FacultySubjectOfferingView = SubjectVariantWithSubjectView & {
  price: number;
};

export interface FacultyFullAdminView extends Omit<FacultyView, "id"> {
  id: string;
  /** Admin only: the tutor's contact details (not shown publicly) */
  contactEmail: string | null;
  contactPhone: string | null;
  /** Time-based slots now come from the FacultySlot collection */
  slots: FacultySlotAdminView[];
  chapterSlots: FacultyChapterSlotView[];
  subjectOffering: FacultySubjectOfferingView[];
}

export type FacultyPopulatedLean = Omit<
  IFaculty,
  "subjectOffering" | "chapterSlots"
> & {
  _id: Types.ObjectId;

  subjectOffering: {
    variantId: {
      _id: Types.ObjectId;
      class: { _id: Types.ObjectId; name: string };
      syllabus: { _id: Types.ObjectId; name: string };
      subject: { _id: Types.ObjectId; name: string };
    };
    price: number;
  }[];

  chapterSlots: {
    _id: Types.ObjectId;
    isAvailable: boolean;
    chapter: { _id: Types.ObjectId; name: string };
    pool: { _id: Types.ObjectId }[];
    poolLimit: number;
    poolCycle?: number;
  }[];
};

export type FacultyChapterSearchFilters = {
  chapterId: string | undefined;
} & AllFiltersBase;

export type FacultyClassAndSyllabusSearchFilters = {
  subjectVariantIds: string[];
  subjectId: string | undefined;
} & AllFiltersBase;

export type FacultyViewForUser = {
  id: string | null;
  name: string;
  qualifications: string[];
  description: string;
  price: number;
  image: string;
};

export type FacultyDetailsViewForUser = FacultyViewForUser & {
  demoClass: string;
  slot: FacultyChapterSlotView | FacultySlotForUser;
};

export type FacultySlotForUser = {
  id: string;
  day: Weekday;
  time: Date;
  isAvailable: boolean;
  pool: IdOnlyView[];
  poolLimit: number;
};

export type SlotMode = "slot" | "chapter";

/** Public faculty profile returned without requiring a slot or chapter context */
export type FacultyPublicProfileView = {
  id: string;
  name: string;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: string;
  /** Only offerings that match the optional classId+syllabusId filter */
  subjectOffering: {
    variantId: string;
    subjectName: string;
    className: string;
    syllabusName: string;
    classId: string;
    syllabusId: string;
    price: number;
  }[];
};

/** Lightweight card view for the landing page's featured-faculty section */
export type FeaturedFacultyView = {
  id: string;
  name: string;
  qualifications: string[];
  description: string;
  image: {
    url: string;
    publicId: string;
  };
};

export interface SetSlotAvailabilityDto {
  slotId: string;
  isAvailable: boolean;
}
