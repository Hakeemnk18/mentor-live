import { container } from "tsyringe";

import { BusinessInfoRepository } from "../modules/settings/repository/business.info.repository.js";
import type { IBusinessInfoRepository } from "../modules/settings/repository/business.info.repository.interface.js";

import type { IGetBusinessInfoUseCase } from "../modules/settings/use-cases/interfaces/get.business.info.use-case.interface.js";
import { GetBusinessInfoUseCase } from "../modules/settings/use-cases/get.business.info.use-case.js";

import type { IUpdateBusinessInfoUseCase } from "../modules/settings/use-cases/interfaces/update.business.info.use-case.interface.js";
import { UpdateBusinessInfoUseCase } from "../modules/settings/use-cases/update.business.info.use-case.js";

export const registerSettingsDependencies = () => {
  container.register<IBusinessInfoRepository>("IBusinessInfoRepository", {
    useClass: BusinessInfoRepository,
  });

  container.register<IGetBusinessInfoUseCase>("IGetBusinessInfoUseCase", {
    useClass: GetBusinessInfoUseCase,
  });

  container.register<IUpdateBusinessInfoUseCase>("IUpdateBusinessInfoUseCase", {
    useClass: UpdateBusinessInfoUseCase,
  });
};
