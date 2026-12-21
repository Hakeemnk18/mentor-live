import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import type { IUserRepository } from "../../user/repositories/user.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import { Faculty } from "../entities/faculty.entity.js";
import type { MyFacultyUpdateDto } from "../dtos/my.faculty.dto.js";
import { loadMyFaculty } from "../utils/load.my.faculty.js";
import type { IUpdateMyFacultyUseCase } from "./interfaces/update.my.faculty.use-case.interface.js";

/**
 * Tutor edits their own profile. Text and photo change at once. Fee changes are stored as
 * pending and do not change the live fees until admin approves them.
 */
@injectable()
export class UpdateMyFacultyUseCase implements IUpdateMyFacultyUseCase {
  constructor(
    @inject("IUserRepository") private readonly _userRepository: IUserRepository,
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
  ) {}

  async execute(userId: string, dto: MyFacultyUpdateDto): Promise<void> {
    const faculty = await loadMyFaculty(this._userRepository, this._facultyRepository, userId);

    // the subject list must be the same set as today (adding or removing needs the admin flow)
    const liveIds = new Set(faculty.subjectOffering.map((s) => s.variantId));
    const sentIds = new Set(dto.subjects.map((s) => s.variantId));
    const sameSet = liveIds.size === sentIds.size && [...sentIds].every((id) => liveIds.has(id));
    if (!sameSet) {
      throw new CustomError(ResponseMessages.FACULTY_SUBJECTS_LOCKED, HttpStatusCode.BAD_REQUEST);
    }

    const updated = new Faculty({
      ...faculty,
      qualifications: dto.qualifications,
      description: dto.description,
      demoClass: dto.demoClass,
      image: dto.image ?? faculty.image,
    }).requestFeeChange(
      dto.subjects.map((s) => ({ variantId: s.variantId, price: s.price })),
      new Date(),
    );

    await this._facultyRepository.save(updated);
  }
}
