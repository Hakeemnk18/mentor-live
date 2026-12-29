import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError } from "../../../core/errors/custom.error.js";
import type { ImageValue } from "../../../core/shared/type/image.type.js";
import { FACULTY_STATUS, HIDDEN_STATUSES, type FacultyStatus } from "../infrastructure/faculty.public.filter.js";
import type {
  ChapterSlotProps,
  FacultyProps,
  PendingProfileChange,
  SubjectOfferingItem,
} from "../types/faculty.type.js";

export class Faculty {
  public readonly id: string | null;
  public readonly name: string;
  public readonly qualifications: string[];
  public readonly description: string;
  public readonly demoClass: string;
  public readonly image: ImageValue;
  public readonly subjectOffering: SubjectOfferingItem[];
  public readonly chapterSlots: ChapterSlotProps[];
  public readonly isDeleted: boolean;
  public readonly isFeatured: boolean;
  public readonly status: FacultyStatus;
  public readonly submittedAt: Date | null;
  public readonly reviewedAt: Date | null;
  public readonly reviewedBy: string | null;
  public readonly rejectionReason: string | null;
  public readonly contactEmail: string | null;
  public readonly contactPhone: string | null;
  public readonly previousRequestId: string | null;
  /** Subject, fee and time changes from the tutor, waiting for admin (nothing is live until approved) */
  public readonly pendingChange: PendingProfileChange | null;
  public readonly changeRejectionReason: string | null;

  constructor(props: FacultyProps) {
    this.id = props.id;
    this.name = props.name;
    this.qualifications = props.qualifications;
    this.description = props.description;
    this.demoClass = props.demoClass;
    this.image = props.image;
    this.subjectOffering = props.subjectOffering;
    this.chapterSlots = props.chapterSlots;
    this.isDeleted = props.isDeleted;
    this.isFeatured = props.isFeatured;
    this.status = props.status ?? FACULTY_STATUS.APPROVED;
    this.submittedAt = props.submittedAt ?? null;
    this.reviewedAt = props.reviewedAt ?? null;
    this.reviewedBy = props.reviewedBy ?? null;
    this.rejectionReason = props.rejectionReason ?? null;
    this.contactEmail = props.contactEmail ?? null;
    this.contactPhone = props.contactPhone ?? null;
    this.previousRequestId = props.previousRequestId ?? null;
    this.pendingChange = props.pendingChange ?? null;
    this.changeRejectionReason = props.changeRejectionReason ?? null;
  }

  /* ---------- Status ---------- */

  isActive(): boolean {
    return !this.isDeleted;
  }

  /** Visible on the website and bookable. Mirrors publicFacultyFilter(). */
  isPublic(): boolean {
    return !this.isDeleted && !HIDDEN_STATUSES.includes(this.status);
  }

  /** Only a pending request can be reviewed; approved or rejected ones are final. */
  isPendingReview(): boolean {
    return this.status === FACULTY_STATUS.PENDING;
  }

  approve(reviewerId: string, at: Date): Faculty {
    if (!this.isPendingReview()) {
      throw new CustomError(ResponseMessages.FACULTY_NOT_PENDING, HttpStatusCode.BAD_REQUEST);
    }
    return new Faculty({
      ...this,
      status: FACULTY_STATUS.APPROVED,
      reviewedAt: at,
      reviewedBy: reviewerId,
      rejectionReason: null,
    });
  }

  reject(reviewerId: string, reason: string, at: Date): Faculty {
    if (!this.isPendingReview()) {
      throw new CustomError(ResponseMessages.FACULTY_NOT_PENDING, HttpStatusCode.BAD_REQUEST);
    }
    return new Faculty({
      ...this,
      status: FACULTY_STATUS.REJECTED,
      reviewedAt: at,
      reviewedBy: reviewerId,
      rejectionReason: reason,
    });
  }

  markAsDeleted(): Faculty {
    return { ...this, isDeleted: true };
  }

  markAsUnblocked(): Faculty {
    return { ...this, isDeleted: false };
  }

  /* ---------- Subject offering helpers ---------- */

  teachesVariant(variantId: string): boolean {
    return this.subjectOffering.some((s) => s.variantId === variantId);
  }

  /* ---------- Subject, fee and time changes (tutor asks, admin decides) ---------- */

  /** Replaces whatever was waiting before. `null` = nothing needs approval. */
  requestChange(change: PendingProfileChange | null): Faculty {
    return new Faculty({ ...this, pendingChange: change, changeRejectionReason: null });
  }

  /** Admin accepts: fees and subjects become live. Class times are applied by the review use case. */
  approveChange(): Faculty {
    const change = this.requirePendingChange();
    const newPrice = new Map(change.prices.map((p) => [p.variantId, p.price]));
    const removed = new Set(change.removedVariantIds);
    const kept = this.subjectOffering
      .filter((s) => !removed.has(s.variantId))
      .map((s) => ({ variantId: s.variantId, price: newPrice.get(s.variantId) ?? s.price }));
    const added = change.addedSubjects.filter((a) => !this.teachesVariant(a.variantId));
    return new Faculty({
      ...this,
      subjectOffering: [...kept, ...added],
      pendingChange: null,
      changeRejectionReason: null,
    });
  }

  /** Admin declines: the live profile stays, the reason is shown to the tutor. */
  rejectChange(reason: string): Faculty {
    this.requirePendingChange();
    return new Faculty({ ...this, pendingChange: null, changeRejectionReason: reason });
  }

  private requirePendingChange(): PendingProfileChange {
    if (!this.pendingChange) {
      throw new CustomError(ResponseMessages.FACULTY_NO_PENDING_CHANGE, HttpStatusCode.BAD_REQUEST);
    }
    return this.pendingChange;
  }

  /* ---------- Profile update ---------- */

  updateProfile(props: {
    name: string;
    qualifications: string[];
    description: string;
    demoClass: string;
    image: ImageValue;
    subjectOffering: SubjectOfferingItem[];
    isFeatured: boolean;
  }): Faculty {
    return {
      ...this,
      name: props.name,
      qualifications: props.qualifications,
      description: props.description,
      demoClass: props.demoClass,
      image: props.image,
      subjectOffering: props.subjectOffering,
      isFeatured: props.isFeatured,
    };
  }

  /* ---------- Chapter slots ---------- */

  getAvailableChapterSlots(): ChapterSlotProps[] {
    return this.chapterSlots.filter((slot) => slot.isAvailable);
  }

  addChapterSlots(newChapterSlots: { chapter: string }[]): Faculty {
    const existingChapters = new Set(this.chapterSlots.map((s) => s.chapterId));

    const slotsToAdd = newChapterSlots.map((slot) => {
      if (existingChapters.has(slot.chapter)) {
        throw new CustomError(
          ResponseMessages.CHAPTER_SLOT_ALREADY_EXIST,
          HttpStatusCode.BAD_REQUEST,
        );
      }

      existingChapters.add(slot.chapter);

      return {
        chapterId: slot.chapter,
        isAvailable: true,
        pool: [],
        poolLimit: 5,
      };
    });

    return {
      ...this,
      chapterSlots: [...this.chapterSlots, ...slotsToAdd],
    };
  }
}
