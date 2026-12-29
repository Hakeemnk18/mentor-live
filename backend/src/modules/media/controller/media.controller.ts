import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import type { IMediaController } from "./interfaces/media.controller.interface.js";
import type { IGenerateUploadSignatureUseCase } from "../use-cases/interfaces/generate.uploads.signature.use-case.interface.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { handleError } from "../../../core/errors/custom.error.js";
import type { IPhoneVerificationRepository } from "../../phone-verification/repository/phone.verification.repository.interface.js";
import { FacultyPhoneSchema } from "../../faculty/dtos/faculty.application.dto.js";
import { hasSignupSession } from "../../faculty/utils/signup.session.js";

/** How long a passed phone code keeps the right to upload a photo. */
const APPLICATION_PHOTO_WINDOW_MS = 30 * 60 * 1000;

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
   * passed the code check within the last 30 minutes.
   */
  async ApplicationUploadSignature(req: Request, res: Response): Promise<void> {
    try {
      const { phoneNumber } = FacultyPhoneSchema.parse(req.body);

      const verification = await this._phoneVerificationRepo.findByPhoneNumber(phoneNumber);
      const recentlyVerified =
        !!verification?.verifiedAt &&
        Date.now() - verification.verifiedAt.getTime() < APPLICATION_PHOTO_WINDOW_MS;
      if (!verification?.isVerified || !recentlyVerified || !hasSignupSession(req, phoneNumber)) {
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