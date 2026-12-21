import { z } from "zod";
import { ObjectIdSchema } from "../../../core/utils/object.id.validation.js";
import { VerifyOtpSchema } from "../../user/dtos/otp.dto.js";
import { FacultyProfileBase, facultyRules } from "./create.faculty.dto.js";

/** Phone in E.164 format (+91…), the same rule the existing OTP uses. */
const PhoneSchema = VerifyOtpSchema.shape.phoneNumber;

/** Public sign-up form. Admin-only fields (featured, status) are not in the schema, so they are dropped. */
export const FacultyApplicationSchema = FacultyProfileBase.extend({
  /** Not asked on the public form. Empty string when not sent; admin adds the link later. */
  demoClass: z.string().trim().url().or(z.literal("")).default(""),
  contactEmail: z.string().trim().toLowerCase().email("Enter a valid email address").max(100),
  contactPhone: PhoneSchema,
  /** Set only when re-applying after a rejection: the rejected request this one replaces. */
  previousRequestId: ObjectIdSchema.optional(),
}).superRefine(facultyRules);

export type FacultyApplicationDto = z.infer<typeof FacultyApplicationSchema>;

export const FacultyCodeSendSchema = z.object({ phoneNumber: PhoneSchema });

export const FacultyCodeVerifySchema = z.object({
  phoneNumber: PhoneSchema,
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});
