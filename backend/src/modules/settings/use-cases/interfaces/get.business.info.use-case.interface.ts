import type { BusinessInfo } from "../../entities/business.info.entity.js";

export interface IGetBusinessInfoUseCase {
  execute(): Promise<BusinessInfo>;
}
