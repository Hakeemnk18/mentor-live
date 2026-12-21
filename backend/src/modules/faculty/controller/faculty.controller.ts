import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";

import type { IFacultyController } from "./interfaces/faculty.controller.interface.js";
import type { ICreateFacultyUseCase } from "../use-cases/interfaces/create.faculty.use-case.interface.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError, handleError } from "../../../core/errors/custom.error.js";
import {
  CreateFacultySchema,
  type CreateFacultyRequestDto,
} from "../dtos/create.faculty.dto.js";
import type { IGetAllFacultyForAdminUseCase } from "../use-cases/interfaces/get.all.faculty.for.admin.use-case.interface.js";
import { FindByClassSyllabusQuerySchema } from "../../../core/shared/dtos/get.by.class.and.subject.dto.js";
import { parseListQuery } from "../../../core/utils/parse.list.query.helper.js";
import { validateObjectId } from "../../../core/utils/validate.object-id.helper.js";
import type { IGetFacultyDetailsUseCase } from "../use-cases/interfaces/get.faculty.details.use-case.interface.js";
import type { IEditFacultyUseCase } from "../use-cases/interfaces/edit.faculty.use-case.interface.js";
import { EditFacultySchema } from "../dtos/edit.faculty.dto.js";
import type { IFacultyAddSlotUseCase } from "../use-cases/interfaces/faculty.add.slot.use-case.interface.js";
import { AddSlotSchema } from "../dtos/add.slot.dto.js";
import type { IFacultyAddChapterSlotUseCase } from "../use-cases/interfaces/faculty.add.chapter.slot.use-case.interface.js";
import { AddChapterSlotSchema } from "../dtos/add.chapter.dto.js";
import { FindFacultyByChapterUseCase } from "../use-cases/find.faculty.by.chapter.use-case.js";
import { GetAllFacultyBYClassAndSyllabusSchema } from "../dtos/find.by.class.and.syllbus.dto.js";
import type { IFindFacultyByChapterUseCase } from "../use-cases/interfaces/find.faculty.by.chapter.use-case.interface.js";
import type { IFindFacultyByClassAndSyllabusUseCaseUseCase } from "../use-cases/interfaces/find.faculty.by.class.and.syllabus.use-case.interface.js";
import { GetAllFacultyBYChapterSchema } from "../dtos/find.by.chapter.dto.js";
import { parseChapterQuery } from "../utils/parse.chapter.request.qury.js";
import type { IGetFacultyDetailsByChapterUseCase } from "../use-cases/interfaces/get.faculty.details.by.chapter.use-case.interface.js";
import z from "zod";
import { ObjectIdSchema } from "../../../core/utils/object.id.validation.js";
import type { IGetFacultyDetailsBySlotUseCase } from "../use-cases/interfaces/get.faculty.details.by.slot.use-case.interface.js";
import type { ISetFacultySlotAvailabilityUseCase } from "../use-cases/interfaces/set.faculty.slot.availability.usecase.interface.js";
// ISetFacultySlotAvailabilityUseCase now uses ISetFacultySlotAvailabilityDto internally
import { availabilitySchema } from "../../../core/utils/validate.is-availble.js";
import type { IBlockFacultyUseCase } from "../use-cases/interfaces/block.faculty.use-case.interface.js";
import type { IUnblockFacultyUseCase } from "../use-cases/interfaces/unblock.faculty.interface.js";
import type { IGetAvailableSlotsUseCase } from "../use-cases/interfaces/get.available.slots.use-case.interface.js";
import type { IGetUserSlotDetailsUseCase } from "../use-cases/interfaces/get.user.slot.details.interface.js";
import type { IGetFacultyPublicProfileUseCase } from "../use-cases/interfaces/get.faculty.public.profile.use-case.interface.js";
import type { IGetFeaturedFacultyUseCase } from "../use-cases/interfaces/get.featured.faculty.use-case.interface.js";
import type { IListFacultyRequestsUseCase } from "../use-cases/interfaces/list.faculty.requests.use-case.interface.js";
import type { IReviewFacultyRequestUseCase } from "../use-cases/interfaces/review.faculty.request.use-case.interface.js";
import { FacultyRequestsQuerySchema, RejectFacultyRequestSchema } from "../dtos/faculty.request.dto.js";
import { log } from "console";

