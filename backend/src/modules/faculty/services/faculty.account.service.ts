import { inject, injectable } from "tsyringe";
import { env } from "../../../config/env.js";
import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { createOneTimeToken } from "../../../core/utils/one.time.token.js";
import type { IUserRepository } from "../../user/repositories/user.repository.interface.js";
import { User } from "../../user/entities/user.entity.js";
import type { Faculty } from "../entities/faculty.entity.js";

/** How long a set-password link works */
const SET_PASSWORD_LINK_HOURS = 24;

/** Public website address (first entry of FRONTEND_URL), without a trailing slash */
export const frontendBase = () =>
  (env.FRONTEND_URL ?? "http://localhost:5173").split(",")[0]!.trim().replace(/\/$/, "");

/**
 * Creates the login for an approved tutor and returns a one-time "set password" link.
 * The login is a user with role "faculty", linked to the faculty profile by facultyId.
 */
@injectable()
export class FacultyAccountService {
  constructor(
    @inject("IUserRepository")
    private readonly _userRepository: IUserRepository,
  ) {}

  async createSetPasswordLink(faculty: Faculty, now: Date = new Date()): Promise<string> {
    if (!faculty.contactEmail || !faculty.id) {
      throw new CustomError(ResponseMessages.FACULTY_NOT_FOUND, HttpStatusCode.BAD_REQUEST);
    }
    const email = faculty.contactEmail.toLowerCase();
    const existing = await this._userRepository.findByEmail(email);

    let user: User;
    if (existing) {
      // only this tutor's own login can be refreshed; any other account with the email blocks approval
      if (existing.role !== "faculty" || existing.facultyId !== faculty.id) {
        throw new CustomError(ResponseMessages.FACULTY_EMAIL_IN_USE, HttpStatusCode.CONFLICT);
      }
      user = existing;
    } else {
      user = await this._userRepository.create(
        new User({
          id: null,
          name: faculty.name,
          email,
          role: "faculty",
          tokenVersion: 0,
          isVerified: false,
          facultyId: faculty.id,
        }),
      );
    }

    const { token, hash } = createOneTimeToken();
    const expiresAt = new Date(now.getTime() + SET_PASSWORD_LINK_HOURS * 60 * 60 * 1000);
    await this._userRepository.save(user.withPasswordSetToken(hash, expiresAt));

    return `${frontendBase()}/set-password/${token}`;
  }
}
