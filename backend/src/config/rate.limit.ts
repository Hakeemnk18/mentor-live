import rateLimit from "express-rate-limit";

export const reteLimiter = rateLimit({
  windowMs: Number(process.env.REFRESH_RATE_LIMIT_WINDOW),
  max: Number(process.env.REFRESH_RATE_LIMIT_MAX),
  message: "Too many refresh attempts. Try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Booking form protection (no OTP for now): max 5 booking attempts per hour per device/IP.
 * Override with BOOKING_RATE_LIMIT_MAX / BOOKING_RATE_LIMIT_WINDOW_MS if needed.
 */
export const bookingLimiter = rateLimit({
  windowMs: Number(process.env.BOOKING_RATE_LIMIT_WINDOW_MS) || 60 * 60 * 1000,
  max: Number(process.env.BOOKING_RATE_LIMIT_MAX) || 5,
  message: {
    success: false,
    message: "Too many booking attempts from this device. Please try again in an hour or contact us on WhatsApp.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Public enquiry, tutor request and demo class forms. Per device/IP.
 * Override with LEAD_RATE_LIMIT_MAX / LEAD_RATE_LIMIT_WINDOW_MS.
 */
export const leadLimiter = rateLimit({
  windowMs: Number(process.env.LEAD_RATE_LIMIT_WINDOW_MS) || 60 * 60 * 1000,
  max: Number(process.env.LEAD_RATE_LIMIT_MAX) || 10,
  message: {
    success: false,
    message: "Too many requests from this device. Please try again in an hour or contact us on WhatsApp.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Public faculty sign-up codes (request and check). Per device/IP.
 * Override with FACULTY_APPLICATION_RATE_LIMIT_MAX / FACULTY_APPLICATION_RATE_LIMIT_WINDOW_MS.
 */
export const facultyApplicationLimiter = rateLimit({
  windowMs: Number(process.env.FACULTY_APPLICATION_RATE_LIMIT_WINDOW_MS) || 60 * 60 * 1000,
  max: Number(process.env.FACULTY_APPLICATION_RATE_LIMIT_MAX) || 20,
  message: {
    success: false,
    message: "Too many sign-up attempts from this device. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Loading, saving and submitting the sign-up form, and its photo upload. Every "Next" is a save, so
 * this is higher than the limit on codes. These routes also need the token given after the OTP.
 */
export const facultyDraftLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: Number(process.env.FACULTY_DRAFT_RATE_LIMIT_MAX) || 120,
  message: { success: false, message: "Too many saves from this device. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Key by the phone number in the request, so one number cannot be spammed from many devices.
 * Only the digits count: added spaces are trimmed later and must not give a new limit.
 */
const byPhoneNumber = (req: { body?: { phoneNumber?: unknown } }) =>
  `phone:${String(req.body?.phoneNumber ?? "").replace(/\D/g, "")}`;

/**
 * Sending a sign-up code to one number. 5 per number per hour.
 * Override with OTP_SEND_RATE_LIMIT_MAX / OTP_SEND_RATE_LIMIT_WINDOW_MS.
 */
export const otpSendLimiter = rateLimit({
  windowMs: Number(process.env.OTP_SEND_RATE_LIMIT_WINDOW_MS) || 60 * 60 * 1000,
  max: Number(process.env.OTP_SEND_RATE_LIMIT_MAX) || 5,
  keyGenerator: byPhoneNumber,
  message: {
    success: false,
    message: "Too many codes requested for this number. Please try again after an hour.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Checking a sign-up code for one number. 10 checks per number per 15 minutes.
 * Override with OTP_VERIFY_RATE_LIMIT_MAX / OTP_VERIFY_RATE_LIMIT_WINDOW_MS.
 */
export const otpVerifyLimiter = rateLimit({
  windowMs: Number(process.env.OTP_VERIFY_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.OTP_VERIFY_RATE_LIMIT_MAX) || 10,
  keyGenerator: byPhoneNumber,
  message: {
    success: false,
    message: "Too many code checks for this number. Please try again in 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Tutor login and set-password. Per device/IP, so a password cannot be guessed endlessly.
 * Override with FACULTY_LOGIN_RATE_LIMIT_MAX / FACULTY_LOGIN_RATE_LIMIT_WINDOW_MS.
 */
export const facultyLoginLimiter = rateLimit({
  windowMs: Number(process.env.FACULTY_LOGIN_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.FACULTY_LOGIN_RATE_LIMIT_MAX) || 10,
  message: {
    success: false,
    message: "Too many login attempts. Please wait a few minutes and try again.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/** Password link emails: per device/IP and per email address. */
export const passwordLinkIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: "Too many requests. Please wait a few minutes and try again." },
  standardHeaders: true,
  legacyHeaders: false,
});

export const passwordLinkEmailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  keyGenerator: (req: { body?: { email?: unknown } }) => `email:${String(req.body?.email ?? "").trim().toLowerCase()}`,
  message: { success: false, message: "A link was already requested for this email. Please try again in an hour." },
  standardHeaders: true,
  legacyHeaders: false,
});

/** Checking whether a set-password link is still good. */
export const passwordLinkCheckLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: "Too many requests. Please wait a few minutes and try again." },
  standardHeaders: true,
  legacyHeaders: false,
});
