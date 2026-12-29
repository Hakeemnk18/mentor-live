import { z } from "zod";
import { ObjectIdSchema } from "../../../core/utils/object.id.validation.js";
import { WEEKDAYS } from "../../../core/shared/type/weekday.type.js";
import { FacultyDescriptionSchema, FacultyFeeSchema, FacultyQualificationsSchema } from "./faculty.rules.js";

const DayTimeSchema = z.object({ day: z.enum(WEEKDAYS), time: z.coerce.date() });

const noRepeats = (ids: string[]) => new Set(ids).size === ids.length;

/**
 * What a tutor sends from their edit form. The name is not editable.
 * Live at once: qualifications, description, demo class, photo.
 * Subjects, fees and class times: the whole wanted list is sent, and differences wait for admin.
 */
export const MyFacultyUpdateSchema = z
  .object({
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
      .array(z.object({ variantId: ObjectIdSchema, price: FacultyFeeSchema }))
      .min(1, "At least one subject is required")
      .max(60, "Too many subjects"),
    subjectSlots: z
      .array(z.object({ variantId: ObjectIdSchema, times: z.array(DayTimeSchema).max(168) }))
      .max(60),
  })
  .refine((d) => noRepeats(d.subjects.map((s) => s.variantId)), { message: "A subject is listed twice" })
  .refine((d) => d.subjectSlots.every((g) => d.subjects.some((s) => s.variantId === g.variantId)), {
    message: "Class times were sent for a subject that is not listed",
  })
  .refine(
    (d) => noRepeats(d.subjectSlots.flatMap((g) => g.times.map((t) => `${g.variantId}|${t.day}|${t.time.toISOString().slice(11, 16)}`))),
    { message: "A class time is listed twice" },
  );

export type MyFacultyUpdateDto = z.infer<typeof MyFacultyUpdateSchema>;
