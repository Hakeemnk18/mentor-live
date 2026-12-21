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
import { SetFacultyPasswordSchema } from "../dtos/faculty.account.dto.js";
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
      await this._updateMyFacultyUseCase.execute(req.user!.id, dto);
      res.status(HttpStatusCode.OK).json({ success: true, message: ResponseMessages.FACULTY_FEE_CHANGE_SENT });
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
