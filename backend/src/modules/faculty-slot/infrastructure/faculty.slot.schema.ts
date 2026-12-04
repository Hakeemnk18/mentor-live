import { Schema, model, Document, Types } from "mongoose";
import { WEEKDAYS, type Weekday } from "../../../core/shared/type/weekday.type.js";

export interface IFacultySlot extends Document {
  facultyId: Types.ObjectId;
  variantId: Types.ObjectId;
  /** Day of the week this slot is on (each day is its own slot) */
  day: Weekday;
  time: Date;
  isAvailable: boolean;
  pool: Types.ObjectId[];
  poolLimit: number;
  poolCycle: number;
}

const FacultySlotSchema = new Schema<IFacultySlot>(
  {
    facultyId: {
      type: Schema.Types.ObjectId,
      ref: "Faculty",
      required: true,
    },

    variantId: {
      type: Schema.Types.ObjectId,
      ref: "SubjectVariant",
      required: true,
    },

    day: {
      type: String,
      enum: WEEKDAYS,
      required: true,
    },
    time: {
      type: Date,
      required: true,
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    pool: [
      {
        type: Schema.Types.ObjectId,
        ref: "Student",
      },
    ],

    poolLimit: {
      type: Number,
      default: 5,
      min: 1,
    },

    /**
     * Incremented every time this slot is re-opened for a new pooling
     * round (see reOpenSlot). Lets bookings be permanently tied to the
     * round they were created in, even after the slot's `pool` array
     * is cleared and reused.
     */
    poolCycle: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    timestamps: true,
  },
);

/* One slot per faculty+variant+time — enforced at DB level */
FacultySlotSchema.index(
  { facultyId: 1, variantId: 1, day: 1, time: 1 },
  { unique: true },
);

/* Fast cross-disable query: all slots for a faculty at a given time */
FacultySlotSchema.index({ facultyId: 1, day: 1, time: 1 }); // cross-disable / cross-enable

/* Fast fetch: all slots for a faculty+variant */
FacultySlotSchema.index({ facultyId: 1, variantId: 1 });

export const FacultySlotModel = model<IFacultySlot>(
  "FacultySlot",
  FacultySlotSchema,
);
