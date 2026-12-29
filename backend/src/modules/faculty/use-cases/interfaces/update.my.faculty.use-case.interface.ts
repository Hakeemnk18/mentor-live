import type { MyFacultyUpdateDto } from "../../dtos/my.faculty.dto.js";

export interface IUpdateMyFacultyUseCase {
  execute(userId: string, dto: MyFacultyUpdateDto): Promise<{ needsApproval: boolean }>;
}
