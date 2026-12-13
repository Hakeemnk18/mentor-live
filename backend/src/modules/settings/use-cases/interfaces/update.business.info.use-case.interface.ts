import type { BusinessInfo } from "../../entities/business.info.entity.js";
import type { UpdateBusinessInfoRequestDto } from "../../dto/update.business.info.dto.js";

export interface IUpdateBusinessInfoUseCase {
  execute(dto: UpdateBusinessInfoRequestDto): Promise<BusinessInfo>;
}
