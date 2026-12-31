import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { validateOnCreate } from "../../../core/utils/validate.time.slot.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { IFacultySlotRepository } from "../../faculty-slot/repository/faculty.slot.repository.interface.js";
import type { ISubjectVariantRepository } from "../../subject-variant/repositories/subject.variant.repository.interface.js";
import type { IChapterRepository } from "../../chapter/repositories/chapter.repository.interface.js";
import type { IPhoneVerificationRepository } from "../../phone-verification/repository/phone.verification.repository.interface.js";
import { FacultyApplicationSchema } from "../dtos/faculty.application.dto.js";
import { CreateFacultySchema } from "../dtos/create.faculty.dto.js";
import { hasRecentPhoneProof } from "../utils/phone.proof.js";
import { toSubmitInput } from "../utils/draft.fields.js";
import type { DraftRecord } from "../types/faculty.type.js";
import { FacultyAccountService } from "../services/faculty.account.service.js";
import type { Weekday } from "../../../core/shared/type/weekday.type.js";

/** The parts of a valid profile that are also checked against the database. */
type ProfileDto = {
  name: string;
  isFeatured?: boolean | undefined;
  subjects: { variantId: string; price: number }[];
  subjectSlots: { variantId: string; times: { day: Weekday; time: Date }[] }[];
  chapterSlots?: { chapter: string }[] | undefined;
};

/**
 * Submit a draft. Its values are already in the record, so the full rules run on the saved record
 * and only the status changes: pending (public) or approved (admin).
 */
@injectable()
export class SubmitFacultyDraftUseCase {
  constructor(
    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,

    @inject("IFacultySlotRepository")
    private readonly _facultySlotRepository: IFacultySlotRepository,

    @inject("ISubjectVariantRepository")
    private readonly _subjectVariantRepository: ISubjectVariantRepository,

    @inject("IChapterRepository")
    private readonly _chapterRepository: IChapterRepository,

    @inject("IPhoneVerificationRepository")
    private readonly _phoneVerificationRepo: IPhoneVerificationRepository,

    @inject(FacultyAccountService)
    private readonly _accountService: FacultyAccountService,
  ) {}

  /**
   * Public tutor: the phone must have a recent OTP check. Status becomes pending.
   * A rejected request is sent again the same way; its earlier reason moves to the history.
   */
  async submitPublic(phoneNumber: string): Promise<string> {
    const verification = await this._phoneVerificationRepo.findByPhoneNumber(phoneNumber);
    if (!hasRecentPhoneProof(verification)) {
      throw new CustomError(ResponseMessages.PHONE_PROOF_EXPIRED, HttpStatusCode.FORBIDDEN);
    }

    const record = await this._facultyRepository.findDraftRecordByPhone(phoneNumber);
    if (!record) throw new CustomError(ResponseMessages.FACULTY_DRAFT_NOT_FOUND, HttpStatusCode.NOT_FOUND);
    const wasRejected = record.status === "rejected";
    if (record.status !== "draft" && !wasRejected) {
      throw new CustomError(ResponseMessages.FACULTY_NOT_DRAFT, HttpStatusCode.BAD_REQUEST);
    }

    const parsed = FacultyApplicationSchema.parse({
      ...(await this.savedProfile(record)),
      contactEmail: record.contactEmail,
      contactPhone: record.contactPhone,
    });
    await this.assertCanSubmit(record.id, parsed);

    const set: Record<string, unknown> = { status: "pending", submittedAt: new Date(), draftStep: 0, isFeatured: false };
    if (wasRejected) {
      set.rejectionHistory = [
        ...record.rejectionHistory,
        { reason: record.rejectionReason ?? "", at: record.reviewedAt ?? new Date() },
      ];
    }
    await this._facultyRepository.updateRecordFields(
      record.id,
      set,
      wasRejected ? ["rejectionReason", "reviewedAt", "reviewedBy"] : [],
    );
    return record.id;
  }

  /** Admin: no OTP. Status becomes approved. Optionally creates the tutor login. */
  async submitAdmin(id: string, createLogin: boolean): Promise<{ id: string; setPasswordUrl: string | null }> {
    const record = await this._facultyRepository.findDraftRecordById(id);
    if (!record) throw new CustomError(ResponseMessages.FACULTY_DRAFT_NOT_FOUND, HttpStatusCode.NOT_FOUND);
    if (record.status !== "draft") throw new CustomError(ResponseMessages.FACULTY_NOT_DRAFT, HttpStatusCode.BAD_REQUEST);
    if (createLogin && !record.contactEmail) {
      throw new CustomError(ResponseMessages.FACULTY_LOGIN_NEEDS_EMAIL, HttpStatusCode.BAD_REQUEST);
    }

    const parsed = CreateFacultySchema.parse(await this.savedProfile(record));
    await this.assertCanSubmit(id, parsed);
    await this._facultyRepository.updateRecordFields(id, { status: "approved", draftStep: 0 });

    let setPasswordUrl: string | null = null;
    if (createLogin) {
      const faculty = await this._facultyRepository.findById(id);
      if (faculty) setPasswordUrl = await this._accountService.createSetPasswordLink(faculty);
    }
    return { id, setPasswordUrl };
  }

  private async savedProfile(record: DraftRecord) {
    return toSubmitInput(record, await this._facultySlotRepository.findAllByFaculty(record.id));
  }

  /** The checks that need the database. Nothing is written here. */
  private async assertCanSubmit(id: string, profile: ProfileDto): Promise<void> {
    const name = profile.name.trim();

    // home-page cap (max 8), same rule as the admin create
    if (profile.isFeatured) {
      const featuredCount = await this._facultyRepository.countFeatured();
      if (featuredCount >= 8) {
        throw new CustomError(ResponseMessages.FACULTY_FEATURED_LIMIT_REACHED, HttpStatusCode.BAD_REQUEST);
      }
    }

    // another live faculty with this name blocks the submit (drafts do not count)
    const sameName = await this._facultyRepository.findOtherLiveByName(name, id);
    if (sameName) throw new CustomError(ResponseMessages.FACULTY_ALREADY_EXISTS, HttpStatusCode.BAD_REQUEST);

    for (const offering of profile.subjects) {
      const variant = await this._subjectVariantRepository.findById(offering.variantId);
      if (!variant || variant.isDeleted) {
        throw new CustomError(ResponseMessages.SUBJECT_VARIANT_NOT_FOUND, HttpStatusCode.NOT_FOUND);
      }
    }
    for (const slot of profile.chapterSlots ?? []) {
      const chapter = await this._chapterRepository.findById(slot.chapter);
      if (!chapter || chapter.isDeleted) {
        throw new CustomError(ResponseMessages.CHAPTER_NOT_FOUND, HttpStatusCode.NOT_FOUND);
      }
    }
    for (const group of profile.subjectSlots) {
      if (!validateOnCreate(group.times)) {
        throw new CustomError(ResponseMessages.SLOT_TIME_NOT_VALID, HttpStatusCode.BAD_REQUEST);
      }
    }
  }
}
