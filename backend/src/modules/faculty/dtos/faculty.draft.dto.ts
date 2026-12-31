import { z } from "zod";
import { ObjectIdSchema } from "../../../core/utils/object.id.validation.js";
import { WEEKDAYS } from "../../../core/shared/type/weekday.type.js";
import {
  DraftFeeSchema,
  DraftNameSchema,
  DraftQualificationsSchema,
  UploadedPhotoUrlSchema,
  WebLinkSchema,
} from "./faculty.rules.js";

/** Indian mobile in +91 form, the same rule the OTP uses. */
const PhoneSchema = z.string().trim().regex(/^\+91[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

/**
 * Loose shape for a draft. Everything is optional, so a half-filled form can be saved.
 * A filled value must not be wrong (symbols in the name, fee out of range). Missing or unfinished
 * values are fine here. The full rules run on Submit (see the submit schemas).
 * The values go straight into the record's own fields, so ids, days and times must have the right type.
 */
export const FacultyDraftDataSchema = z.object({
  name: DraftNameSchema.optional(),
  qualifications: DraftQualificationsSchema.optional(),
  description: z.string().trim().max(500).optional(),
  demoClass: z.string().trim().max(300).optional(),
  image: z.object({ url: z.string().max(500), publicId: z.string().max(200) }).nullable().optional(),
  subjects: z.array(z.object({ variantId: ObjectIdSchema, price: DraftFeeSchema.optional() })).max(100).optional(),
  subjectSlots: z
    .array(
      z.object({
        variantId: ObjectIdSchema,
        times: z.array(z.object({ day: z.enum(WEEKDAYS), time: z.coerce.date() })).max(500),
      }),
    )
    .max(100)
    .optional(),
  chapterSlots: z.array(z.object({ chapter: ObjectIdSchema })).max(200).optional(),
  isFeatured: z.boolean().optional(),
});

/**
 * Public: the admin sees a draft's photo and link before any submit, so both must be safe already.
 * "Show on home page" is admin only and is dropped.
 */
const PublicDraftDataSchema = FacultyDraftDataSchema.omit({ isFeatured: true }).extend({
  demoClass: WebLinkSchema.or(z.literal("")).optional(),
  image: z.object({ url: UploadedPhotoUrlSchema, publicId: z.string().trim().max(200) }).nullable().optional(),
});

/** Public: tutor saves a draft. Email is needed the first time (the record is created with it). */
export const PublicDraftSaveSchema = z.object({
  phoneNumber: PhoneSchema,
  contactEmail: z.string().trim().toLowerCase().max(100).optional(),
  step: z.number().int().min(0).max(6),
  data: PublicDraftDataSchema,
});

/** Public: tutor submits. Only the phone is needed, the draft is found by it. */
export const PublicDraftSubmitSchema = z.object({ phoneNumber: PhoneSchema });

/** Public: load the saved draft after OTP. */
export const PublicDraftLoadSchema = z.object({ phoneNumber: PhoneSchema });

/** Admin: save a draft. Email and phone are optional while drafting; the id is set after the first save. */
export const AdminDraftSaveSchema = z.object({
  id: z.string().trim().optional(),
  contactEmail: z.string().trim().toLowerCase().max(100).optional(),
  contactPhone: PhoneSchema.optional(),
  step: z.number().int().min(0).max(6),
  data: FacultyDraftDataSchema,
});

/** Admin: submit a draft, with an option to create the tutor login. */
export const AdminDraftSubmitSchema = z.object({
  id: z.string().trim().min(1),
  createLogin: z.boolean().optional().default(false),
});

export type FacultyDraftData = z.infer<typeof FacultyDraftDataSchema>;
