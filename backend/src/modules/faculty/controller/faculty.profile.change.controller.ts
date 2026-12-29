import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { handleError } from "../../../core/errors/custom.error.js";
import { CustomError } from "../../../core/errors/custom.error.js";
import type { IListProfileChangesUseCase, IReviewProfileChangeUseCase } from "../use-cases/interfaces/profile.change.use-case.interface.js";
import { z } from "zod";

const RejectProfileChangeSchema = z.object({
  reason: z.string().trim().min(5, "Give a short reason (at least 5 characters)").max(500),
});

/** Admin side of tutor profile changes */
@injectable()
export class ProfileChangeController {
  constructor(
    @inject("IListProfileChangesUseCase") private readonly _listUseCase: IListProfileChangesUseCase,
    @inject("IReviewProfileChangeUseCase") private readonly _reviewUseCase: IReviewProfileChangeUseCase,
  ) {}

  async list(_req: Request, res: Response): Promise<void> {
    try {
      const data = await this._listUseCase.execute();
      res.status(HttpStatusCode.OK).json({ success: true, data });
    } catch (error) {
      handleError(res, error);
    }
  }

  async approve(req: Request, res: Response): Promise<void> {
    try {
      await this._reviewUseCase.approve(String(req.params.id));
      res.status(HttpStatusCode.OK).json({ success: true, message: ResponseMessages.FACULTY_CHANGE_APPROVED });
    } catch (error) {
      handleError(res, error);
    }
  }

  async reject(req: Request, res: Response): Promise<void> {
    try {
      const parsed = RejectProfileChangeSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new CustomError(parsed.error.issues[0]!.message, HttpStatusCode.BAD_REQUEST);
      }
      await this._reviewUseCase.reject(String(req.params.id), parsed.data.reason);
      res.status(HttpStatusCode.OK).json({ success: true, message: ResponseMessages.FACULTY_CHANGE_REJECTED });
    } catch (error) {
      handleError(res, error);
    }
  }
}
