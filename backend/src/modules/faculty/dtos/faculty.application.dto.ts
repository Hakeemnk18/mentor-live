import { z } from "zod";
import { VerifyOtpSchema } from "../../user/dtos/otp.dto.js";
import { UploadedPhotoUrlSchema, WebLinkSchema } from "./faculty.rules.js";
import { FacultyProfileBase, facultyRules } from "./create.faculty.dto.js";

/** Phone in E.164 format (+91…), the same rule the existing OTP uses. */
const PhoneSchema = VerifyOtpSchema.shape.phoneNumber.regex(
  /^\+91[6-9]\d{9}$/,
  "Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9)",
);

/** Public sign-up form. Admin-only fields (featured, status) are not in the schema, so they are dropped. */
export const FacultyApplicationSchema = FacultyProfileBase.extend({
  /** Not asked on the public form. Empty string when not sent; admin adds the link later. */
  demoClass: WebLinkSchema.or(z.literal("")).default(""),
  image: z.object({ url: UploadedPhotoUrlSchema, publicId: z.string().trim().min(1).max(200) }),
  contactEmail: z.string().trim().toLowerCase().email("Enter a valid email address").max(100),
  contactPhone: PhoneSchema,
}).superRefine(facultyRules);

export type FacultyApplicationDto = z.infer<typeof FacultyApplicationSchema>;

/** Phone only: used by the photo upload permit, which only proves the phone */
export const FacultyPhoneSchema = z.object({ phoneNumber: PhoneSchema });

/** Code request: the phone and the contact email (checked before a code is sent) */
export const FacultyCodeSendSchema = FacultyPhoneSchema.extend({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(100),
});

export const FacultyCodeVerifySchema = z.object({
  phoneNumber: PhoneSchema,
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
  /** Saved with the phone when the code passes, so the record has both at verification */
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(100),
});
