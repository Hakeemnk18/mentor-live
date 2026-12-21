import { z } from "zod";
import { ObjectIdSchema } from "../../../core/utils/object.id.validation.js";

/**
 * What a tutor may change on their own profile.
 * Live at once: qualifications, description, demo class, photo.
 * Fees: sent for every subject the tutor already teaches; changed fees wait for admin.
 * Subjects themselves cannot be added or removed here (not in this phase).
 */
export const MyFacultyUpdateSchema = z.object({
  qualifications: z.array(z.string().trim().min(1)).min(1, "Add at least one qualification").max(10),
  description: z.string().trim().min(10).max(500),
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
        price: z.number().min(1, "Fee must be at least 1").max(100000),
      }),
    )
    .min(1, "At least one subject is required"),
});

export type MyFacultyUpdateDto = z.infer<typeof MyFacultyUpdateSchema>;
