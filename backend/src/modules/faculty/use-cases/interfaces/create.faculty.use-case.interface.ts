import type { CreateFacultyRequestDto } from "../../dtos/create.faculty.dto.js"; 

/** Set by the public application; the admin create passes none (approved, no contact). */
export type CreateFacultyOptions = {
  status?: "pending" | "approved";
  contactEmail?: string;
  contactPhone?: string;
  previousRequestId?: string | undefined;
};

export interface ICreateFacultyUseCase {
  execute(dto: CreateFacultyRequestDto, options?: CreateFacultyOptions): Promise<string>;
}