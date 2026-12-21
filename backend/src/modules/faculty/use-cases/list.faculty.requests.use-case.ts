import { inject, injectable } from "tsyringe";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { FacultyRequestsQueryDto } from "../dtos/faculty.request.dto.js";
import type {
  FacultyRequestCounts,
  IListFacultyRequestsUseCase,
} from "./interfaces/list.faculty.requests.use-case.interface.js";

/** Admin "Faculty requests" tab: the list for the chosen status, plus counts for the tab badges. */
@injectable()
export class ListFacultyRequestsUseCase implements IListFacultyRequestsUseCase {
  constructor(
    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,
  ) {}

  async execute(dto: FacultyRequestsQueryDto) {
    const [{ data, total }, counts] = await Promise.all([
      this._facultyRepository.findRequests({
        status: dto.status,
        search: dto.search,
        page: dto.page,
        limit: dto.limit,
      }),
      this._facultyRepository.countRequestsByStatus(),
    ]);

    const badgeCounts: FacultyRequestCounts = {
      pending: counts.pending,
      approved: counts.approved,
      rejected: counts.rejected,
    };

    return { data, total, counts: badgeCounts };
  }
}