/** The admin id set by the auth middleware (typed there, not on Express Request). */
const reviewerIdOf = (req: Request): string => (req as Request & { user: { id: string } }).user.id;

@injectable()
export class FacultyController implements IFacultyController {
  constructor(
    @inject("ICreateFacultyUseCase")
    private readonly _createFacultyUseCase: ICreateFacultyUseCase,

    @inject("IGetAllFacultyForAdminUseCase")
    private readonly _getAllFacultyForAdminUseCase: IGetAllFacultyForAdminUseCase,

    @inject("IGetFacultyDetailsUseCase")
    private readonly _getFacultyDetailsForAdminUseCase: IGetFacultyDetailsUseCase,

    @inject("IEditFacultyUseCase")
    private readonly _editFacultyUseCase: IEditFacultyUseCase,

    @inject("IFacultyAddSlotUseCase")
    private readonly _facultyAddSlotUseCase: IFacultyAddSlotUseCase,

    @inject("IFacultyAddChapterSlotUseCase")
    private readonly _facultyAddChapterSlotUseCase: IFacultyAddChapterSlotUseCase,

    @inject("IFindFacultyByChapterUseCase")
    private readonly _findFacultyByChapterUseCase: IFindFacultyByChapterUseCase,

    @inject("IFindFacultyByClassAndSyllabusUseCaseUseCase")
    private readonly _findFacultyByClassAndSyllabusUseCaseUseCase: IFindFacultyByClassAndSyllabusUseCaseUseCase,

    @inject("IGetFacultyDetailsByChapterUseCase")
    private readonly _getFacultyDetailsByChapterUseCase: IGetFacultyDetailsByChapterUseCase,

    @inject("IGetFacultyDetailsBySlotUseCase")
    private readonly _getFacultyDetailsBySlotUseCase: IGetFacultyDetailsBySlotUseCase,

    @inject("ISetFacultySlotAvailabilityUseCase")
    private readonly _setFacultySlotAvailabilityUseCase: ISetFacultySlotAvailabilityUseCase,

    @inject("IBlockFacultyUseCase")
    private readonly _blockFacultyUseCase: IBlockFacultyUseCase,

    @inject("IUnblockFacultyUseCase")
    private readonly _unblockFacultyUseCase: IUnblockFacultyUseCase,

    @inject("IGetAvailableSlotsUseCase")
    private readonly _getAvailableSlotsUseCase: IGetAvailableSlotsUseCase,

    @inject("IGetUserSlotDetailsUseCase")
    private readonly _getUserSlotDetailsUseCase: IGetUserSlotDetailsUseCase,

    @inject("IGetFacultyPublicProfileUseCase")
    private readonly _getFacultyPublicProfileUseCase: IGetFacultyPublicProfileUseCase,

    @inject("IGetFeaturedFacultyUseCase")
    private readonly _getFeaturedFacultyUseCase: IGetFeaturedFacultyUseCase,

    @inject("IListFacultyRequestsUseCase")
    private readonly _listFacultyRequestsUseCase: IListFacultyRequestsUseCase,

    @inject("IReviewFacultyRequestUseCase")
    private readonly _reviewFacultyRequestUseCase: IReviewFacultyRequestUseCase,

  ) { }

  async createFaculty(req: Request, res: Response): Promise<void> {
    try {

      const dto: CreateFacultyRequestDto = CreateFacultySchema.parse(req.body);

      await this._createFacultyUseCase.execute(dto);

      res.status(HttpStatusCode.CREATED).json({
        success: true,
        message: ResponseMessages.FACULTY_CREATED,
      });
    } catch (error) {
      console.log("Error in createFaculty:", error);
      handleError(res, error);
    }
  }

