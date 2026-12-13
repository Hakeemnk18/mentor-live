import { inject, injectable } from "tsyringe";

import { BusinessInfo } from "../entities/business.info.entity.js";
import { DEFAULT_BUSINESS_INFO } from "../constants/business.info.defaults.js";
import type { IBusinessInfoRepository } from "../repository/business.info.repository.interface.js";
import type { IGetBusinessInfoUseCase } from "./interfaces/get.business.info.use-case.interface.js";

@injectable()
export class GetBusinessInfoUseCase implements IGetBusinessInfoUseCase {
  constructor(
    @inject("IBusinessInfoRepository")
    private readonly _businessInfoRepository: IBusinessInfoRepository,
  ) {}

  /** Saved details, or the defaults if an admin has not saved them yet */
  async execute(): Promise<BusinessInfo> {
    const saved = await this._businessInfoRepository.get();
    return saved ?? new BusinessInfo(DEFAULT_BUSINESS_INFO);
  }
}
