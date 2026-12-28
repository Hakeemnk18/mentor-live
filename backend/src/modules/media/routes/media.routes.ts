import { Router } from "express";
import {container} from '../../../di/container.js'
import { MediaController } from "../controller/media.controller.js";
import { Authenticate } from "../../../infrastructure/middileware/auth.middleware.js";
import { authorizeRoles } from "../../../infrastructure/middileware/role.middleware.js";
import { facultyApplicationLimiter } from "../../../config/rate.limit.js";

const router = Router();

const mediaController = container.resolve(MediaController)
const authenticate = container.resolve(Authenticate);

// Upload signature: logged-in admins and tutors only. Anyone else gets 401/403.
router.get("/cloudinary/signature",
    authenticate.authenticate,
    authorizeRoles("admin", "faculty"),
    (req, res) => mediaController.UploadSignature(req, res)
 );

// Photo upload for the public faculty sign-up form (no login). Needs a recently verified phone.
router.post("/application/signature", facultyApplicationLimiter,
    (req, res) => mediaController.ApplicationUploadSignature(req, res)
);

export default router;