import { Schema, model, Document, Types } from "mongoose";

export interface IFaculty extends Document {
  name: string;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: {
    url: string;
    publicId: string;
  };
  subjectOffering: {
    variantId: Types.ObjectId;
    price: number;
  }[];
  chapterSlots: {
    chapter: Types.ObjectId;
    isAvailable: boolean;
    pool: Types.ObjectId[];
    poolLimit: number;
    poolCycle: number;
  }[];
  isDeleted: boolean;
  isFeatured: boolean;
  status: "draft" | "pending" | "approved" | "rejected";
  submittedAt?: Date;
  reviewedAt?: Date;
  reviewedBy?: Types.ObjectId;
  rejectionReason?: string;
  contactEmail?: string;
  contactPhone?: string;
  previousRequestId?: Types.ObjectId;
  /** Last saved form values while the record is a draft. Slots are not built until submit. */
  draftStep?: number;
  draftData?: Record<string, unknown> | null;
  /** Earlier rejections, kept when the tutor re-applies on the same record. */
  rejectionHistory?: { reason: string; at: Date }[];
  /** Pending subject/fee/time change. The key names are older than subject and time changes. */
  pendingFees?: {
    prices: { variantId: Types.ObjectId; price: number }[];
    addedSubjects?: { variantId: Types.ObjectId; price: number }[];
    removedVariantIds?: Types.ObjectId[];
    addedSlots?: { variantId: Types.ObjectId; day: string; time: Date }[];
    removedSlots?: { variantId: Types.ObjectId; day: string; time: Date }[];
    submittedAt: Date;
  } | null;
  feeChangeRejectionReason?: string | null;
}

const pendingSubject = new Schema(
  { variantId: { type: Schema.Types.ObjectId, ref: "SubjectVariant" }, price: Number },
  { _id: false },
);
const pendingSlot = new Schema(
  { variantId: { type: Schema.Types.ObjectId, ref: "SubjectVariant" }, day: String, time: Date },
  { _id: false },
);

const facultySchema = new Schema<IFaculty>(
  {
    /* A draft may be saved before these are filled in. Every other status needs them. */
    name: {
      type: String,
      required: function (this: IFaculty) { return this.status !== "draft"; },
      trim: true,
      index: true,
    },

    qualifications: {
      type: [String],
      default: [],
    },

    description: {
      type: String,
      required: function (this: IFaculty) { return this.status !== "draft"; },
      trim: true,
    },

    demoClass: {
      type: String,
      default: "",
    },

    image: {
      url: {
        type: String,
        required: function (this: IFaculty) { return this.status !== "draft"; },
        trim: true,
      },
      publicId: {
        type: String,
        required: function (this: IFaculty) { return this.status !== "draft"; },
      },
    },

    subjectOffering: [
      {
        variantId: {
          type: Schema.Types.ObjectId,
          ref: "SubjectVariant",
          required: true,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
      },
    ],

    /* ---------- Chapter Slots (Embedded) ---------- */
    chapterSlots: [
      {
        chapter: {
          type: Schema.Types.ObjectId,
          ref: "Chapter",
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
         * Incremented every time this chapter slot's pool is cleared and
         * re-opened for a new pooling round (see consumeChapterSlot). Lets
         * bookings be permanently tied to the round they were created in,
         * even after `pool` is cleared and reused.
         */
        poolCycle: {
          type: Number,
          default: 1,
          min: 1,
        },
      },
    ],

    isDeleted: {
      type: Boolean,
      default: false,
    },

    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },

    /* Review status. Admin-created faculty are approved on creation; self sign-ups start as pending. */
    status: {
      type: String,
      enum: ["draft", "pending", "approved", "rejected"],
      default: "approved",
      index: true,
    },

    submittedAt: { type: Date },
    reviewedAt: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    rejectionReason: { type: String, trim: true },

    /* Subject, fee and time changes from the tutor, live only after admin approves them */
    pendingFees: {
      type: new Schema(
        {
          prices: [pendingSubject],
          addedSubjects: [pendingSubject],
          removedVariantIds: [{ type: Schema.Types.ObjectId, ref: "SubjectVariant" }],
          addedSlots: [pendingSlot],
          removedSlots: [pendingSlot],
          submittedAt: Date,
        },
        { _id: false },
      ),
      default: null,
    },
    feeChangeRejectionReason: { type: String, trim: true, default: null },

    /* Contact details from a self sign-up. Never shown on the public site. */
    contactEmail: { type: String, trim: true, lowercase: true },
    contactPhone: { type: String, trim: true },

    /* The rejected request this one re-applies for (history). */
    previousRequestId: { type: Schema.Types.ObjectId, ref: "Faculty" },

    draftStep: { type: Number, default: 0 },
    draftData: { type: Schema.Types.Mixed, default: null },
    rejectionHistory: [
      {
        reason: { type: String, trim: true },
        at: { type: Date },
        _id: false,
      },
    ],
  },
  {
    timestamps: true,
  },
);

/* One email and one phone per record, across all statuses. A re-application edits the same record,
   so it never needs a second one. Records without a value (old admin entries) are not checked. */
facultySchema.index(
  { contactEmail: 1 },
  { unique: true, partialFilterExpression: { contactEmail: { $gt: "" } } },
);
facultySchema.index(
  { contactPhone: 1 },
  { unique: true, partialFilterExpression: { contactPhone: { $gt: "" } } },
);

facultySchema.index({ isDeleted: 1 });
facultySchema.index({ "chapterSlots.chapter": 1 });
facultySchema.index({ "subjectOffering.variantId": 1 });

export const FacultyModel = model<IFaculty>("Faculty", facultySchema);
