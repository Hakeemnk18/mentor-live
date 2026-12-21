import type { FacultyApplicationDto } from "../../dtos/faculty.application.dto.js";

export interface ISubmitFacultyApplicationUseCase {
  /** Returns the id of the new pending request. */
  execute(dto: FacultyApplicationDto): Promise<string>;
}
