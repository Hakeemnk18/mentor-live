import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { IHashingService } from "../../../core/ports/hashing.service.interface.js";
import { ITokenService } from "../../../core/ports/token.service.interface.js";
import type { IUserRepository } from "../../user/repositories/user.repository.interface.js";
import type { LoginResponseDto } from "../../user/dtos/login.response.dto.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { IFacultyLoginUseCase } from "./interfaces/faculty.login.use-case.interface.js";

/**
 * Tutor login. Only users with the "faculty" role get in, and only while their profile is
 * approved and not blocked. Wrong email, wrong password and wrong role all get the same message.
 */
@injectable()
export class FacultyLoginUseCase implements IFacultyLoginUseCase {
  constructor(
    @inject("IUserRepository") private readonly _userRepository: IUserRepository,
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject("IHashingService") private readonly _hashService: IHashingService,
    @inject("ITokenService") private readonly _tokenService: ITokenService,
  ) {}

  async execute(email: string, password: string) {
    const user = await this._userRepository.findByEmail(email);
    const invalid = () => new CustomError(ResponseMessages.FACULTY_LOGIN_INVALID, HttpStatusCode.BAD_REQUEST);

    if (!user || user.role !== "faculty" || !user.password) {
      throw invalid();
    }
    const matches = await this._hashService.compare(password, user.password);
    if (!matches) {
      throw invalid();
    }

    if (user.isBlocked || !user.facultyId) {
      throw new CustomError(ResponseMessages.ACCESS_DENIED, HttpStatusCode.FORBIDDEN);
    }
    const faculty = await this._facultyRepository.findById(user.facultyId);
    if (!faculty || !faculty.isPublic()) {
      throw new CustomError(ResponseMessages.ACCESS_DENIED, HttpStatusCode.FORBIDDEN);
    }

    const accessToken = await this._tokenService.signAccessToken({ id: user.id!, role: user.role });
    const refreshToken = await this._tokenService.signRefreshToken({
      id: user.id!,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    const userData: LoginResponseDto = {
      user: { id: user.id!, name: user.name, email: user.email, role: user.role },
    };
    return { userData, accessToken, refreshToken };
  }
}
