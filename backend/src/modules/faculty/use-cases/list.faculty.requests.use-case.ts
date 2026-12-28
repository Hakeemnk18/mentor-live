import { inject, injectable } from "tsyringe";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { FacultyRequestsQueryDto } from "../dtos/faculty.request.dto.js";
import type { IListFacultyRequestsUseCase } from "./interfaces/list.faculty.requests.use-case.interface.js";

/** Admin "Faculty requests" page: open public sign-ups (draft, pending, rejected). Approved ones live on the Faculty page. */
@injectable()
export class ListFacultyRequestsUseCase implements IListFacultyRequestsUseCase {
  constructor(
    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,
  ) {}

  async execute(dto: FacultyRequestsQueryDto) {
    return this._facultyRepository.findRequests({ page: dto.page, limit: dto.limit });
  }
}
