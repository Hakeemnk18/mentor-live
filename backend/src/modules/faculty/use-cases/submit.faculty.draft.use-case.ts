import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { sortByDayAndTime, validateOnCreate } from "../../../core/utils/validate.time.slot.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { IFacultySlotRepository } from "../../faculty-slot/repository/faculty.slot.repository.interface.js";
import type { ISubjectVariantRepository } from "../../subject-variant/repositories/subject.variant.repository.interface.js";
import type { IChapterRepository } from "../../chapter/repositories/chapter.repository.interface.js";
import type { IPhoneVerificationRepository } from "../../phone-verification/repository/phone.verification.repository.interface.js";
import { FacultyApplicationSchema } from "../dtos/faculty.application.dto.js";
import { CreateFacultySchema } from "../dtos/create.faculty.dto.js";
import { hasRecentPhoneProof } from "../utils/phone.proof.js";
import { throwIfDuplicateContact } from "../utils/duplicate.error.js";
import { FacultyAccountService } from "../services/faculty.account.service.js";
import type { Weekday } from "../../../core/shared/type/weekday.type.js";

/** The full profile after the rules have passed. Same shape for public and admin. */
type ProfileDto = {
  name: string;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: { url: string; publicId: string };
  isFeatured?: boolean | undefined;
  subjects: { variantId: string; price: number }[];
  subjectSlots: { variantId: string; times: { day: Weekday; time: Date }[] }[];
  chapterSlots?: { chapter: string }[] | undefined;
};

/**
 * Submit a draft. The full rules run here (not on save). On success the same record is updated,
 * its class times are rebuilt, and it moves to pending (public) or approved (admin).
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

  /** Public tutor: the phone must have a recent OTP check. Status becomes pending. */
  async submitPublic(phoneNumber: string): Promise<string> {
    const verification = await this._phoneVerificationRepo.findByPhoneNumber(phoneNumber);
    if (!hasRecentPhoneProof(verification)) {
      throw new CustomError(ResponseMessages.PHONE_PROOF_EXPIRED, HttpStatusCode.FORBIDDEN);
    }

    const record = await this._facultyRepository.findDraftRecordByPhone(phoneNumber);
    if (!record) throw new CustomError(ResponseMessages.FACULTY_DRAFT_NOT_FOUND, HttpStatusCode.NOT_FOUND);
    if (record.status !== "draft") throw new CustomError(ResponseMessages.FACULTY_NOT_DRAFT, HttpStatusCode.BAD_REQUEST);

    const parsed = FacultyApplicationSchema.parse({
      ...(record.draftData ?? {}),
      demoClass: (record.draftData?.demoClass as string | undefined) ?? "",
      contactEmail: record.contactEmail,
      contactPhone: record.contactPhone,
    });
    const { contactEmail: _email, contactPhone: _phone, ...profile } = parsed;

    await this.write(record.id, { ...profile, isFeatured: false }, { status: "pending", submittedAt: new Date() });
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

    const parsed = CreateFacultySchema.parse({
      ...(record.draftData ?? {}),
      demoClass: (record.draftData?.demoClass as string | undefined) ?? "",
    });

    await this.write(id, parsed, { status: "approved" });

    let setPasswordUrl: string | null = null;
    if (createLogin) {
      const faculty = await this._facultyRepository.findById(id);
      if (faculty) setPasswordUrl = await this._accountService.createSetPasswordLink(faculty);
    }
    return { id, setPasswordUrl };
  }

  /** Checks everything, then writes the record and rebuilds its class times. */
  private async write(
    id: string,
    profile: ProfileDto,
    status: { status: "pending" | "approved"; submittedAt?: Date },
  ): Promise<void> {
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

    if (await this._facultySlotRepository.hasBookingsForFaculty(id)) {
      throw new CustomError(ResponseMessages.FACULTY_HAS_BOOKINGS, HttpStatusCode.CONFLICT);
    }

    const set: Record<string, unknown> = {
      name,
      qualifications: profile.qualifications,
      description: profile.description,
      demoClass: profile.demoClass,
      image: profile.image,
      subjectOffering: profile.subjects.map((s) => ({ variantId: s.variantId, price: s.price })),
      chapterSlots: (profile.chapterSlots ?? []).map((s) => ({
        chapter: s.chapter,
        isAvailable: true,
        pool: [],
        poolLimit: 5,
        poolCycle: 1,
      })),
      isFeatured: profile.isFeatured ?? false,
      status: status.status,
      draftStep: 0,
    };
    if (status.submittedAt) set.submittedAt = status.submittedAt;

    try {
      // a pending request keeps its form values: if admin rejects it, the tutor corrects them instead of
      // typing everything again. They are cleared on approval.
      await this._facultyRepository.updateRecordFields(id, set, status.status === "approved" ? ["draftData"] : []);
    } catch (error) {
      throwIfDuplicateContact(error);
      throw error;
    }

    // Old class times are replaced. Safe: the check above found no bookings on this faculty.
    await this._facultySlotRepository.deleteAllByFaculty(id);
    const slotsToCreate = profile.subjectSlots.flatMap((group) =>
      sortByDayAndTime(group.times).map((s) => ({
        facultyId: id,
        variantId: group.variantId,
        day: s.day,
        time: new Date(s.time),
      })),
    );
    await this._facultySlotRepository.createMany(slotsToCreate);
  }
}
