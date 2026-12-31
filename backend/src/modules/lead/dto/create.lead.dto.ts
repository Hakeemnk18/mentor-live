import { z } from "zod";
import { ObjectIdSchema } from "../../../core/utils/object.id.validation.js";
import { LEAD_TYPES, PREFERRED_DAYS, PREFERRED_TIMES } from "../entities/lead.entity.js";

/** International format, e.g. +919876543210 (same as the booking form) */
const INTERNATIONAL_PHONE = /^\+[1-9]\d{7,14}$/;

/** What a demo class request must tell us, on top of the name and phone number */
const DEMO_REQUIRED = [
  ["syllabusId", "Choose your syllabus"],
  ["syllabusName", "Choose your syllabus"],
  ["classId", "Choose your class"],
  ["className", "Choose your class"],
  ["subjectName", "Choose a subject"],
] as const;

export const CreateLeadSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),

  phone: z
    .string()
    .trim()
    .min(7, "Phone number must be at least 7 digits")
    .max(15, "Phone number must be under 15 digits"),

  email: z.string().trim().email("Invalid email").optional().nullable(),

  message: z.string().trim().max(500).optional().nullable(),

  purpose: z.string().trim().min(1, "Purpose is required").max(200),

  type: z.enum(LEAD_TYPES, {
    message: "Type must be 'inquiry', 'request' or 'demo'",
  }),

  classId: z.string().optional().nullable(),

  syllabusId: z.string().optional().nullable(),

  className: z.string().trim().optional().nullable(),

  syllabusName: z.string().trim().optional().nullable(),

  subjectName: z.string().trim().max(100).optional().nullable(),

  preferredDays: z.enum(PREFERRED_DAYS).optional().nullable(),

  preferredTime: z.enum(PREFERRED_TIMES).optional().nullable(),

  facultyId: ObjectIdSchema.optional().nullable(),

  facultyName: z.string().trim().max(100).optional().nullable(),
}).superRefine((lead, ctx) => {
  if (lead.type !== "demo") return;

  for (const [field, message] of DEMO_REQUIRED) {
    if (!lead[field]) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });
  }
  if (!INTERNATIONAL_PHONE.test(lead.phone)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["phone"], message: "Enter a valid phone number" });
  }
});

export type CreateLeadRequestDto = z.infer<typeof CreateLeadSchema>;
