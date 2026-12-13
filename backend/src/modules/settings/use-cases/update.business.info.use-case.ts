import { inject, injectable } from "tsyringe";

import { BusinessInfo } from "../entities/business.info.entity.js";
import type { UpdateBusinessInfoRequestDto } from "../dto/update.business.info.dto.js";
import type { IBusinessInfoRepository } from "../repository/business.info.repository.interface.js";
import type { IUpdateBusinessInfoUseCase } from "./interfaces/update.business.info.use-case.interface.js";

@injectable()
export class UpdateBusinessInfoUseCase implements IUpdateBusinessInfoUseCase {
  constructor(
    @inject("IBusinessInfoRepository")
    private readonly _businessInfoRepository: IBusinessInfoRepository,
  ) {}

  async execute(dto: UpdateBusinessInfoRequestDto): Promise<BusinessInfo> {
    const info = new BusinessInfo({
      businessName: dto.businessName,
      phone: dto.phone,
      whatsappNumber: dto.whatsappNumber,
      email: dto.email,
      address: dto.address ?? null,
    });

    return this._businessInfoRepository.save(info);
  }
}
