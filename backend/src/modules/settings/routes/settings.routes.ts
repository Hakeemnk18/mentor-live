import { Router } from "express";
import { container } from "tsyringe";

import { SettingsController } from "../controller/settings.controller.js";
import { authorizeRoles } from "../../../infrastructure/middileware/role.middleware.js";
import { Authenticate } from "../../../infrastructure/middileware/auth.middleware.js";

const router = Router();

const settingsController = container.resolve(SettingsController);
const authenticate = container.resolve(Authenticate);

/* ---------- PUBLIC: business details shown on the site ---------- */
router.get(
  "/business",
  (req, res) => settingsController.getBusinessInfo(req, res),
);

/* ---------- ADMIN: update business details ---------- */
router.put(
  "/business",
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => settingsController.updateBusinessInfo(req, res),
);

export default router;
