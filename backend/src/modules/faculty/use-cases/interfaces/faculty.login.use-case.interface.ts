import type { LoginResponseDto } from "../../../user/dtos/login.response.dto.js";

export interface IFacultyLoginUseCase {
  execute(email: string, password: string): Promise<{
    userData: LoginResponseDto;
    accessToken: string;
    refreshToken: string;
  }>;
}
