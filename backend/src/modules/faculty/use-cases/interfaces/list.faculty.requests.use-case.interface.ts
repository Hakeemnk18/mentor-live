import type { FacultyRequestsQueryDto } from "../../dtos/faculty.request.dto.js";
import type { FacultyRequestView } from "../../types/faculty.type.js";

export interface IListFacultyRequestsUseCase {
  execute(dto: FacultyRequestsQueryDto): Promise<{
    data: FacultyRequestView[];
    total: number;
  }>;
}
