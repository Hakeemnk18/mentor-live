import { inject, injectable } from "tsyringe";
import type { IEmailService } from "../../../core/ports/email.service.interface.js";
import type { IUserRepository } from "../../user/repositories/user.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import { FacultyAccountService, SET_PASSWORD_LINK_HOURS } from "../services/faculty.account.service.js";

/** A second link is not sent this soon after the last one, so an inbox cannot be flooded. */
export const LINK_COOLDOWN_MS = 2 * 60 * 1000;

/**
 * "First time or forgot password": emails a fresh set-password link to an approved tutor.
 * Anyone else gets nothing, and the caller is told the same thing either way.
 * The old password keeps working until the link is used.
 */
@injectable()
export class RequestFacultyPasswordLinkUseCase {
  constructor(
    @inject("IUserRepository") private readonly _userRepository: IUserRepository,
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject(FacultyAccountService) private readonly _accountService: FacultyAccountService,
    @inject("IEmailService") private readonly _emailService: IEmailService,
  ) {}

  async execute(email: string, now: Date = new Date()): Promise<void> {
    const user = await this._userRepository.findByEmail(email);
    if (!user || user.role !== "faculty" || user.isBlocked || !user.facultyId) return;

    const faculty = await this._facultyRepository.findById(user.facultyId);
    // the link only goes to the address saved on the approved profile
    if (!faculty || !faculty.isPublic() || faculty.contactEmail?.toLowerCase() !== user.email.toLowerCase()) return;

    const lifetime = SET_PASSWORD_LINK_HOURS * 60 * 60 * 1000;
    const lastSent = user.passwordSetTokenExpiresAt ? user.passwordSetTokenExpiresAt.getTime() - lifetime : 0;
    if (now.getTime() - lastSent < LINK_COOLDOWN_MS) return;

    const url = await this._accountService.createSetPasswordLink(faculty, now);
    await this._emailService.send({
      to: user.email,
      subject: "Your Mentor Live password link",
      text: [
        `Hi ${faculty.name},`,
        "",
        "Open this link to set your Mentor Live tutor password:",
        url,
        "",
        `It works once and expires in ${SET_PASSWORD_LINK_HOURS} hours.`,
        "If you did not ask for it, you can ignore this email. Your password has not changed.",
      ].join("\n"),
    });
  }
}
