import type { Request, Response } from "express";

export interface ISettingsController {
  getBusinessInfo(req: Request, res: Response): Promise<void>;
  updateBusinessInfo(req: Request, res: Response): Promise<void>;
}
