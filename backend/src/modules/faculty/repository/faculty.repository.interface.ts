import type { ClientSession } from "mongoose";
import type { AcademicListFiltersBase } from "../../../core/shared/type/find.all.with.filters.js";
import type { AddChapterSlotRequestDto } from "../dtos/add.chapter.dto.js";
import { Faculty } from "../entities/faculty.entity.js";
import type { DraftRecord, FacultyRequestView } from "../types/faculty.type.js";
import type { FacultyStatus } from "../infrastructure/faculty.public.filter.js";
import type { ContactRecord } from "../utils/contact.clash.js";
import type {
  ChapterSlotProps,
  FacultyChapterSearchFilters,
  FacultyClassAndSyllabusSearchFilters,
  FacultyDetailsViewForUser,
  FacultyFullAdminView,
  FacultyPublicProfileView,
  FacultyView,
  FacultyViewForUser,
  FeaturedFacultyView,
} from "../types/faculty.type.js";
import type { RemoveUserFromPoolDto } from "../../booking/dto/remove.student.from.pooling.dto.js";

export interface IFacultyRepository {
  create(facultyEntity: Faculty): Promise<Faculty>;
  findById(id: string): Promise<Faculty | null>;
  /** Live faculties with a profile change waiting for admin */
  findPendingProfileChanges(): Promise<Faculty[]>;
  findByName(name: string): Promise<Faculty | null>;

  /** Same name, not deleted and not rejected (a rejected request may be re-applied). */
  findActiveByName(name: string): Promise<Faculty | null>;

  /** A pending sign-up already submitted with this phone number. */
  findPendingApplicationByPhone(phone: string): Promise<Faculty | null>;

  /** The newest rejected sign-up from this phone number (the one a re-application replaces). */
  findLatestRejectedApplicationByPhone(phone: string): Promise<Faculty | null>;

  /** The one record that uses this phone, whatever its status (null if none). */
  findDraftRecordByPhone(phone: string): Promise<DraftRecord | null>;
  findDraftRecordById(id: string): Promise<DraftRecord | null>;

  /** Creates a record in draft status. Returns its id. */
  createDraftRecord(fields: Record<string, unknown>): Promise<string>;

  /** Every record (any status, inactive included) that uses this phone or this email. */
  findRecordsWithContact(phone: string | null, email: string | null): Promise<ContactRecord[]>;

  /** Removes drafts not updated since `olderThan`. Returns how many were removed. */
  deleteStaleDrafts(olderThan: Date): Promise<number>;

  /** Sets fields and removes the listed ones (used to save drafts and to finish a submit). */
  updateRecordFields(id: string, set: Record<string, unknown>, unset?: string[]): Promise<void>;

  /** Another live faculty (not this id, not rejected, not a draft) with the same name. */
  findOtherLiveByName(name: string, excludeId: string | null): Promise<Faculty | null>;
  save(facultyEntity: Faculty): Promise<Faculty>;
  findAllFacultyForAdmin(
    allDoc: AcademicListFiltersBase,
  ): Promise<{ data: FacultyView[]; total: number }>;
  findFacultyFullByIdForAdmin(id: string): Promise<FacultyFullAdminView | null>;
  findFacultyByChapter(
    dto: FacultyChapterSearchFilters,
  ): Promise<FacultyViewForUser[]>;
  findFacultyByClassAndSyllabus(
    dto: FacultyClassAndSyllabusSearchFilters,
  ): Promise<FacultyViewForUser[]>;
  findFacultyFullByIdAndChapter(
    facultyId: string,
    chapterId: string,
  ): Promise<FacultyDetailsViewForUser | null>;

  /**
   * Find faculty details + a specific slot from FacultySlotCollection.
   * variantId is required so we can look up the correct price.
   */
  findFacultyWithSlot(
    facultyId: string,
    slotId: string,
    variantId: string,
  ): Promise<FacultyDetailsViewForUser | null>;

  /**
   * Find faculty details + its first available slot for a given variant.
   */
  findFacultyWithFirstAvailableSlot(
    facultyId: string,
    variantId: string,
  ): Promise<FacultyDetailsViewForUser | null>;

  getChapterSlot(
    facultyId: string,
    chapterId: string,
  ): Promise<ChapterSlotProps | null>;

  addToChapterSlotPool(
    facultyId: string,
    chapterSlotId: string,
    studentId: string,
    session?: ClientSession,
  ): Promise<void>;

  findFacultyByQuery(query: Record<string, any>): Promise<Faculty | null>;

  addChapterSlots(
    facultyId: string,
    slots: AddChapterSlotRequestDto,
  ): Promise<void>;

  consumeChapterSlot(
    facultyId: string,
    chapterId: string,
    session: ClientSession,
  ): Promise<void>;

  removeUserFromPool(
    params: RemoveUserFromPoolDto,
    session: ClientSession,
  ): Promise<void>;

  setChapterSlotAvailability(
    facultyId: string,
    chapterId: string,
    isAvailable: boolean,
  ): Promise<void>;

  /**
   * Public profile: basic faculty info + subject offerings.
   * Optionally filtered to offerings matching classId+syllabusId.
   */
  findFacultyPublicProfile(
    id: string,
    classId?: string,
    syllabusId?: string,
  ): Promise<FacultyPublicProfileView | null>;

  /**
   * Count faculty currently marked as featured (excluding the given id, if any).
   * Used to enforce the max-8 featured faculty limit on create/edit.
   */
  countFeatured(excludeId?: string): Promise<number>;

  /** Active, non-deleted faculty marked as featured — for the landing page. */
  findFeatured(limit: number): Promise<FeaturedFacultyView[]>;

  /** Admin "Faculty requests" page: open requests (draft, pending, rejected), newest first. */
  findRequests(params: { page: number; limit: number }): Promise<{ data: FacultyRequestView[]; total: number }>;

  getFacultyCountInRange(startDate: Date, endDate: Date): Promise<number>;
  getDailyFacultyKpiStats(
    startDate: Date,
    endDate: Date,
  ): Promise<{ _id: string; count: number }[]>;
}
