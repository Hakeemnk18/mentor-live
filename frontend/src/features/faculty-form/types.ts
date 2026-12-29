import type { Weekday } from "../../shared/utils/day.utils";
import type { ImagePayload, SubjectVariant, SubjectSlotGroup } from "../../shared/types/faculty.types";

/**
 * One row per time of day (times are shared by all subjects and kept 1 hr apart).
 * `days[variantId]` = the days that subject is taught at this time.
 * Each ticked (subject, day, time) becomes one bookable slot.
 */
export type TimeRow = {
  time: string;                       // HH:mm
  days: Record<string, Weekday[]>;    // variantId → ticked days
};

/**
 * Subjects step: ONE subject in ONE syllabus, taught in several classes.
 * e.g. { State · Mathematics · [8th, 9th, 10th] · ₹400 }.
 */
export type SubjectBlock = {
  id: number;
  syllabusId: string;
  /** subject name (the variant API returns names, one per class) */
  subjectName: string;
  classIds: string[];
  /** fee per hour for every class */
  fee: number;
  /** when on, `fees` has a fee per class */
  customFees: boolean;
  fees: Record<string, number>;
  /** classId → variantId already saved on the tutor (edit mode), so they resolve before the catalog loads */
  known: Record<string, string>;
};

/** syllabusId → classId → subject variants available for that class */
export type SubjectCatalog = Record<string, Record<string, SubjectVariant[]>>;

export type ChapterSlotState = {
  id?: string;
  chapter: string;
  label?: string;
  isAvailable: boolean;
  pool?: unknown[];
};

/** Every step the wizard can show. Each one has its own component in ./components. */
export type StepKey = "profile" | "photo" | "subjects" | "times" | "chapters" | "contact" | "summary";

export type FacultyFormMode = "create" | "edit";

/**
 * What the form asks for. Admin turns everything on; the public sign-up turns it all off.
 * The steps themselves do not change — only which fields and steps are shown.
 */
export type FacultyFormOptions = {
  /** Demo class video link (required). Public sign-up does not ask. */
  demoClass: boolean;
  /** "Show on home page" switch. Admin only. */
  featured: boolean;
  /** Chapter-wise classes step (admin create only). */
  chapters: boolean;
  /** Contact step: email and WhatsApp number (admin and public). */
  contact: boolean;
  /** The phone must pass an OTP check (public sign-up only). Admin enters it without a code. */
  verifyPhone: boolean;
  /** The demo link is shown but may be left empty */
  demoClassOptional?: boolean;
  /** The name cannot be changed */
  lockName?: boolean;
  /** Edit mode: the whole weekly timetable is editable, not only the times of new subjects */
  editSchedule?: boolean;
};

/** The payload the admin create/edit and the public application both send. */
export type FacultySubmitPayload = {
  name: string;
  qualifications: string[];
  description: string;
  /** "" when the form does not ask for it (public sign-up) */
  demoClass: string;
  isFeatured: boolean;
  subjects: { variantId: string; price: number }[];
  image?: ImagePayload;
  /** Per-variant slot groups */
  subjectSlots?: SubjectSlotGroup[];
  chapterSlots?: { chapter: string }[];
  /** Public sign-up only */
  contactEmail?: string;
  contactPhone?: string;
};
