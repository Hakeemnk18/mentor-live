import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { handleError } from "../../../core/errors/custom.error.js";
import { setAccessTokenCookie, setRefreshTokenCookie } from "../../../core/utils/auth.helpers.js";
import { LoginUserSchema } from "../../user/dtos/login.request.dto.js";
import type { IFacultyLoginUseCase } from "../use-cases/interfaces/faculty.login.use-case.interface.js";
import type { ISetFacultyPasswordUseCase } from "../use-cases/interfaces/set.faculty.password.use-case.interface.js";
import type { IGetMyFacultyProfileUseCase } from "../use-cases/interfaces/get.my.faculty.profile.use-case.interface.js";
import { CheckPasswordLinkSchema, RequestPasswordLinkSchema, SetFacultyPasswordSchema } from "../dtos/faculty.account.dto.js";
import { RequestFacultyPasswordLinkUseCase } from "../use-cases/request.faculty.password.link.use-case.js";
import { MyFacultyUpdateSchema } from "../dtos/my.faculty.dto.js";
import type { IUpdateMyFacultyUseCase } from "../use-cases/interfaces/update.my.faculty.use-case.interface.js";

/** Tutor login, first-time password, and own profile. */
@injectable()
export class FacultyAccountController {
  constructor(
    @inject("IFacultyLoginUseCase") private readonly _loginUseCase: IFacultyLoginUseCase,
    @inject("ISetFacultyPasswordUseCase") private readonly _setPasswordUseCase: ISetFacultyPasswordUseCase,
    @inject("IGetMyFacultyProfileUseCase") private readonly _myProfileUseCase: IGetMyFacultyProfileUseCase,
    @inject("IUpdateMyFacultyUseCase") private readonly _updateMyFacultyUseCase: IUpdateMyFacultyUseCase,
    @inject(RequestFacultyPasswordLinkUseCase) private readonly _requestLinkUseCase: RequestFacultyPasswordLinkUseCase,
  ) {}

  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = LoginUserSchema.parse(req.body);
      const { userData, accessToken, refreshToken } = await this._loginUseCase.execute(email, password);
      setAccessTokenCookie(res, accessToken);
      setRefreshTokenCookie(res, refreshToken);
      res.status(HttpStatusCode.OK).json({
        data: userData,
        success: true,
        message: ResponseMessages.LOGIN_SUCCESS,
      });
    } catch (error) {
      handleError(res, error);
    }
  }

  async requestLink(req: Request, res: Response): Promise<void> {
    try {
      const { email } = RequestPasswordLinkSchema.parse(req.body);
      // not awaited: the answer and its timing must not show whether the email has an account
      void this._requestLinkUseCase.execute(email).catch((error) => console.log("[Password link] failed:", error));
      res.status(HttpStatusCode.OK).json({
        success: true,
        message: "If this email belongs to an approved tutor, a link is on its way.",
      });
    } catch (error) {
      handleError(res, error);
    }
  }

  async checkLink(req: Request, res: Response): Promise<void> {
    try {
      const { token } = CheckPasswordLinkSchema.parse(req.body);
      res.status(HttpStatusCode.OK).json({ success: true, valid: await this._setPasswordUseCase.isLinkValid(token) });
    } catch (error) {
      handleError(res, error);
    }
  }

  async setPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, password } = SetFacultyPasswordSchema.parse(req.body);
      await this._setPasswordUseCase.execute(token, password);
      res.status(HttpStatusCode.OK).json({
        success: true,
        message: ResponseMessages.PASSWORD_SET_SUCCESS,
      });
    } catch (error) {
      handleError(res, error);
    }
  }

  async updateMyProfile(req: Request & { user?: { id: string } }, res: Response): Promise<void> {
    try {
      const dto = MyFacultyUpdateSchema.parse(req.body);
      const { needsApproval } = await this._updateMyFacultyUseCase.execute(req.user!.id, dto);
      const message = needsApproval ? ResponseMessages.FACULTY_CHANGE_SENT : ResponseMessages.FACULTY_PROFILE_SAVED;
      res.status(HttpStatusCode.OK).json({ success: true, message });
    } catch (error) {
      handleError(res, error);
    }
  }

  async myProfile(req: Request & { user?: { id: string } }, res: Response): Promise<void> {
    try {
      const profile = await this._myProfileUseCase.execute(req.user!.id);
      res.status(HttpStatusCode.OK).json({ success: true, data: profile });
    } catch (error) {
      handleError(res, error);
    }
  }
}
