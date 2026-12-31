import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError, handleError } from "../../../core/errors/custom.error.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import { SaveFacultyDraftUseCase } from "../use-cases/save.faculty.draft.use-case.js";
import { SubmitFacultyDraftUseCase } from "../use-cases/submit.faculty.draft.use-case.js";
import { AdminDraftSaveSchema, AdminDraftSubmitSchema, FacultyDraftDataSchema } from "../dtos/faculty.draft.dto.js";
import { toFormValues } from "../utils/draft.fields.js";

/** Admin-only draft endpoints (the same multi-step form as the public sign-up, without OTP). */
@injectable()
export class FacultyDraftController {
  constructor(
    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,

    // class tokens are explicit: tsx (dev server) does not emit decorator metadata
    @inject(SaveFacultyDraftUseCase)
    private readonly _saveDraftUseCase: SaveFacultyDraftUseCase,

    @inject(SubmitFacultyDraftUseCase)
    private readonly _submitDraftUseCase: SubmitFacultyDraftUseCase,
  ) {}

  /** Create a draft (no id) or update one (id in the body or the URL). */
  async save(req: Request, res: Response): Promise<void> {
    try {
      const body = AdminDraftSaveSchema.parse({ ...req.body, id: req.params.id ?? req.body?.id });
      const id = await this._saveDraftUseCase.saveAdmin({
        id: body.id,
        contactEmail: body.contactEmail,
        contactPhone: body.contactPhone,
        step: body.step,
        data: FacultyDraftDataSchema.parse(body.data),
      });
      res.status(HttpStatusCode.OK).json({ success: true, id });
    } catch (error) {
      console.log("Error saving admin faculty draft:", error);
      handleError(res, error);
    }
  }

  /** Open a draft to continue it. */
  async load(req: Request, res: Response): Promise<void> {
    try {
      const record = await this._facultyRepository.findDraftRecordById(String(req.params.id));
      if (!record) throw new CustomError(ResponseMessages.FACULTY_DRAFT_NOT_FOUND, HttpStatusCode.NOT_FOUND);
      const saved = record.status === "draft" ? await this._facultyRepository.findFacultyFullByIdForAdmin(record.id) : null;
      res.status(HttpStatusCode.OK).json({
        success: true,
        id: record.id,
        status: record.status,
        contactEmail: record.contactEmail,
        contactPhone: record.contactPhone,
        step: record.draftStep,
        data: saved ? toFormValues(saved) : null,
      });
    } catch (error) {
      handleError(res, error);
    }
  }

  /** Submit the draft. The full rules run here. Status becomes approved. */
  async submit(req: Request, res: Response): Promise<void> {
    try {
      const body = AdminDraftSubmitSchema.parse({ id: req.params.id, createLogin: req.body?.createLogin });
      const result = await this._submitDraftUseCase.submitAdmin(body.id, body.createLogin);
      res.status(HttpStatusCode.OK).json({
        success: true,
        id: result.id,
        setPasswordUrl: result.setPasswordUrl,
      });
    } catch (error) {
      console.log("Error submitting admin faculty draft:", error);
      handleError(res, error);
    }
  }
}
