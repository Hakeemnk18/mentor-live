import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { IPhoneVerificationRepository } from "../../phone-verification/repository/phone.verification.repository.interface.js";
import type { ICreateFacultyUseCase } from "./interfaces/create.faculty.use-case.interface.js";
import type { FacultyApplicationDto } from "../dtos/faculty.application.dto.js";
import type { ISubmitFacultyApplicationUseCase } from "./interfaces/submit.faculty.application.use-case.interface.js";

/**
 * Public sign-up: the phone must have passed the code check, and there must be no other open
 * application for it. A re-application must follow a rejected request from the same phone.
 * The profile itself is saved by the same create use case the admin uses, as pending.
 */
@injectable()
export class SubmitFacultyApplicationUseCase implements ISubmitFacultyApplicationUseCase {
  constructor(
    @inject("ICreateFacultyUseCase")
    private readonly _createFacultyUseCase: ICreateFacultyUseCase,

    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,

    @inject("IPhoneVerificationRepository")
    private readonly _phoneVerificationRepo: IPhoneVerificationRepository,
  ) {}

  async execute(dto: FacultyApplicationDto): Promise<string> {
    const { contactEmail, contactPhone, previousRequestId, ...profile } = dto;

    // 1. the phone must have passed the code check
    const verification = await this._phoneVerificationRepo.findByPhoneNumber(contactPhone);
    if (!verification?.isVerified) {
      throw new CustomError(ResponseMessages.PHONE_NOT_VERIFIED, HttpStatusCode.BAD_REQUEST);
    }

    // 2. only one open application per phone
    const open = await this._facultyRepository.findPendingApplicationByPhone(contactPhone);
    if (open) {
      throw new CustomError(ResponseMessages.FACULTY_APPLICATION_ALREADY_PENDING, HttpStatusCode.CONFLICT);
    }

    // 3. a re-application must follow a rejected request from the same phone
    if (previousRequestId) {
      const previous = await this._facultyRepository.findById(previousRequestId);
      if (!previous || previous.status !== "rejected" || previous.contactPhone !== contactPhone) {
        throw new CustomError(ResponseMessages.FACULTY_APPLICATION_NOT_REAPPLYABLE, HttpStatusCode.BAD_REQUEST);
      }
    }

    // 4. same validation and save as the admin create, but pending and with contact details
    return this._createFacultyUseCase.execute(
      { ...profile, isFeatured: false },
      { status: "pending", contactEmail, contactPhone, previousRequestId },
    );
  }
}
