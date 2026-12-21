import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import type { IEmailService } from "../../../core/ports/email.service.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { Faculty } from "../entities/faculty.entity.js";
import { feeChangeApprovedEmail, feeChangeRejectedEmail } from "../utils/faculty.review.email.js";
import type { IReviewFeeChangeUseCase } from "./interfaces/fee.change.use-case.interface.js";

/** Admin accepts or declines a tutor's fee change. The tutor is emailed either way. */
@injectable()
export class ReviewFeeChangeUseCase implements IReviewFeeChangeUseCase {
  constructor(
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject("IEmailService") private readonly _emailService: IEmailService,
  ) {}

  async approve(facultyId: string): Promise<void> {
    const faculty = await this.loadOrFail(facultyId);
    const updated = faculty.approveFeeChange();
    await this._facultyRepository.save(updated);
    const mail = feeChangeApprovedEmail(updated.name);
    await this.notify(updated, mail.subject, mail.text);
  }

  async reject(facultyId: string, reason: string): Promise<void> {
    const faculty = await this.loadOrFail(facultyId);
    const updated = faculty.rejectFeeChange(reason);
    await this._facultyRepository.save(updated);
    const mail = feeChangeRejectedEmail(updated.name, reason);
    await this.notify(updated, mail.subject, mail.text);
  }

  private async loadOrFail(facultyId: string): Promise<Faculty> {
    const faculty = await this._facultyRepository.findById(facultyId);
    if (!faculty || faculty.isDeleted) {
      throw new CustomError(ResponseMessages.FACULTY_NOT_FOUND, HttpStatusCode.NOT_FOUND);
    }
    return faculty;
  }

  /** The decision is saved already, so an email failure does not undo it. */
  private async notify(faculty: Faculty, subject: string, text: string): Promise<void> {
    if (!faculty.contactEmail) return;
    try {
      await this._emailService.send({ to: faculty.contactEmail, subject, text });
    } catch (error) {
      console.log(`[Fee change] email to ${faculty.contactEmail} failed:`, error);
    }
  }
}
