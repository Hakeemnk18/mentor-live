import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import type { IEmailService } from "../../../core/ports/email.service.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { Faculty } from "../entities/faculty.entity.js";
import { facultyApprovedEmail, facultyRejectedEmail } from "../utils/faculty.review.email.js";
import type { IReviewFacultyRequestUseCase } from "./interfaces/review.faculty.request.use-case.interface.js";
import { FacultyAccountService, frontendBase } from "../services/faculty.account.service.js";

/**
 * Admin accepts or rejects a sign-up request. The rules (only a pending request can be
 * reviewed) live in the Faculty entity; this class loads, saves and tells the tutor.
 */
@injectable()
export class ReviewFacultyRequestUseCase implements IReviewFacultyRequestUseCase {
  constructor(
    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,

    @inject("IEmailService")
    private readonly _emailService: IEmailService,

    @inject(FacultyAccountService)
    private readonly _accountService: FacultyAccountService,
  ) {}

  async approve(facultyId: string, reviewerId: string): Promise<void> {
    const faculty = await this.loadOrFail(facultyId);
    const approved = faculty.approve(reviewerId, new Date());
    // Creates the tutor login first, so an email clash stops the approval before anything is saved
    const setPasswordUrl = approved.contactEmail
      ? await this._accountService.createSetPasswordLink(approved)
      : null;
    await this._facultyRepository.save(approved);
    // the saved form is only needed while the request can still be corrected
    await this._facultyRepository.updateRecordFields(facultyId, { draftStep: 0 }, ["draftData"]);

    const mail = facultyApprovedEmail(approved.name, setPasswordUrl);
    await this.notify(approved, mail.subject, mail.text);
  }

  async reject(facultyId: string, reviewerId: string, reason: string): Promise<void> {
    const faculty = await this.loadOrFail(facultyId);
    const rejected = faculty.reject(reviewerId, reason, new Date());
    await this._facultyRepository.save(rejected);

    const mail = facultyRejectedEmail(rejected.name, reason, `${frontendBase()}/join-as-faculty`);
    await this.notify(rejected, mail.subject, mail.text);
  }

  private async loadOrFail(facultyId: string): Promise<Faculty> {
    const faculty = await this._facultyRepository.findById(facultyId);
    if (!faculty) {
      throw new CustomError(ResponseMessages.FACULTY_NOT_FOUND, HttpStatusCode.NOT_FOUND);
    }
    return faculty;
  }

  /**
   * The review is already saved, so an email failure must not fail the request.
   * Admin-created faculty have no contact email, so there is nobody to notify.
   */
  private async notify(faculty: Faculty, subject: string, text: string): Promise<void> {
    if (!faculty.contactEmail) {
      console.log(`[Faculty review] ${faculty.name} has no contact email; no email sent`);
      return;
    }
    try {
      await this._emailService.send({ to: faculty.contactEmail, subject, text });
    } catch (error) {
      console.log(`[Faculty review] email to ${faculty.contactEmail} failed:`, error);
    }
  }
}
