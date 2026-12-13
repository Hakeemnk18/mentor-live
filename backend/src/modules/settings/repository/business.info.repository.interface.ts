import type { BusinessInfo } from "../entities/business.info.entity.js";

export interface IBusinessInfoRepository {
  /** The saved business info, or null if it was never saved */
  get(): Promise<BusinessInfo | null>;
  /** Create or replace the one business-info record */
  save(entity: BusinessInfo): Promise<BusinessInfo>;
}
