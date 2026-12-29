import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { handleError } from "../../../core/errors/custom.error.js";
import type { ISendOtpUseCase } from "../../user/use-cases/interfaces/send.otp.use-case.interface.js";
import type { IVerifyOtpUseCase } from "../../user/use-cases/interfaces/verify.otp.use-case.interface.js";
import type { IPhoneVerificationRepository } from "../../phone-verification/repository/phone.verification.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import { SaveFacultyDraftUseCase } from "../use-cases/save.faculty.draft.use-case.js";
import { SubmitFacultyDraftUseCase } from "../use-cases/submit.faculty.draft.use-case.js";
import {
  FacultyCodeSendSchema,
  FacultyCodeVerifySchema,
} from "../dtos/faculty.application.dto.js";
import { FacultyDraftDataSchema } from "../dtos/faculty.draft.dto.js";
import { hasRecentPhoneProof } from "../utils/phone.proof.js";
import { createSignupToken, hasSignupSession } from "../utils/signup.session.js";

/** Public (no login) sign-up endpoints. Each one is rate limited in the routes. */
@injectable()
export class FacultyApplicationController {
  constructor(
    @inject("ISendOtpUseCase")
    private readonly _sendOtpUseCase: ISendOtpUseCase,

    @inject("IVerifyOtpUseCase")
    private readonly _verifyOtpUseCase: IVerifyOtpUseCase,

    @inject("IPhoneVerificationRepository")
    private readonly _phoneVerificationRepo: IPhoneVerificationRepository,

    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,

    // class tokens are explicit: tsx (dev server) does not emit decorator metadata
    @inject(SaveFacultyDraftUseCase)
    private readonly _saveDraftUseCase: SaveFacultyDraftUseCase,

    @inject(SubmitFacultyDraftUseCase)
    private readonly _submitDraftUseCase: SubmitFacultyDraftUseCase,
  ) {}

  /**
   * The request must come from the browser that typed the OTP for this phone.
   * 403, not 401: the website treats 401 as an expired login.
   */
  private allowed(req: Request, res: Response, phoneNumber: string): boolean {
    if (hasSignupSession(req, phoneNumber)) return true;
    res.status(HttpStatusCode.FORBIDDEN).json({ success: false, message: ResponseMessages.PHONE_PROOF_EXPIRED });
    return false;
  }

