import { z } from "zod";
import { ObjectIdSchema } from "../../../core/utils/object.id.validation.js";
import { WEEKDAYS } from "../../../core/shared/type/weekday.type.js";

/** One class slot: a day of the week + a time of day */
const DayTimeSchema = z.object({ day: z.enum(WEEKDAYS), time: z.coerce.date() });

/** Same day + same time = duplicate (one slot per day per time) */
const slotKey = (s: { day: string; time: Date }) => `${s.day}@${s.time.getTime()}`;

export const AddSlotSchema = z
  .object({
    variantId: ObjectIdSchema,

    slots: z
      .array(DayTimeSchema)
      .min(1, "At least one slot is required"),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();

    data.slots.forEach((slot, i) => {
      const key = slotKey(slot);
      if (seen.has(key)) {
        ctx.addIssue({
          path: ["slots", i, "time"],
          message: "Duplicate day and time is not allowed",
          code: z.ZodIssueCode.custom,
        });
      }
      seen.add(key);
    });
  });

export type AddSlotRequestDto = z.infer<typeof AddSlotSchema>;
