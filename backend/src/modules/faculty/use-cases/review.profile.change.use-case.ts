import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import type { IEmailService } from "../../../core/ports/email.service.interface.js";
import type { IFacultySlotRepository } from "../../faculty-slot/repository/faculty.slot.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { Faculty } from "../entities/faculty.entity.js";
import { profileChangeApprovedEmail, profileChangeRejectedEmail } from "../utils/faculty.review.email.js";
import { planSlotChange } from "../utils/slot.change.plan.js";
import type { IReviewProfileChangeUseCase } from "./interfaces/profile.change.use-case.interface.js";

/** Admin accepts or declines a tutor's change. The tutor is emailed either way. */
@injectable()
export class ReviewProfileChangeUseCase implements IReviewProfileChangeUseCase {
  constructor(
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject("IFacultySlotRepository") private readonly _slotRepository: IFacultySlotRepository,
    @inject("IEmailService") private readonly _emailService: IEmailService,
  ) {}

  async approve(facultyId: string, seenAt: Date): Promise<void> {
    const faculty = await this.loadOrFail(facultyId);
    const updated = faculty.approveChange();
    this.assertSameRequest(faculty, seenAt);

    // planned before anything is written, so a conflict leaves the profile untouched
    const plan = planSlotChange(
      facultyId,
      faculty.pendingChange!,
      updated.subjectOffering,
      await this._slotRepository.findAllByFaculty(facultyId),
    );

    await this._slotRepository.retireSlots(plan.retireIds);
    for (const id of plan.reopenIds) await this._slotRepository.setAvailability(id, true);
    if (plan.create.length > 0) await this._slotRepository.createMany(plan.create);
    // saved last: if a slot write fails, the request stays in the queue and can be approved again
    await this._facultyRepository.save(updated);

    const mail = profileChangeApprovedEmail(updated.name);
    await this.notify(updated, mail.subject, mail.text);
  }

  async reject(facultyId: string, reason: string, seenAt: Date): Promise<void> {
    const faculty = await this.loadOrFail(facultyId);
    const updated = faculty.rejectChange(reason);
    this.assertSameRequest(faculty, seenAt);
    await this._facultyRepository.save(updated);
    const mail = profileChangeRejectedEmail(updated.name, reason);
    await this.notify(updated, mail.subject, mail.text);
  }

  /** The tutor can edit a waiting request, so a decision only counts for the version on the admin's screen. */
  private assertSameRequest(faculty: Faculty, seenAt: Date): void {
    if (faculty.pendingChange!.submittedAt.getTime() !== seenAt.getTime()) {
      throw new CustomError(ResponseMessages.FACULTY_CHANGE_UPDATED, HttpStatusCode.CONFLICT);
    }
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
      console.log(`[Profile change] email to ${faculty.contactEmail} failed:`, error);
    }
  }
}
