import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import type { IUserRepository } from "../../user/repositories/user.repository.interface.js";
import type { ISubjectVariantRepository } from "../../subject-variant/repositories/subject.variant.repository.interface.js";
import type { IFacultySlotRepository } from "../../faculty-slot/repository/faculty.slot.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import { Faculty } from "../entities/faculty.entity.js";
import type { MyFacultyUpdateDto } from "../dtos/my.faculty.dto.js";
import { loadMyFaculty } from "../utils/load.my.faculty.js";
import { buildProfileChange, sameChange } from "../utils/profile.change.js";
import type { IUpdateMyFacultyUseCase } from "./interfaces/update.my.faculty.use-case.interface.js";

/**
 * Tutor edits their own profile. Text, photo and demo class change at once. Subject, fee and
 * class time changes are stored as pending and do not touch the live profile until admin approves.
 */
@injectable()
export class UpdateMyFacultyUseCase implements IUpdateMyFacultyUseCase {
  constructor(
    @inject("IUserRepository") private readonly _userRepository: IUserRepository,
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject("IFacultySlotRepository") private readonly _slotRepository: IFacultySlotRepository,
    @inject("ISubjectVariantRepository") private readonly _variantRepository: ISubjectVariantRepository,
  ) {}

  async execute(userId: string, dto: MyFacultyUpdateDto): Promise<{ needsApproval: boolean }> {
    const faculty = await loadMyFaculty(this._userRepository, this._facultyRepository, userId);

    const updated = new Faculty({
      ...faculty,
      qualifications: dto.qualifications ?? faculty.qualifications,
      description: dto.description ?? faculty.description,
      demoClass: dto.demoClass ?? faculty.demoClass,
      image: dto.image ?? faculty.image,
    });
    // only text, photo or video: a waiting request stays as it is
    if (!dto.subjects || !dto.subjectSlots) {
      await this._facultyRepository.save(updated);
      return { needsApproval: false };
    }

    const change = buildProfileChange({
      offering: faculty.subjectOffering,
      liveSlots: await this._slotRepository.findAllByFaculty(faculty.id!),
      subjects: dto.subjects,
      slots: dto.subjectSlots.flatMap((g) => g.times.map((t) => ({ variantId: g.variantId, ...t }))),
    });
    await this.assertVariantsExist(change?.addedSubjects.map((s) => s.variantId) ?? []);

    // saving again without touching the request keeps its original date in the admin queue
    const previous = faculty.pendingChange;
    const submittedAt = change && previous && sameChange(change, previous) ? previous.submittedAt : new Date();

    await this._facultyRepository.save(updated.requestChange(change && { ...change, submittedAt }));
    return { needsApproval: !!change };
  }

  private async assertVariantsExist(variantIds: string[]): Promise<void> {
    for (const id of variantIds) {
      const variant = await this._variantRepository.findById(id);
      if (!variant || variant.isDeleted) {
        throw new CustomError(ResponseMessages.SUBJECT_VARIANT_NOT_FOUND, HttpStatusCode.NOT_FOUND);
      }
    }
  }
}