  /**
   * Send a new 6-digit code. Every send needs a new code, even if the phone was verified before
   * (a draft is only opened after a code is typed here). A previous verification is reset first,
   * so the earlier check cannot be used to open the draft.
   * The contact email is checked first: an email that already has a login is refused here,
   * so the tutor fixes it before any code is sent (not at admin approval).
   */
  async sendCode(req: Request, res: Response): Promise<void> {
    try {
      const { phoneNumber, email } = FacultyCodeSendSchema.parse(req.body);

      // the phone and email must not belong to another faculty record (checked before any code is sent)
      await this._saveDraftUseCase.checkPublicContact(phoneNumber, email);

      const existing = await this._phoneVerificationRepo.findByPhoneNumber(phoneNumber);
      if (existing?.isVerified) {
        await this._phoneVerificationRepo.save(existing.reopen());
      }

      await this._sendOtpUseCase.execute({ phoneNumber });
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.OTP_SENT_SUCCESS,
        success: true,
        alreadyVerified: false,
      });
    } catch (error) {
      console.log("Error sending faculty sign-up code:", error);
      handleError(res, error);
    }
  }

  /** Check the code the tutor typed. */
  async verifyCode(req: Request, res: Response): Promise<void> {
    try {
      const { phoneNumber, otp, email } = FacultyCodeVerifySchema.parse(req.body);
      await this._verifyOtpUseCase.execute({ phoneNumber, otp });
      // the number and the email are saved from now on: the admin sees them as a draft
      await this._saveDraftUseCase.ensurePublicDraft(phoneNumber, email);

      // If this phone was rejected before, tell the tutor why (only after the code is checked).
      const rejected = await this._facultyRepository.findLatestRejectedApplicationByPhone(phoneNumber);
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.OTP_VERIFICATION_SUCCESS,
        success: true,
        signupToken: createSignupToken(phoneNumber),
        previousRequest: rejected
          ? { rejectionReason: rejected.rejectionReason ?? "" }
          : null,
      });
    } catch (error) {
      console.log("Error verifying faculty sign-up code:", error);
      handleError(res, error);
    }
  }

  /**
   * Resume: after OTP, returns the saved draft for this phone.
   * Only a draft returns its form values. Pending or approved records return the status only.
   */
  async loadDraft(req: Request, res: Response): Promise<void> {
    try {
      const phoneNumber = String(req.query.phoneNumber ?? "");
      if (!this.allowed(req, res, phoneNumber)) return;
      const verification = await this._phoneVerificationRepo.findByPhoneNumber(phoneNumber);
      if (!hasRecentPhoneProof(verification)) {
        res.status(HttpStatusCode.UNAUTHORIZED).json({ success: false, message: ResponseMessages.PHONE_PROOF_EXPIRED });
        return;
      }

      const record = await this._facultyRepository.findDraftRecordByPhone(phoneNumber);
      if (!record) {
        res.status(HttpStatusCode.OK).json({ success: true, found: false });
        return;
      }

      const isDraft = record.status === "draft";
      res.status(HttpStatusCode.OK).json({
        success: true,
        found: true,
        status: record.status,
        contactEmail: record.contactEmail,
        contactPhone: record.contactPhone,
        step: isDraft ? record.draftStep : null,
        data: isDraft ? record.draftData : null,
        rejectionReason: record.status === "rejected" ? record.rejectionReason : null,
      });
    } catch (error) {
      console.log("Error loading faculty draft:", error);
      handleError(res, error);
    }
  }

  /** Save the form as a draft (Save button, or Next in the background). Light checks only. */
  async saveDraft(req: Request, res: Response): Promise<void> {
    try {
      const { phoneNumber, contactEmail, step, data } = req.body ?? {};
      if (!this.allowed(req, res, String(phoneNumber ?? ""))) return;
      const parsedData = FacultyDraftDataSchema.parse(data ?? {});
      const id = await this._saveDraftUseCase.savePublic({
        phoneNumber: String(phoneNumber ?? ""),
        contactEmail,
        step: Number(step ?? 0),
        data: parsedData,
      });
      res.status(HttpStatusCode.OK).json({ success: true, id });
    } catch (error) {
      console.log("Error saving faculty draft:", error);
      handleError(res, error);
    }
  }

  /** Submit the draft. The full rules run here. The record becomes pending. */
  async submitDraft(req: Request, res: Response): Promise<void> {
    try {
      const phoneNumber = String(req.body?.phoneNumber ?? "");
      if (!this.allowed(req, res, phoneNumber)) return;
      const id = await this._submitDraftUseCase.submitPublic(phoneNumber);
      res.status(HttpStatusCode.CREATED).json({
        message: ResponseMessages.FACULTY_APPLICATION_RECEIVED,
        success: true,
        id,
      });
    } catch (error) {
      console.log("Error submitting faculty draft:", error);
      handleError(res, error);
    }
  }

  /**
   * Old single-step submit, kept for the current form. It saves the whole form as a draft
   * on the same record and submits it, so a re-application edits the record (never a second one).
   */
  async submit(req: Request, res: Response): Promise<void> {
    try {
      const { contactEmail, contactPhone, ...profile } = req.body ?? {};
      if (!this.allowed(req, res, String(contactPhone ?? ""))) return;
      const parsedData = FacultyDraftDataSchema.parse(profile);
      await this._saveDraftUseCase.savePublic({
        phoneNumber: String(contactPhone ?? ""),
        contactEmail,
        step: 5,
        data: parsedData,
      });
      const id = await this._submitDraftUseCase.submitPublic(String(contactPhone ?? ""));
      res.status(HttpStatusCode.CREATED).json({
        message: ResponseMessages.FACULTY_APPLICATION_RECEIVED,
        success: true,
        id,
      });
    } catch (error) {
      console.log("Error submitting faculty application:", error);
      handleError(res, error);
    }
  }
}
