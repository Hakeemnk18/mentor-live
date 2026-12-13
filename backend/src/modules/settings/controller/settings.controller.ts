import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";

import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { handleError } from "../../../core/errors/custom.error.js";

import type { ISettingsController } from "./interfaces/settings.controller.interface.js";
import type { IGetBusinessInfoUseCase } from "../use-cases/interfaces/get.business.info.use-case.interface.js";
import type { IUpdateBusinessInfoUseCase } from "../use-cases/interfaces/update.business.info.use-case.interface.js";
import type { BusinessInfo } from "../entities/business.info.entity.js";
import { UpdateBusinessInfoSchema } from "../dto/update.business.info.dto.js";

const toResponse = (info: BusinessInfo) => ({
  businessName: info.businessName,
  phone: info.phone,
  whatsappNumber: info.whatsappNumber,
  email: info.email,
  address: info.address,
});

@injectable()
export class SettingsController implements ISettingsController {
  constructor(
    @inject("IGetBusinessInfoUseCase")
    private readonly _getBusinessInfoUseCase: IGetBusinessInfoUseCase,

    @inject("IUpdateBusinessInfoUseCase")
    private readonly _updateBusinessInfoUseCase: IUpdateBusinessInfoUseCase,
  ) {}

  async getBusinessInfo(_req: Request, res: Response): Promise<void> {
    try {
      const info = await this._getBusinessInfoUseCase.execute();
      res.status(HttpStatusCode.OK).json({
        success: true,
        message: ResponseMessages.SUCCESS,
        data: toResponse(info),
      });
    } catch (error) {
      console.log("Error in getBusinessInfo:", error);
      handleError(res, error);
    }
  }

  async updateBusinessInfo(req: Request, res: Response): Promise<void> {
    try {
      const dto = UpdateBusinessInfoSchema.parse(req.body);
      const info = await this._updateBusinessInfoUseCase.execute(dto);
      res.status(HttpStatusCode.OK).json({
        success: true,
        message: ResponseMessages.BUSINESS_INFO_UPDATED,
        data: toResponse(info),
      });
    } catch (error) {
      console.log("Error in updateBusinessInfo:", error);
      handleError(res, error);
    }
  }
}
