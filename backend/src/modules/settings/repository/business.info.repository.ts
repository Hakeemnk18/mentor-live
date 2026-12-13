import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError } from "../../../core/errors/custom.error.js";

import { BusinessInfo } from "../entities/business.info.entity.js";
import { BUSINESS_INFO_KEY, BusinessInfoModel } from "../infrastructure/business.info.schema.js";
import { BusinessInfoMapper } from "../mapper/business.info.mapper.js";

import type { IBusinessInfoRepository } from "./business.info.repository.interface.js";

export class BusinessInfoRepository implements IBusinessInfoRepository {
  async get(): Promise<BusinessInfo | null> {
    const doc = await BusinessInfoModel.findOne({ key: BUSINESS_INFO_KEY }).lean();
    return BusinessInfoMapper.toDomain(doc);
  }

  async save(entity: BusinessInfo): Promise<BusinessInfo> {
    const doc = await BusinessInfoModel.findOneAndUpdate(
      { key: BUSINESS_INFO_KEY },
      { $set: BusinessInfoMapper.toPersistence(entity) },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean();

    const saved = BusinessInfoMapper.toDomain(doc);
    if (!saved) {
      throw new CustomError(
        ResponseMessages.FAILED_TO_MAP,
        HttpStatusCode.INTERNAL_SERVER_ERROR,
      );
    }
    return saved;
  }
}
