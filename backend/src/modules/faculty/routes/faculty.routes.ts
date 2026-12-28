import { Router } from "express";
import { container } from "tsyringe";
import { Authenticate } from "../../../infrastructure/middileware/auth.middleware.js";
import { authorizeRoles } from "../../../infrastructure/middileware/role.middleware.js";
import { FacultyController } from "../controller/faculty.controller.js";
import { FacultyApplicationController } from "../controller/faculty.application.controller.js";
import { FacultyDraftController } from "../controller/faculty.draft.controller.js";
import {
  facultyApplicationLimiter,
  facultyLoginLimiter,
  otpSendLimiter,
  otpVerifyLimiter,
} from "../../../config/rate.limit.js";
import { FacultyAccountController } from "../controller/faculty.account.controller.js";
import { FeeChangeController } from "../controller/faculty.fee.change.controller.js";




const router = Router({ mergeParams: true });

const authenticate = container.resolve(Authenticate);
const facultyController = container.resolve(FacultyController);


// public: faculty sign-up (no login). Rate limited per device.
const applicationController = container.resolve(FacultyApplicationController);

// Each code route has a per-number limit (otpSendLimiter / otpVerifyLimiter) and a per-device limit.
router.post('/applications/code', facultyApplicationLimiter, otpSendLimiter,
  (req, res) => applicationController.sendCode(req, res)
)

router.post('/applications/code/verify', facultyApplicationLimiter, otpVerifyLimiter,
  (req, res) => applicationController.verifyCode(req, res)
)

router.post('/applications', facultyApplicationLimiter,
  (req, res) => applicationController.submit(req, res)
)

// public draft: resume after OTP (GET), save (PUT), submit (POST). Found by the verified phone.
router.get('/applications/draft', facultyApplicationLimiter,
  (req, res) => applicationController.loadDraft(req, res)
)

router.put('/applications/draft', facultyApplicationLimiter,
  (req, res) => applicationController.saveDraft(req, res)
)

router.post('/applications/draft/submit', facultyApplicationLimiter,
  (req, res) => applicationController.submitDraft(req, res)
)

// admin: draft faculty (same multi-step form, no OTP). Must be before /:id.
const draftController = container.resolve(FacultyDraftController);

router.post('/drafts',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => draftController.save(req, res)
)

router.get('/drafts/:id',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => draftController.load(req, res)
)

router.put('/drafts/:id',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => draftController.save(req, res)
)

router.post('/drafts/:id/submit',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => draftController.submit(req, res)
)

// tutor login and first-time password (public, rate limited per device)
const accountController = container.resolve(FacultyAccountController);

router.post('/account/login', facultyLoginLimiter,
  (req, res) => accountController.login(req, res)
)

router.post('/account/set-password', facultyLoginLimiter,
  (req, res) => accountController.setPassword(req, res)
)

// tutor: own profile (logged in with the faculty role)
router.get('/me',
  authenticate.authenticate,
  authorizeRoles("faculty"),
  (req, res) => accountController.myProfile(req, res)
)

// tutor: edit own profile (text and photo now, fees wait for admin)
router.put('/me',
  authenticate.authenticate,
  authorizeRoles("faculty"),
  (req, res) => accountController.updateMyProfile(req, res)
)

// admin: tutor fee changes waiting for a decision (before /:id)
const feeChangeController = container.resolve(FeeChangeController);

router.get('/fee-changes',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => feeChangeController.list(req, res)
)

router.patch('/fee-changes/:id/approve',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => feeChangeController.approve(req, res)
)

router.patch('/fee-changes/:id/reject',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => feeChangeController.reject(req, res)
)

// create faculty
router.post('/',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.createFaculty(req, res)
)

// get all faculty for admin with search and pagination
router.get('/',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.GetAllFacultyForAdmin(req, res)
)

// get all faculty for user
router.get('/list',
  (req, res) => facultyController.findAllFacultyForUser(req, res)
)

// get featured faculty for landing page (no auth, max 8)
router.get('/featured',
  (req, res) => facultyController.getFeaturedFaculty(req, res)
)

// admin: sign-up requests (must be before /:id)
router.get('/requests',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.listFacultyRequests(req, res)
)

// admin: accept a pending sign-up request
router.patch('/requests/:id/approve',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.approveFacultyRequest(req, res)
)

// admin: reject a pending sign-up request (body: { reason })
router.patch('/requests/:id/reject',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.rejectFacultyRequest(req, res)
)

// get faculty details for admin
router.get('/:id',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.getFacultyDetailsForAdmin(req, res)
)

// get faculty details by chapter
router.get('/:id/chapter',
  (req, res) => facultyController.getFacultyDetailsByChapter(req, res)
)

// get faculty details by slot
router.get('/:id/slot',
  (req, res) => facultyController.getFacultyDetailsBySlot(req, res)
)

// public faculty profile (no auth) — returns basic info + offerings filtered by class+syllabus
router.get('/:id/public-profile',
  (req, res) => facultyController.getFacultyPublicProfile(req, res)
)

// get available slots for a faculty
router.get('/:id/available-slots',
  (req, res) => facultyController.getAvailableSlots(req, res)
)

// edit faculty
router.put('/:id',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.editFaculty(req, res)
)

// add slots for faculty
router.post('/:id/slots',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.facultyAddSlots(req, res)
);

// add chapter slots for faculty
router.post('/:id/chapterSlots',
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.facultyAddChapterSlots(req, res)
);

// block faculty
router.patch(
  "/:id/block",
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.blockFaculty(req, res),
);

// unblock faculty
router.patch(
  "/:id/unblock",
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.unblockFaculty(req, res),
);

// update slot availability
router.patch(
  "/:facultyId/slots/:slotId",
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.updateSlotAvailability(req, res),
);

// update chapter slot availability
router.patch(
  "/:facultyId/chapter-slots/:chapterId",
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.updateChapterSlotAvailability(req, res),
);

// get user slot details
router.get(
  "/:id/slot-details",
  authenticate.authenticate,
  authorizeRoles("admin"),
  (req, res) => facultyController.getUserSlotDetails(req, res),
);






export default router;