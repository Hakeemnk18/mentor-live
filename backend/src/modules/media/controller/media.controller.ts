import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import type { IMediaController } from "./interfaces/media.controller.interface.js";
import type { IGenerateUploadSignatureUseCase } from "../use-cases/interfaces/generate.uploads.signature.use-case.interface.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { handleError } from "../../../core/errors/custom.error.js";
import type { IPhoneVerificationRepository } from "../../phone-verification/repository/phone.verification.repository.interface.js";
import { FacultyPhoneSchema } from "../../faculty/dtos/faculty.application.dto.js";
import { hasRecentPhoneProof } from "../../faculty/utils/phone.proof.js";
import { hasSignupSession } from "../../faculty/utils/signup.session.js";

@injectable()
export class MediaController implements IMediaController{
  constructor(
    @inject("IGenerateUploadSignatureUseCase")
    private readonly generateUploadSignatureUseCase: IGenerateUploadSignatureUseCase,

    @inject("IPhoneVerificationRepository")
    private readonly _phoneVerificationRepo: IPhoneVerificationRepository,
  ) {}

  /**
   * Photo upload for the public faculty sign-up form (no login). Only issued to a phone that
   * can still save the form (see hasRecentPhoneProof).
   */
  async ApplicationUploadSignature(req: Request, res: Response): Promise<void> {
    try {
      const { phoneNumber } = FacultyPhoneSchema.parse(req.body);

      const verification = await this._phoneVerificationRepo.findByPhoneNumber(phoneNumber);
      if (!hasRecentPhoneProof(verification) || !hasSignupSession(req, phoneNumber)) {
        res.status(HttpStatusCode.FORBIDDEN).json({
          success: false,
          message: ResponseMessages.PHONE_NOT_VERIFIED,
        });
        return;
      }

      const result = this.generateUploadSignatureUseCase.execute();
      res.status(HttpStatusCode.OK).json({
        success: true,
        message: ResponseMessages.SUCCESS,
        data: result,
      });
    } catch (error) {
      handleError(res, error);
    }
  }

  async UploadSignature(req: Request, res: Response): Promise<void> {
      try {
        const result = this.generateUploadSignatureUseCase.execute()

        res.status(HttpStatusCode.OK).json({
            success: true,
            message: ResponseMessages.SUCCESS,
            data: result
        })
      } catch (error) {
        handleError(res, error)
        console.log("error in get cloudinary api")
      }
  }
}