  async GetAllFacultyForAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dto = FindByClassSyllabusQuerySchema.parse(parseListQuery(req));
      const { data, total } =
        await this._getAllFacultyForAdminUseCase.execute(dto);

      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data: data,
        total: total,
      });
    } catch (error) {
      console.log("Error in get all faculty for admin:", error);
      handleError(res, error);
    }
  }

  async getFacultyDetailsForAdmin(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);

      const facultyDetails =
        await this._getFacultyDetailsForAdminUseCase.execute(facultyId!);
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data: facultyDetails,
      });
    } catch (error) {
      console.log("Error in get faculty details for admin:", error);
      handleError(res, error);
    }
  }

  async editFaculty(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);
     
      const dto = EditFacultySchema.parse(req.body);
      await this._editFacultyUseCase.execute(facultyId!, dto);

      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.FACULTY_UPDATED,
        success: true,
      });
    } catch (error) {
      console.log("Error in Edit faculty  for admin:", error);
      handleError(res, error);
    }
  }

  async facultyAddSlots(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);
     
      const dto = AddSlotSchema.parse(req.body);
      await this._facultyAddSlotUseCase.execute(facultyId!, dto);
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SLOT_ADDED_SUCCESS,
        success: true,
      });
    } catch (error) {
      console.log("Error in  add faculty slot", error);
      handleError(res, error);
    }
  }

  async facultyAddChapterSlots(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);
      const dto = AddChapterSlotSchema.parse(req.body);
      await this._facultyAddChapterSlotUseCase.execute(facultyId!, dto);
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SLOT_ADDED_SUCCESS,
        success: true,
      });
    } catch (error) {
      console.log("Error in  add faculty chapter slot", error);
      handleError(res, error);
    }
  }

  async findAllFacultyForUser(req: Request, res: Response): Promise<void> {
    try {
      const type = req.query.type;
      if (type !== "class" && type !== "chapter") {
        throw new CustomError(
          ResponseMessages.INVALID_FACULTY_LIST_TYPE,
          HttpStatusCode.BAD_REQUEST,
        );
      }
      let data;
      if (type === "class") {
        const dto = GetAllFacultyBYClassAndSyllabusSchema.parse(
          parseListQuery(req),
        );
        data =
          await this._findFacultyByClassAndSyllabusUseCaseUseCase.execute(dto);
      } else if (type === "chapter") {
        const dto = GetAllFacultyBYChapterSchema.parse(parseChapterQuery(req));
        data = await this._findFacultyByChapterUseCase.execute(dto);
      }

      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data: data,
      });
    } catch (error) {
      console.log("Error in  find faculty for user", error);
      handleError(res, error);
    }
  }

  async getFacultyDetailsByChapter(req: Request, res: Response): Promise<void> {
    try {
      validateObjectId(req.params.id);

      const facultyId = req.params.id;
      const chapterId = ObjectIdSchema.parse(req.query.chapterId);
      const data = await this._getFacultyDetailsByChapterUseCase.execute(
        facultyId!,
        chapterId,
      );
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data: data,
      });
    } catch (error) {
      console.log("Error in  get faculty details by chapter", error);
      handleError(res, error);
    }
  }

  async getFacultyDetailsBySlot(req: Request, res: Response): Promise<void> {
    try {
      validateObjectId(req.params.id);

      const facultyId = req.params.id;
      const variantId = ObjectIdSchema.parse(req.query.variantId);
      const slotId = req.query.slotId as string | undefined;

      const data = await this._getFacultyDetailsBySlotUseCase.execute(
        facultyId!,
        variantId,
        slotId,
      );
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data: data,
      });
    } catch (error) {
      console.log("Error in  get faculty details by slot", error);
      handleError(res, error);
    }
  }

  async updateSlotAvailability(req: Request, res: Response) {
    try {
      const { facultyId, slotId } = req.params;
      validateObjectId(facultyId);
      validateObjectId(slotId);
      const { isAvailable } = availabilitySchema.parse(req.body);

      await this._setFacultySlotAvailabilityUseCase.execute({
        mode: "slot",
        facultyId: facultyId as string,
        slotId: slotId as string,
        isAvailable,
      });

      res.status(HttpStatusCode.OK).json({
        success: true,
        message: ResponseMessages.SUCCESS,
      });
    } catch (error) {
      handleError(res, error);
    }
  }

  async updateChapterSlotAvailability(req: Request, res: Response) {
    try {
      const { facultyId, chapterId } = req.params;
      validateObjectId(facultyId);
      validateObjectId(chapterId);
      const { isAvailable } = availabilitySchema.parse(req.body);

      await this._setFacultySlotAvailabilityUseCase.execute({
        mode: "chapter",
        facultyId: facultyId as string,
        chapterId: chapterId as string,
        isAvailable,
      });

      res.status(HttpStatusCode.OK).json({
        success: true,
        message: ResponseMessages.SUCCESS,
      });
    } catch (error) {
      handleError(res, error);
    }
  }

  async blockFaculty(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);
      await this._blockFacultyUseCase.execute(facultyId!);
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.FACULTY_BLOCKED,
        success: true,
      });
    } catch (error) {
      console.log("Error in blocking faculty:", error);
      handleError(res, error);
    }
  }

  async unblockFaculty(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);
      await this._unblockFacultyUseCase.execute(facultyId!);
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.FACULTY_UNBLOCKED,
        success: true,
      });
    } catch (error) {
      console.log("Error in unblocking faculty:", error);
      handleError(res, error);
    }
  }

  /* ─── Admin: sign-up requests ─── */

  async listFacultyRequests(req: Request, res: Response): Promise<void> {
    try {
      const dto = FacultyRequestsQuerySchema.parse(req.query);
      const { data, total, counts } = await this._listFacultyRequestsUseCase.execute(dto);
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data,
        total,
        counts,
      });
    } catch (error) {
      console.log("Error in listing faculty requests:", error);
      handleError(res, error);
    }
  }

  async approveFacultyRequest(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);
      await this._reviewFacultyRequestUseCase.approve(facultyId!, reviewerIdOf(req));
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.FACULTY_REQUEST_APPROVED,
        success: true,
      });
    } catch (error) {
      console.log("Error in approving faculty request:", error);
      handleError(res, error);
    }
  }

  async rejectFacultyRequest(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);
      const { reason } = RejectFacultyRequestSchema.parse(req.body);
      await this._reviewFacultyRequestUseCase.reject(facultyId!, reviewerIdOf(req), reason);
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.FACULTY_REQUEST_REJECTED,
        success: true,
      });
    } catch (error) {
      console.log("Error in rejecting faculty request:", error);
      handleError(res, error);
    }
  }

  async getAvailableSlots(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);
      // variantId is optional — if omitted, returns all available slots (admin use)
      const variantIdRaw = req.query.variantId as string | undefined;
      const variantId = variantIdRaw
        ? ObjectIdSchema.parse(variantIdRaw)
        : undefined;

      const availableSlots = await this._getAvailableSlotsUseCase.execute(
        facultyId!,
        variantId,
      );
      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data: availableSlots,
      });
    } catch (error) {
      console.log("Error in getting available slots:", error);
      handleError(res, error);
    }
  }

  async getUserSlotDetails(req: Request, res: Response): Promise<void> {
    try {
      validateObjectId(req.params.id);
      const facultyId = req.params.id;
      const slotId = ObjectIdSchema.parse(req.query.slotId);

      const slotDetails = await this._getUserSlotDetailsUseCase.execute(facultyId!, slotId!);

      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data: slotDetails,
      });
    } catch (error) {
      console.log("Error in getting user slot details:", error);
      handleError(res, error);
    }
  }

  /** Public profile — returns faculty info + subject offerings for a class+syllabus */
  async getFacultyPublicProfile(req: Request, res: Response): Promise<void> {
    try {
      const facultyId = req.params.id;
      validateObjectId(facultyId);

      const classId   = req.query.classId   as string | undefined;
      const syllabusId = req.query.syllabusId as string | undefined;

      const profile = await this._getFacultyPublicProfileUseCase.execute(
        facultyId!,
        classId,
        syllabusId,
      );

      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data: profile,
      });
    } catch (error) {
      console.log("Error in getFacultyPublicProfile:", error);
      handleError(res, error);
    }
  }

  /** Landing page — dedicated endpoint for fetching featured faculty (max 8) */
  async getFeaturedFaculty(_req: Request, res: Response): Promise<void> {
    try {
      const data = await this._getFeaturedFacultyUseCase.execute();

      res.status(HttpStatusCode.OK).json({
        message: ResponseMessages.SUCCESS,
        success: true,
        data,
      });
    } catch (error) {
      console.log("Error in getFeaturedFaculty:", error);
      handleError(res, error);
    }
  }
}
