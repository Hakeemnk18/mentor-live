import { z } from "zod";
import { ObjectIdSchema } from "../../../core/utils/object.id.validation.js";
import { FacultyDescriptionSchema, FacultyFeeSchema, FacultyQualificationsSchema } from "./faculty.rules.js";

/**
 * What a tutor may change on their own profile.
 * Live at once: qualifications, description, demo class, photo.
 * Fees: sent for every subject the tutor already teaches; changed fees wait for admin.
 * Subjects themselves cannot be added or removed here (not in this phase).
 */
export const MyFacultyUpdateSchema = z.object({
  qualifications: FacultyQualificationsSchema,
  description: FacultyDescriptionSchema,
  demoClass: z.string().trim().url().or(z.literal("")).default(""),
  image: z
    .object({
      url: z.string().trim().url(),
      publicId: z.string().trim().min(1),
    })
    .optional(),
  subjects: z
    .array(
      z.object({
        variantId: ObjectIdSchema,
        price: FacultyFeeSchema,
      }),
    )
    .min(1, "At least one subject is required"),
});

export type MyFacultyUpdateDto = z.infer<typeof MyFacultyUpdateSchema>;
