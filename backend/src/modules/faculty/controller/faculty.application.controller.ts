import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { handleError } from "../../../core/errors/custom.error.js";
import type { ISendOtpUseCase } from "../../user/use-cases/interfaces/send.otp.use-case.interface.js";
import type { IVerifyOtpUseCase } from "../../user/use-cases/interfaces/verify.otp.use-case.interface.js";
import type { IPhoneVerificationRepository } from "../../phone-verification/repository/phone.verification.repository.interface.js";
import type { ISubmitFacultyApplicationUseCase } from "../use-cases/interfaces/submit.faculty.application.use-case.interface.js";
import {
  FacultyApplicationSchema,
  FacultyCodeSendSchema,
  FacultyCodeVerifySchema,
} from "../dtos/faculty.application.dto.js";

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

    @inject("ISubmitFacultyApplicationUseCase")
    private readonly _submitApplicationUseCase: ISubmitFacultyApplicationUseCase,
  ) {}

  /** Send a 6-digit code. If the phone is already verified, no code is sent. */
  async sendCode(req: Request, res: Response): Promise<void> {
    try {
      const { phoneNumber } = FacultyCodeSendSchema.parse(req.body);

      const existing = await this._phoneVerificationRepo.findByPhoneNumber(phoneNumber);
      if (existing?.isVerified) {
        res.status(HttpStatusCode.OK).json({ success: true, alreadyVerified: true });
        return;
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
      const { phoneNumber, otp } = FacultyCodeVerifySchema.parse(req.body);
      await this._verifyOtpUseCase.execute({ phoneNumber, otp });
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.OTP_VERIFICATION_SUCCESS,
        success: true,
      });
    } catch (error) {
      console.log("Error verifying faculty sign-up code:", error);
      handleError(res, error);
    }
  }

  /** Submit the profile. It is saved as pending and is not shown until an admin accepts it. */
  async submit(req: Request, res: Response): Promise<void> {
    try {
      const dto = FacultyApplicationSchema.parse(req.body);
      const id = await this._submitApplicationUseCase.execute(dto);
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
