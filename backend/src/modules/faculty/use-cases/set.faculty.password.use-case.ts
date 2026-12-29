import { inject, injectable } from "tsyringe";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { IHashingService } from "../../../core/ports/hashing.service.interface.js";
import { hashOneTimeToken } from "../../../core/utils/one.time.token.js";
import type { IUserRepository } from "../../user/repositories/user.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { ISetFacultyPasswordUseCase } from "./interfaces/set.faculty.password.use-case.interface.js";

/** Tutor sets their first password from the link sent after approval. The link works once. */
@injectable()
export class SetFacultyPasswordUseCase implements ISetFacultyPasswordUseCase {
  constructor(
    @inject("IUserRepository") private readonly _userRepository: IUserRepository,
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject("IHashingService") private readonly _hashService: IHashingService,
  ) {}

  /** Lets the page say "link expired" before the tutor types a password. Does not use the link up. */
  async isLinkValid(token: string): Promise<boolean> {
    return !!(await this._userRepository.findByPasswordSetTokenHash(hashOneTimeToken(token), new Date()));
  }

  async execute(token: string, password: string): Promise<void> {
    const user = await this._userRepository.findByPasswordSetTokenHash(hashOneTimeToken(token), new Date());
    if (!user || !user.facultyId) {
      throw new CustomError(ResponseMessages.SET_PASSWORD_LINK_INVALID, HttpStatusCode.BAD_REQUEST);
    }

    const faculty = await this._facultyRepository.findById(user.facultyId);
    if (!faculty || !faculty.isPublic()) {
      throw new CustomError(ResponseMessages.ACCESS_DENIED, HttpStatusCode.FORBIDDEN);
    }

    const hashed = await this._hashService.hash(password);
    await this._userRepository.save(user.completePasswordSetup(hashed).incrementTokenVersion()); // signs out older sessions
  }
}
