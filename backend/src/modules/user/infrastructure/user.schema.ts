import { Schema, model, Document } from "mongoose"; 
export type UserRole = "admin" | "user" | "salesPerson" | "faculty";

export interface IUser extends Document{
  name: string;
  email: string;
  password?: string;

  role: UserRole;
  tokenVersion: number;
  isBlocked: boolean;

  isVerified?: boolean;
  googleId?: string;
  /** faculty role: the faculty profile this login belongs to */
  facultyId?: string | null;
  /** SHA-256 of the one-time "set password" link token; cleared once used */
  passwordSetTokenHash?: string | null;
  passwordSetTokenExpiresAt?: Date | null;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    password: {
      type: String,
      minlength: 6,
    },

    role: {
      type: String,
      enum: ["admin", "user", "salesPerson", "faculty"],
      default: "user",
      index: true,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    googleId: {
      type: String,
      index: true,
      sparse: true, 
    },

    facultyId: {
      type: Schema.Types.ObjectId,
      ref: "Faculty",
      default: null,
      index: true,
    },

    passwordSetTokenHash: {
      type: String,
      default: null,
      index: true,
    },

    passwordSetTokenExpiresAt: {
      type: Date,
      default: null,
    },

    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
    },

    isBlocked: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);


userSchema.index({ email: 1, role: 1 });

export const UserModel = model<IUser>("User", userSchema);
