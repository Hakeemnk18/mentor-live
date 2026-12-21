import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { handleError } from "../../../core/errors/custom.error.js";
import { CustomError } from "../../../core/errors/custom.error.js";
import type { IListFeeChangesUseCase, IReviewFeeChangeUseCase } from "../use-cases/interfaces/fee.change.use-case.interface.js";
import { z } from "zod";

const RejectFeeChangeSchema = z.object({
  reason: z.string().trim().min(5, "Give a short reason (at least 5 characters)").max(500),
});

/** Admin side of tutor fee changes */
@injectable()
export class FeeChangeController {
  constructor(
    @inject("IListFeeChangesUseCase") private readonly _listUseCase: IListFeeChangesUseCase,
    @inject("IReviewFeeChangeUseCase") private readonly _reviewUseCase: IReviewFeeChangeUseCase,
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
      res.status(HttpStatusCode.OK).json({ success: true, message: ResponseMessages.FACULTY_FEE_CHANGE_APPROVED });
    } catch (error) {
      handleError(res, error);
    }
  }

  async reject(req: Request, res: Response): Promise<void> {
    try {
      const parsed = RejectFeeChangeSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new CustomError(parsed.error.issues[0]!.message, HttpStatusCode.BAD_REQUEST);
      }
      await this._reviewUseCase.reject(String(req.params.id), parsed.data.reason);
      res.status(HttpStatusCode.OK).json({ success: true, message: ResponseMessages.FACULTY_FEE_CHANGE_REJECTED });
    } catch (error) {
      handleError(res, error);
    }
  }
}
