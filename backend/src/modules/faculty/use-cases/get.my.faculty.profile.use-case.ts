import { inject, injectable } from "tsyringe";
import type { IUserRepository } from "../../user/repositories/user.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { IGetFacultyDetailsUseCase } from "./interfaces/get.faculty.details.use-case.interface.js";
import type { IGetMyFacultyProfileUseCase, MyFacultyProfileView } from "./interfaces/get.my.faculty.profile.use-case.interface.js";
import { loadMyFaculty } from "../utils/load.my.faculty.js";

/**
 * The logged-in tutor's own profile, with subject names for the edit form.
 * No contact phone or review notes are returned.
 */
@injectable()
export class GetMyFacultyProfileUseCase implements IGetMyFacultyProfileUseCase {
  constructor(
    @inject("IUserRepository") private readonly _userRepository: IUserRepository,
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject("IGetFacultyDetailsUseCase") private readonly _detailsUseCase: IGetFacultyDetailsUseCase,
  ) {}

  async execute(userId: string): Promise<MyFacultyProfileView> {
    const faculty = await loadMyFaculty(this._userRepository, this._facultyRepository, userId);
    const details = await this._detailsUseCase.execute(faculty.id!);

    return {
      id: faculty.id!,
      name: faculty.name,
      status: faculty.status,
      rejectionReason: faculty.rejectionReason ?? null,
      qualifications: faculty.qualifications,
      description: faculty.description,
      demoClass: faculty.demoClass,
      image: faculty.image ?? null,
      subjects: details.subjectOffering.map((o) => ({
        variantId: o.id,
        subjectName: o.subject.name,
        className: o.class.name,
        syllabusName: o.syllabus.name,
        price: o.price,
      })),
      pendingFees: (faculty.pendingFees?.prices ?? []).map((p) => ({ variantId: p.variantId, price: p.price })),
      pendingSince: faculty.pendingFees?.submittedAt?.toISOString() ?? null,
      feeChangeRejectionReason: faculty.feeChangeRejectionReason,
    };
  }
}
