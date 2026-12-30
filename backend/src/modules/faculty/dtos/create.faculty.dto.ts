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

const SubjectSlotSchema = z.object({
  variantId: ObjectIdSchema,
  times: z
    .array(DayTimeSchema)
    .min(1, "At least one time slot is required per subject"),
});

const CreateFacultyBase = z
  .object({
    name: FacultyNameSchema,

    qualifications: FacultyQualificationsSchema,

    description: FacultyDescriptionSchema,

    image: z.object({
      url: z.string().trim().min(1, "Icon URL is required"),
      publicId: z.string().trim().min(1, "Icon publicId is required"),
    }),

    isFeatured: z.boolean().optional().default(false),

    subjects: z
      .array(SubjectOfferingSchema)
      .min(1, "At least one subject is required"),

    /**
     * Each subject variant gets its own list of time slots.
     * variantId here must match one of the entries in `subjects`.
     */
    subjectSlots: z
      .array(SubjectSlotSchema)
      .min(1, "At least one subject slot group is required"),

    chapterSlots: z
      .array(
        z.object({
          chapter: ObjectIdSchema,
        }),
      )
      .optional(),
  });

/** Cross-field rules for a faculty profile. Shared by the admin create and the public application. */
export const facultyRules = (
  data: Pick<z.infer<typeof CreateFacultyBase>, "subjects" | "subjectSlots" | "chapterSlots">,
  ctx: z.RefinementCtx,
) => {
    /* ── No duplicate variantIds in subjects ── */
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

    /* ── subjectSlots variantIds must exist in subjects ── */
    data.subjectSlots.forEach((group, i) => {
      if (!variantSet.has(group.variantId)) {
        ctx.addIssue({
          path: ["subjectSlots", i, "variantId"],
          message: "variantId must match one of the declared subjects",
          code: z.ZodIssueCode.custom,
        });
      }
    });

    /* ── No duplicate (variantId, day, time) across subjectSlots ── */
    const seen = new Set<string>();
    data.subjectSlots.forEach((group, gi) => {
      group.times.forEach((slot, ti) => {
        const key = `${group.variantId}::${slotKey(slot)}`;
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

    /* ── No duplicate chapter slots ── */
    if (data.chapterSlots) {
      const chapterSet = new Set<string>();
      data.chapterSlots.forEach((slot, i) => {
        if (chapterSet.has(slot.chapter)) {
          ctx.addIssue({
            path: ["chapterSlots", i, "chapter"],
            message: "Duplicate chapter slot is not allowed",
            code: z.ZodIssueCode.custom,
          });
        }
        chapterSet.add(slot.chapter);
      });
    }
};

/** Admin create: the demo class video is required. */
export const CreateFacultySchema = CreateFacultyBase.extend({
  demoClass: WebLinkSchema,
}).superRefine(facultyRules);

/** Profile fields a tutor may send (no featured flag: that is admin only). Demo class is not part of it. */
export const FacultyProfileBase = CreateFacultyBase.omit({ isFeatured: true });

export type CreateFacultyRequestDto = z.infer<typeof CreateFacultySchema>;
