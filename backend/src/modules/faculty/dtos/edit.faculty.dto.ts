import { z } from "zod";
import { ObjectIdSchema } from "../../../core/utils/object.id.validation.js";
import { WEEKDAYS } from "../../../core/shared/type/weekday.type.js";
import { FacultyDescriptionSchema, FacultyFeeSchema, FacultyNameSchema, FacultyQualificationsSchema, WebLinkSchema } from "./faculty.rules.js";

/** One class slot: a day of the week + a time of day */
const DayTimeSchema = z.object({ day: z.enum(WEEKDAYS), time: z.coerce.date() });

/** Same day + same time = duplicate (one slot per day per time) */
const slotKey = (s: { day: string; time: Date }) => `${s.day}@${s.time.getTime()}`;

const SubjectOfferingSchema = z.object({
  variantId: ObjectIdSchema,
  price: FacultyFeeSchema,
});

/** Class times for a subject added during this edit (same shape as create). */
const SubjectSlotSchema = z.object({
  variantId: ObjectIdSchema,
  times: z
    .array(DayTimeSchema)
    .min(1, "At least one time slot is required per subject"),
});

export const EditFacultySchema = z
  .object({
    name: FacultyNameSchema,

    qualifications: FacultyQualificationsSchema,

    description: FacultyDescriptionSchema,

    demoClass: WebLinkSchema,

    image: z.object({
      url: z.string().trim().min(1, "Icon URL is required"),
      publicId: z.string().trim().min(1, "Icon publicId is required"),
    }),

    isFeatured: z.boolean().optional().default(false),

    subjects: z
      .array(SubjectOfferingSchema)
      .min(1, "At least one subject is required"),

    /**
     * Class times for subjects ADDED in this edit (required for each new subject —
     * enforced in the use case, which knows which subjects are new).
     */
    subjectSlots: z.array(SubjectSlotSchema).optional().default([]),
  })
  .superRefine((data, ctx) => {
    /* ---------- prevent duplicate variantIds ---------- */
    const variantSet = new Set<string>();

    data.subjects.forEach((item, i) => {
      if (variantSet.has(item.variantId)) {
        ctx.addIssue({
          path: ["subjects", i, "variantId"],
          message: "Duplicate subject variant is not allowed",
          code: z.ZodIssueCode.custom,
        });
      }
      variantSet.add(item.variantId);
    });

    /* ---------- subjectSlots: must belong to a declared subject, no duplicate times ---------- */
    const slotVariantSet = new Set<string>();
    data.subjectSlots.forEach((group, gi) => {
      if (!variantSet.has(group.variantId)) {
        ctx.addIssue({
          path: ["subjectSlots", gi, "variantId"],
          message: "variantId must match one of the declared subjects",
          code: z.ZodIssueCode.custom,
        });
      }
      if (slotVariantSet.has(group.variantId)) {
        ctx.addIssue({
          path: ["subjectSlots", gi, "variantId"],
          message: "Duplicate subject in subjectSlots",
          code: z.ZodIssueCode.custom,
        });
      }
      slotVariantSet.add(group.variantId);

      const seen = new Set<string>();
      group.times.forEach((slot, ti) => {
        const key = slotKey(slot);
        if (seen.has(key)) {
          ctx.addIssue({
            path: ["subjectSlots", gi, "times", ti, "time"],
            message: "Duplicate day and time for the same subject",
            code: z.ZodIssueCode.custom,
          });
        }
        seen.add(key);
      });
    });
  });

export type EditFacultyRequestDto = z.infer<typeof EditFacultySchema>;
